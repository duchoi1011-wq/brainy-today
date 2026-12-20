  /* ---------- 🧹 밀린 결산 AI 정리 (2026-12-20 동욱 「밀린 결산도 정리하는 버튼 만들어 ai에 넘겨서 만들어」) — 계산은 home-backlog.js(BACKLOG)
     · 한 카드 blgCard(where) 를 세 곳이 같이 쓴다: 🗂 브리핑·결산 안(#today/morning|daily|weekly|monthly 맨 위) · 🗳 기록 탭 결산(#notes/led 맨 위) · ✅ 확인(#today/confirm 🗳 결산 아래).
       상태(S.blg)도 하나 — 한 곳에서 정리하면 세 곳에 같은 결과가 보인다.
     · 대상 = 열린 결산 대기(ledgerOpen) + 아직 답 안 한 하루 · 주간 · 마찰 · 월간 결산(S.reports, 아침 계획 제외). 0건이면 확인에서 비활성 단추만 보여 주고 보내지 않는다.
       결산 원장 · 결산 목록을 서버에서 한 번이라도 읽기 전에는 보내지 않는다(빠진 채 정리하지 않게).
     · 보내기 = 기존 S.sample 맥 경로 JSON 한 번 — 앱 도구를 주지 않는다(읽기만 · 답하기 · 저장 없음). 결과는 이 화면 메모리에만(서버 · 기기에 안 남김).
     · 늦게 온 답(멈춘 뒤 · 다시 보낸 뒤)은 버린다(seq). 결과 뒤 결산이 바뀌면 「바뀌었어요」와 처리됨 · 새로 수를 보이고 다시 정리를 권한다.
     · 결산 대기 답하기 · 결산 답함 표시 · 명령 보내기는 하지 않는다 — 정하는 곳은 그대로(기록 탭 결산 대기 · 각 결산 칸). */
  S.blg = { busy: false, ctl: null, seq: 0, pend: null, res: null, err: "", msg: "", sends: [] };
  function blgTargets() { return BACKLOG.targets(ledgerOpen(), S.reports); }
  function blgReady() {
    if (!S.sample || typeof S.sample.json !== "function" || S.sampleOff) return { ok: false, why: "맥 Brainy와 연결이 안 돼서 지금은 보낼 수 없어요" };
    if (!S.lgRead || !S.repRead) return { ok: false, why: "결산을 서버에서 아직 다 못 읽었어요 — 빠진 채 보내지 않게 잠깐 기다려요" };
    return { ok: true };
  }
  function blgRun() {
    var B = S.blg; if (B.busy) return;
    var T = blgTargets();
    if (!T.length) { B.err = ""; B.msg = "정리할 밀린 결산이 없어요 — 보내지 않았어요"; render(); return; }
    if (!blgReady().ok) { render(); return; }
    var sg = BACKLOG.sig(T), now = Date.now(), cs = BACKLOG.canSend(B.sends, sg, now);
    if (!cs.ok) { B.err = ""; B.msg = cs.why; render(); return; }
    var seq = ++B.seq, ctl = typeof AbortController === "function" ? new AbortController() : null;
    B.busy = true; B.ctl = ctl; B.err = ""; B.msg = ""; B.pend = { n: T.length, at: now, sig: sg };
    B.sends = B.sends.filter(function (s) { return now - s.at < 2 * 3600e3; }).concat([{ sig: sg, at: now }]);
    render();
    var opts = { cache: false }; if (ctl) opts.signal = ctl.signal;   /* tools 없음 — 맥이 앱에 아무것도 적지 않는다 */
    Promise.resolve().then(function () { return S.sample.json(BACKLOG.prompt(T, TODAY), opts); }).then(function (raw) {
      if (seq !== B.seq) return;   /* 멈췄거나 다시 보낸 뒤 늦게 온 답 */
      var p = BACKLOG.parse(raw, T);
      B.res = Object.assign(p, { at: new Date().toISOString(), sig: sg, ids: T.map(function (t) { return t.id; }), T: T });
      B.busy = false; B.ctl = null; B.pend = null; render();
    }).catch(function (e) {
      if (seq !== B.seq) return;
      B.busy = false; B.ctl = null; B.pend = null;
      B.err = (e && e.code === "invalid_json" ? "AI 답을 읽지 못했어요" : "정리하지 못했어요 — " + ((e && e.message) || "연결을 확인해 주세요")) + (B.res ? " · 아래는 지난 정리예요" : "");
      render();
    });
  }
  function blgStop() {
    var B = S.blg; if (!B.busy) return;
    B.seq++; var c = B.ctl; B.busy = false; B.ctl = null; B.pend = null; B.err = ""; B.msg = "멈췄어요. 뒤늦게 도착한 답은 표시하지 않아요.";
    if (c) { try { c.abort(); } catch (e) {} }
    render();
  }
  function blgAct(act) {
    if (act === "blgrun") { blgRun(); return true; }
    if (act === "blgclose") { S.blg.res = null; S.blg.msg = ""; S.blg.err = ""; render(); return true; }
    if (act === "blgstop") { blgStop(); return true; }
    return false;
  }
  function blgLabel(t) { return t.src === "ledger" ? "결산 대기 " + t.n + "번" : t.kindLabel + (t.date ? " " + md(t.date) : ""); }
  function blgHref(t) { return t.src === "ledger" ? "#notes/led" : "#today/" + t.tab; }
  /* 출처 칩 — 그 결산을 정하는 자리로. 지금 보고 있는 칸이면 글만(같은 칸으로 가는 단추는 두지 않는다 · 앱 규칙 「만들 때」 24) */
  function blgChip(t, gone) {
    var lb = esc(blgLabel(t)) + (gone ? " · 처리됨" : ""), hr = blgHref(t);
    if (gone || location.hash === hr) return '<span class="pill' + (gone ? "" : " accent") + '">' + lb + "</span>";
    return '<a class="chip blg-src" href="' + esc(hr) + '" aria-label="' + esc(blgLabel(t) + " 보러 가기 — " + t.title) + '">' + lb + " →</a>";
  }
  function blgResult(r, T) {
    var d = BACKLOG.diff(r.ids, T), byId = {}, gone = {}, stale = r.sig !== BACKLOG.sig(T);
    r.T.forEach(function (t) { byId[t.id] = t; });
    d.gone.forEach(function (id) { gone[id] = 1; });
    var h = '<div class="blg-res" aria-label="AI 정리 결과"><p class="small muted">' + esc(whenKo(r.at)) + " 정리 · " + r.ids.length + "건 기준 · 묶음 " + r.groups.length + "</p>";
    if (stale) h += '<p class="notice warn small" role="status">정리한 뒤 결산이 바뀌었어요' + (d.gone.length ? " — 처리됨 " + d.gone.length : "") + (d.added.length ? (d.gone.length ? " · " : " — ") + "새로 " + d.added.length : "") + (T.length ? ". 「다시 정리하기」로 지금 자료에 맞춰요." : ". 지금은 밀린 결산이 없어요.") + "</p>";
    if (r.summary) h += '<p class="blg-sum">' + esc(r.summary) + "</p>";
    r.groups.forEach(function (g) {
      h += '<article class="blg-g p' + g.prio + '"><div class="blg-gh"><span class="pill' + (g.prio === 1 ? " warn" : g.prio === 2 ? " accent" : "") + '">' + esc(g.prioLabel) + "</span><b>" + esc(g.title) + "</b></div>";
      if (g.points.length) h += '<ul class="blg-pts">' + g.points.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
      if (g.decide.length) h += '<div class="blg-sub"><h4>✋ 내가 정할 것</h4><ul>' + g.decide.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
      if (g.evidence.length) h += '<div class="blg-sub"><h4>📎 근거</h4><ul>' + g.evidence.map(function (e) { var t = byId[e.id]; return "<li><span class=\"muted\">" + esc(t ? blgLabel(t) : e.id) + "</span> 「" + esc(e.quote) + "」" + (e.ok ? "" : ' <span class="pill warn">원문에서 못 찾음</span>') + "</li>"; }).join("") + "</ul></div>";
      h += '<div class="blg-srcs" aria-label="이 묶음에 든 결산">' + g.src.map(function (id) { return byId[id] ? blgChip(byId[id], gone[id]) : ""; }).join("") + "</div></article>";
    });
    if (r.missing.length) h += '<article class="blg-g blg-miss"><div class="blg-gh"><span class="pill warn">AI가 빠뜨림 ' + r.missing.length + "</span><b>묶음에 안 들어간 결산 — 직접 봐 주세요</b></div><ul>" + r.missing.map(function (id) { var t = byId[id]; return t ? "<li>" + esc(t.title) + '</li>' : ""; }).join("") + '</ul><div class="blg-srcs">' + r.missing.map(function (id) { return byId[id] ? blgChip(byId[id], gone[id]) : ""; }).join("") + "</div></article>";
    var fix = [r.unknown ? "모르는 번호 " + r.unknown : "", r.dupes ? "두 번 넣은 번호 " + r.dupes : "", r.dropped ? "빈 묶음 " + r.dropped : ""].filter(Boolean);
    if (fix.length) h += '<p class="small muted">AI 답에서 ' + esc(fix.join(" · ")) + "개를 빼고 보여 줘요.</p>";
    return h + "</div>";
  }
  function blgCard(where) {
    var B = S.blg, T = blgTargets(), c = BACKLOG.counts(T), r = B.res;
    if (!c.all && !B.busy) {
      if (where !== "confirm") return "";
      var ready = S.lgRead && S.repRead;
      return '<section class="card blg blg-empty"><button type="button" class="btn quiet blg-btn" data-act="blgrun" disabled>밀린 결산 AI 정리</button><span class="small muted">' + (ready ? "밀린 결산이 없어요" : "결산을 불러오는 중…") + "</span></section>";
    }
    var rd = blgReady(), sg = BACKLOG.sig(T), cs = BACKLOG.canSend(B.sends, sg, Date.now()), hid = "blg-h-" + where;
    var h = '<section class="card blg" id="blg-' + where + '" aria-labelledby="' + hid + '"><div class="progress-row"><h2 id="' + hid + '">🧹 밀린 결산 AI 정리' + (c.all ? ' <span class="pill warn">' + c.all + "건</span>" : "") + "</h2></div>";
    h += '<p class="small muted">' + (c.all ? esc(BACKLOG.countText(c)) + " — 우선순위와 정할 일을 묶어 보여 줘요. AI는 읽기만 해요." : "지금은 밀린 결산이 없어요.") + "</p>";
    if (B.busy) h += '<div class="cf-acts"><span class="pill accent" role="status">정리하는 중… ' + (B.pend ? B.pend.n : c.all) + '건</span><button type="button" class="btn blg-btn" data-act="blgstop">■ 멈추기</button></div>';
    else if (c.all) {
      var why = !rd.ok ? rd.why : !cs.ok ? cs.why : "";
      h += '<div class="cf-acts"><button type="button" class="btn primary blg-btn" data-act="blgrun"' + (why ? " disabled" : "") + ">" + (r && r.sig === sg ? "🧹 다시 정리하기" : "🧹 AI로 정리하기") + " (" + c.all + "건)</button>" + (why ? '<span class="small muted cf-why">' + esc(why) + "</span>" : "") + "</div>";
      h += '<details class="fold blg-list"><summary>보낼 결산 ' + c.all + "건 보기</summary><ul>" + T.map(function (t) { return "<li><span class=\"muted\">" + esc(blgLabel(t)) + "</span> " + esc(t.title) + "</li>"; }).join("") + "</ul></details>";
    }
    if (B.msg) h += '<p class="small" role="status">' + esc(B.msg) + "</p>";
    if (B.err) h += '<p class="small err" role="status">' + esc(B.err) + "</p>";
    if (r) h += (!B.busy ? '<button class="btn quiet blg-btn blg-close" data-act="blgclose" type="button">정리 결과 닫기</button>' : "") + blgResult(r, T);
    return h + "</section>";
  }
