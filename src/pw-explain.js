  /* ---------- 💡 쉽게 보기 — 태스크 방의 「왜 이 일? · 쉽게 설명 · 그림으로 보기」 (2026-12-27 동욱 「어떤 맥락인지 이해가 안가 쉽게 설명하기와 그림그리기등
     실습앱에 있듯이 … 추가하는기능 넣어」). 광고 실습 「개념 더 설명」(ad-explain.js)과 같은 길이다.
     · 방 머리(대화 칸 맨 위 · 폰에서도 늘 보임)의 「💡 쉽게 보기」 → 이 창. 같이 하기 대화(pw.talk/<key> · ad.talk/<과>)에 섞지 않는다.
     · 설명만 한다: 맥 AI 에 도구 0개(tools: [])로 묻고, 진행 · 승인 · 완료 기준 체크 · 상태 · 노트 · 결과 폴더를 바꾸지 않는다.
       답은 ER.block 으로만 그린다 — 승인 카드 · 보고 블록 · 고르기 단추를 만들지 않는다.
     · 맥락은 앱이 가진 사실만: 목적(노트 「왜」 · 프로젝트 결과) · 앞 대화의 내 말 · 직전 답 · 지금 위치(상태 · 완료 기준 n/N · 다음 기준 · 최근 로그 · 최근 결과) ·
       다음 한 걸음(노트). 비어 있으면 「없음」으로 보낸다 — 지어내지 않게.
     · 「이 방 한눈에」 흐름 그림은 맥 없이 앱이 같은 사실로 바로 그린다(맥이 꺼져 있어도 보임). 「그림으로 보기」는 맥이 ```흐름 + 그림 풀이로 다시 그린다.
     · 묻고 답한 것은 pw.talk/_ex-<key> 한 문서(최근 20) — 다른 기기에서도 같다. 2분 넘게 답이 없으면 「다시 묻기」. 시험: node tests/pw/explain.mjs ---------- */
  var PX = {}, PX_RUN = {}, PX_SAY = {}, PX_SM = null, PX_KEY = "", PX_BACK = null;
  var PX_MAX = 20, PX_LOST = 120000, PX_PAST = 2;
  var PX_MODE = {
    why: { b: "🎯 왜 이 일?", q: "이 일을 왜 하는지 쉽게 알려 줘",
      ask: "이 태스크를 왜 하는지 설명해 줘. 프로젝트 목표와 이 태스크가 어떻게 이어지는지, 이 일이 끝나면 무엇이 달라지는지를 쉬운 말로. 노트에 이유가 없으면 「노트에 이유가 적혀 있지 않다」고 말하고 꾸며 내지 마." },
    easy: { b: "💡 쉽게 설명", q: "지금 이 방이 무슨 맥락인지 쉽게 설명해 줘",
      ask: "처음 보는 사람도 알 수 있게 지금 이 방의 맥락을 쉽게 설명해 줘. 순서: ① 이 일의 목적 ② 앞 대화에서 내가 물은 것과 직전 답의 요점(어려운 말은 쉬운 말로) ③ 지금 어디까지 왔는지 ④ 다음 한 걸음. 자료에 없는 칸은 「없음」이라고 말해." },
    draw: { b: "🖼 그림으로 보기", q: "지금 맥락을 그림으로 보여 줘",
      ask: "지금 맥락을 그림 하나로 보여 줘. ```흐름 블록 하나: 목적 → 지금까지 한 것 → 지금 위치(「!」 강조) → 다음 한 걸음(「!!」 결론). 상자 글은 짧게, 자료에 있는 것만. 그림 바로 아래에 「### 그림 풀이」 소제목과 2~4문장으로 무엇을 보면 되는지 풀어 줘." }
  };
  function pxDoc(key) { return "pw.talk/_ex-" + key; }
  function pxItems(key) { return ((PX[key] || {}).items || []).slice(-PX_MAX); }
  function pxLost(x) { return x.wait && !PX_RUN[x.at] && Date.now() - (Date.parse(x.at) || 0) > PX_LOST; }
  function pxPlain(s) { return String(s == null ? "" : s).replace(/```[\s\S]*?```/g, " ").replace(/\*\*|`/g, "").replace(/\s+/g, " ").trim(); }
  function pxBox(s, n) { return clip(pxPlain(s).replace(/\s*[|｜]\s*/g, " / ").replace(/\s*::\s*/g, ": ").replace(/^[!\s]+/, ""), n || 40); }   // 흐름 블록 칸 글 — 갈래 · 설명 · 강조 기호가 섞이지 않게
  function pxSay(content) { if (!content) return ""; var r = WT.report(content); return pxPlain(String((r.r && r.r.say) || r.say || "").replace(TTR.APV, "")); }

  /* 이 방의 사실 — 노트 · 완료 기준 · 대화 · 결과 폴더에 있는 것만. 빈 칸은 "" */
  function pxFacts(t) {
    var p = proj(t.project), c = crit(t), k = firstOpenCrit(t), turns = pwNowTurns(t), from = "지금 대화";
    if (!turns.length) { var P = pwPastOf(t); if (P.length) { turns = P[0].turns; from = "지난 대화"; } }
    if (!turns.length) { turns = pwHomePast(t); from = "홈 대화"; }
    var me = turns.filter(function (x) { return x.role === "user" && x.content; }).pop();
    var ai = turns.filter(function (x) { return x.role === "assistant" && x.content && pxSay(x.content); }).pop();
    var done = (t.crit || []).filter(function (q) { return critDone(t, q); }), lt = WM.steps(pwMedia(t)).slice(-1)[0];
    var logs = t.log || [];
    return { name: t.name, project: t.project || "", goal: p ? pxPlain(p.deliverable || p.about || "") : "", why: pxPlain(t.why), next: pxPlain(t.next),
      state: stateOf(t), n: c.n, N: c.N, nowCrit: k ? pxPlain(k.t) : "", lastDone: done.length ? pxPlain(done[done.length - 1].t) : "",
      log: logs.length ? pxPlain(logs[logs.length - 1]) : "", step: lt ? pxPlain([lt.time, lt.step].filter(Boolean).join(" · ")) : "", stepNext: lt ? pxPlain(lt.next) : "",
      me: me ? pxPlain(me.content) : "", say: ai ? pxSay(ai.content) : "", from: me || ai ? from : "" };
  }
  /* AI 에 보낼 자료 — 「없음」을 그대로 보여 지어내지 않게 */
  function pxData(f) {
    var row = function (k, v, n) { return "- " + k + ": " + (v ? clip(v, n || 300) : "없음"); };
    return [row("태스크", f.name), row("프로젝트", f.project), row("프로젝트가 끝났다고 말할 결과", f.goal), row("왜 이 태스크인가(노트)", f.why),
      row("상태", f.state), row("완료 기준", f.N ? f.n + "/" + f.N + " 끝남" : ""), row("마지막으로 끝낸 기준", f.lastDone), row("다음 남은 기준", f.nowCrit),
      row("최근 로그", f.log), row("결과 폴더 최근 단계", f.step + (f.stepNext ? " (그때 적은 다음: " + f.stepNext + ")" : "")),
      row("다음 한 걸음(노트)", f.next), row("앞 대화(" + (f.from || "없음") + ")의 마지막 내 말", f.me, 400), row("직전 Brainy 답 요점", f.say, 900)].join("\n");
  }
  /* 「이 방 한눈에」 — 맥 없이 앱이 바로 그리는 흐름 그림 (사실만 · 없는 칸은 상자를 빼거나 「노트에 없음」) */
  function pxMapSrc(f) {
    var L = [];
    if (f.project) L.push("🎯 프로젝트 :: " + pxBox(f.goal ? f.project + " — " + f.goal : f.project, 60));
    L.push("📌 이 일 :: " + pxBox(f.name, 50) + (f.why ? " — " + pxBox(f.why, 50) : ""));
    if (f.me || f.say) L.push("💬 앞 대화 :: " + (f.me ? "물은 것 「" + pxBox(f.me, 36) + "」" : "") + (f.me && f.say ? " · " : "") + (f.say ? "답 「" + pxBox(f.say, 44) + "」" : ""));
    if (f.N) L.push("✅ 끝낸 기준 " + f.n + "/" + f.N + (f.lastDone ? " :: 최근 「" + pxBox(f.lastDone, 40) + "」" : ""));
    L.push("! 📍 지금 :: " + (f.state === "완료" ? "완료한 일" : f.nowCrit ? "남은 기준 「" + pxBox(f.nowCrit, 44) + "」" : f.step ? pxBox(f.step, 48) : "상태 " + f.state));
    L.push("!! 👣 다음 한 걸음 :: " + (f.next ? pxBox(f.next, 60) : f.nowCrit ? "「" + pxBox(f.nowCrit, 44) + "」 채우기" : "노트에 없음"));
    return "```흐름\n" + L.join("\n") + "\n캡션: 노트 · 완료 기준 · 대화에 있는 것만으로 그렸어요\n```";
  }
  function pxRich(s, t) { return window.ER ? ER.block(s, { cls: "pwx-er", media: pwMedia(t) }) : '<div style="white-space:pre-wrap">' + esc(s) + "</div>"; }

  function pxItemHtml(key, x, last) {
    var t = tByKey(key), body;
    if (PX_RUN[x.at]) body = '<p class="pwx-wait" role="status"><span class="dot" aria-hidden="true"></span> 설명을 쓰고 있어요</p><div class="pwx-part">' + esc(PX_RUN[x.at].text) + "</div>";
    else if (pxLost(x)) body = '<p class="pwx-err">⚠ 답을 받지 못했어요 — 묻는 사이 화면이 닫혔거나 맥이 꺼져 있었어요.</p>' + (last ? '<button type="button" class="btn" data-pwx-again="' + esc(key) + '">↻ 같은 것 다시 묻기</button>' : "");
    else if (x.wait) body = '<p class="pwx-wait"><span class="dot" aria-hidden="true"></span> 다른 화면에서 묻는 중이에요. 끝나면 여기에 떠요.</p>';
    else if (x.err) body = '<p class="pwx-err">⚠ ' + esc(x.err) + "</p>" + (last ? '<button type="button" class="btn" data-pwx-again="' + esc(key) + '">↻ 같은 것 다시 묻기</button>' : "");
    else body = '<div class="pwx-a">' + pxRich(x.a, t) + "</div>";
    return '<div class="pwx-it"><p class="pwx-q"><b>Q.</b> ' + esc(x.q) + ' <span class="muted small">' + esc(WM.at(x.at)) + "</span></p>" + body + "</div>";
  }
  function pxHtml(t) {
    var key = t.key, its = pxItems(key), busy = its.some(function (x) { return PX_RUN[x.at]; }), off = busy ? " disabled" : "", f = pxFacts(t);
    return '<div class="pwx-top"><h2 id="pwx-h">💡 쉽게 보기 <span class="muted small">· ' + esc(clip(t.name, 30)) + '</span></h2><button type="button" class="btn pwx-x" data-pwx-close aria-label="쉽게 보기 닫기">닫기</button></div>' +
      '<p class="pwx-lead small">설명만 해요 — 진행 · 승인 · 체크 · 노트는 그대로예요. 대화에는 섞이지 않아요.</p>' +
      '<div class="pwx-btns" role="group" aria-label="쉽게 보기 고르기">' + Object.keys(PX_MODE).map(function (m) { return '<button type="button" class="btn' + (m === "easy" ? " primary" : "") + '" data-pwx-mode="' + m + '"' + off + ">" + esc(PX_MODE[m].b) + "</button>"; }).join("") + "</div>" +
      '<section class="pwx-map" aria-label="이 방 한눈에"><h3>이 방 한눈에</h3>' + pxRich(pxMapSrc(f), t) + "</section>" +
      '<div class="pwx-f"><input data-pwx-say placeholder="헷갈리는 것을 써요 — 예: 직전 답의 「기준」이 뭐야?" value="' + esc(PX_SAY[key] || "") + '" aria-label="헷갈리는 것 묻기"' + off + '><button type="button" class="btn" data-pwx-ask' + off + ">물어보기</button></div>" +
      '<div class="pwx-list" aria-live="polite">' + its.slice().reverse().map(function (x, n) { return pxItemHtml(key, x, n === 0); }).join("") + "</div>";
  }
  function pxEl() {
    var e = document.getElementById("pwx"); if (e) return e;
    document.body.insertAdjacentHTML("beforeend", '<div id="pwx" hidden><div class="pwx-bg" data-pwx-close></div><section class="pwx-in" role="dialog" aria-modal="true" aria-labelledby="pwx-h" tabindex="-1"></section></div>');
    return document.getElementById("pwx");
  }
  function pxTyping() { var a = document.activeElement; return !!(a && a.closest && a.closest("#pwx") && a.matches("input")); }
  function pxPaint() {
    var t = PX_KEY && tByKey(PX_KEY), e = document.getElementById("pwx"); if (!t || !e || e.hidden || pxTyping()) return;
    var box = e.querySelector(".pwx-in"), h = pxHtml(t); if (box._h === h) return;
    var y = box.scrollTop; box.innerHTML = h; box._h = h; box.scrollTop = y;
  }
  function pxOpen(key, back) {
    var t = tByKey(key); if (!t) return;
    PX_KEY = key; PX_BACK = back || document.activeElement;
    var e = pxEl(), box = e.querySelector(".pwx-in"); box._h = ""; e.hidden = false; document.documentElement.classList.add("pwx-on");
    pxPaint(); box.scrollTop = 0;
    var b = box.querySelector("[data-pwx-mode=easy]") || box; try { b.focus({ preventScroll: true }); } catch (x) {}
  }
  function pxClose() {
    var e = document.getElementById("pwx"); if (!e || e.hidden) return;
    e.hidden = true; document.documentElement.classList.remove("pwx-on");
    var b = PX_BACK; PX_BACK = null; if (b && b.isConnected) { try { b.focus({ preventScroll: true }); } catch (x) {} }
  }
  function pxSave(key) {
    if (!DB) return Promise.reject(new Error("no db"));
    return DB.doc(pxDoc(key)).set({ at: new Date().toISOString(), task: (tByKey(key) || {}).name || "", items: pxItems(key) });
  }
  function pxRules(t, mode) {
    var f = pxFacts(t);
    return "[Brainy 홈 프로젝트 탭 · 태스크 방 「💡 쉽게 보기」 — 설명만 한다]\n" +
      "- 도구를 쓰지 말고, 아래 「이 방 자료」만 보고 바로 답한다. 파일 · 노트 · 완료 기준 · 상태를 만들거나 바꾸지 않고, 일을 진행 · 실행하지 않으며, 승인을 묻거나 받지 않는다.\n" +
      "- 보고 블록(```report) · 승인 블록(```approve) · choices 블록은 쓰지 않는다. 「진행할까요?」 같은 되묻기 없이 설명으로 끝낸다.\n" +
      "- 자료에 「없음」인 것은 꾸미지 말고 「노트에 없어요」라고 말한다. 숫자 · 이름 · 날짜는 자료에 있는 것만 쓴다.\n" +
      "- 동욱은 이 방의 맥락을 놓쳐 쉽게 다시 듣고 싶어 한다. 전문용어는 처음 나올 때 괄호로 쉬운 뜻. 폰으로 볼 수 있다 — 문단은 짧게.\n" +
      (mode === "draw" ? "- 이번에는 그림이 꼭 필요하다: ```흐름 블록 하나 + 바로 아래 「### 그림 풀이」. 그림 상자는 자료에 있는 사실로만.\n" : "") +
      "\n[이 방 자료]\n" + pxData(f) + "\n\n" + (window.ER ? ER.RULE : "");
  }
  function pxAsk(key, mode, said) {
    var t = tByKey(key), M = PX_MODE[mode], q = M ? M.q : String(said || "").trim();
    if (!t) return;
    if (!q) { toast("무엇이 헷갈리는지 한 줄 써 주세요."); return; }
    if (pxItems(key).some(function (y) { return PX_RUN[y.at]; })) return;
    if (!DB || !PX_SM) { toast("아직 연결 중이에요 — 몇 초 뒤 다시 눌러 주세요."); return; }
    var at = new Date().toISOString(), x = { q: q, mode: mode || "ask", at: at, wait: true };
    var past = pxItems(key).filter(function (y) { return y.a && !y.err && !y.wait; }).slice(-PX_PAST);
    x.chatRoom = BRAINY_ENGINE.room(pxItems(key));
    PX[key] = { items: pxItems(key).concat([x]) }; PX_RUN[at] = { text: "" }; if (!M) PX_SAY[key] = "";
    var a = document.activeElement; if (a && a.closest && a.closest("#pwx") && a.matches("input")) a.blur();
    pxPaint(); pxSave(key).catch(function () {});
    var msgs = [{ role: "user", content: pxRules(t, mode) }];
    past.forEach(function (y) { msgs.push({ role: "user", content: y.q }, { role: "assistant", content: String(y.a).slice(0, 1200) }); });
    msgs.push({ role: "user", content: M ? M.ask : q });
    PX_SM(msgs, { engine: "claude", cache: false, tools: [], explainOnly: true, chatRoom: x.chatRoom,
      onText: function (u) {
        if (!PX_RUN[at] || !u || !u.text || u.text.indexOf("⋯ ") === 0) return;
        PX_RUN[at].text = u.text;
        var el = document.querySelector("#pwx .pwx-part"); if (el) el.textContent = u.text;
      }
    }).then(function (r) {
      x.a = String((r && r.text) || "").replace(/```(?:report|approve|choices)[\s\S]*?(```|$)/g, "").trim() || "(빈 답)";   // 혹시 와도 그리지 않는다 — 설명만
    }, function (e) {
      x.err = (e && e.code === "unavailable") ? "맥이 꺼져 있거나 바빠서 답하지 못했어요. 맥이 켜져 있는지 보고 다시 물어봐 주세요." : "답을 받지 못했어요" + (e && e.message ? " — " + e.message : "");
    }).then(function () {
      delete x.wait; delete PX_RUN[at];
      pxSave(key).catch(function () { toast("설명을 저장하지 못했어요 — 인터넷을 봐 주세요."); });
      pxPaint();
    });
  }
  function pxAgain(key) {
    var L = pxItems(key), x = L[L.length - 1]; if (!x) return;
    PX[key] = { items: L.slice(0, -1) }; pxAsk(key, PX_MODE[x.mode] ? x.mode : "", x.q);
  }
  /* 방 머리 단추 — 대화 칸 맨 위라 폰에서도 늘 보인다 (pw-talk.js pwCfg head) */
  function pxBtn(t) { return '<button type="button" class="pwx-open" data-pwx-open="' + esc(t.key) + '" aria-haspopup="dialog">💡 쉽게 보기</button>'; }
  function pxConnect(sm) { PX_SM = sm; }
  function pxRemote(key, data) {   // 다른 기기에서 묻고 답한 것 — 이 화면이 묻는 중이면 덮지 않는다
    if (pxItems(key).some(function (y) { return PX_RUN[y.at]; })) return;
    PX[key] = data || { items: [] }; if (PX_KEY === key) pxPaint();
  }
  document.addEventListener("click", function (e) {
    var o = e.target.closest && e.target.closest("[data-pwx-open]"); if (o) { e.preventDefault(); pxOpen(o.getAttribute("data-pwx-open"), o); return; }
    if (!e.target.closest || !e.target.closest("#pwx")) return;
    if (e.target.closest("[data-pwx-close]")) { pxClose(); return; }
    var m = e.target.closest("[data-pwx-mode]"); if (m) { pxAsk(PX_KEY, m.getAttribute("data-pwx-mode")); return; }
    if (e.target.closest("[data-pwx-ask]")) { var inp = document.querySelector("#pwx [data-pwx-say]"); pxAsk(PX_KEY, "", inp && inp.value); return; }
    if (e.target.closest("[data-pwx-again]")) pxAgain(PX_KEY);
  });
  document.addEventListener("input", function (e) { if (e.target.matches && e.target.matches("#pwx [data-pwx-say]")) PX_SAY[PX_KEY] = e.target.value; });
  document.addEventListener("keydown", function (e) {
    var on = document.getElementById("pwx"); if (!on || on.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); pxClose(); return; }
    if (e.key === "Enter" && !e.isComposing && e.target.matches && e.target.matches("#pwx [data-pwx-say]")) { e.preventDefault(); pxAsk(PX_KEY, "", e.target.value); return; }
    if (e.key === "Tab") {   // 창 안에서만 돈다
      var F = Array.prototype.filter.call(on.querySelectorAll("button,input,a[href],summary,[tabindex='0']"), function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!F.length) return;
      if (e.shiftKey && document.activeElement === F[0]) { e.preventDefault(); F[F.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === F[F.length - 1]) { e.preventDefault(); F[0].focus(); }
    }
  });
  window.addEventListener("hashchange", function () { var t = curTask(); if (!t || t.key !== PX_KEY) pxClose(); });   // 다른 태스크 · 화면으로 가면 닫는다
