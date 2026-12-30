  /* ---------- 🧰 스킬 있는 곳 · ＋ 새 스킬 만들기 · 🔗 기존 스킬에 합치기 — 화면 · 누름 (2026-12-30 · 계산은 skill-make.js SKM)
     · 업무 중 담당 · 스킬 고르는 곳(home-department.js 「담당·목표 바꾸기」 · home-talkopen.js 🏢 바꾸기)과 부서 · 팀 방에서 같은 칸을 쓴다(열쇠 = 일 번호 또는 team:<경로>).
     · 새 스킬: 이름 · 반복 상황 · 원하는 방법 · 검수 기준 → 「미리보기」 → 사람이 고른 길 하나만:
         🧩 스킬 후보로 저장 — 기존 앱 길(스킬·에이전트 화면 「후보」 = marks/abil · abilDo: 서버 지금 값 읽기 → 판 맞을 때만 쓰기). 쓴 뒤 서버에서 다시 읽어 있을 때만 「저장 확인」.
            후보는 기록일 뿐 — 스킬 파일이 생기거나 켜진 게 아니라고 함께 적는다. 검토 · 승인은 🧩 후보 화면에서.
         ✍ 지금 대화 입력칸에 만들기 요청 넣기 — 이 일 대화(#wt-in) · 부서 · 팀 대화(#chat-input) 입력칸 뒤에 잇기만. 보내기는 직접(자동 발송 없음).
         📋 요청 글 복사 — T3 · 듀엣 · Slack 에 붙여 넣기용.
     · 합치기 추천: SKM.mergeRec(이 대화에서 내가 직접 보낸 최근 말의 고침 · 실패 신호) — 기존 스킬명 · 근거 · 추가할 줄 · 검수 기준 + 「따로 새 스킬로」.
     · 여기서 스킬 파일 · 지침 · 조직도를 만들거나 고치거나 켜지 않는다. ---------- */
  S.skm = S.skm || { open: {}, f: {}, prev: {}, msg: {}, ctx: {} };
  var skmStRaw, skmStVal = SKM.stNorm(null);
  function skmSt() { var r = S.main && S.main.org ? S.main.org.skillSt : null; if (r !== skmStRaw) { skmStRaw = r; skmStVal = SKM.stNorm(r); } return skmStVal; }
  function skmName(n) { return typeof ORGDEPT === "object" && ORGDEPT.SKN && ORGDEPT.SKN[n] ? ORGDEPT.SKN[n] + " · " + n : n; }
  function skmMark(n, team) { return SKM.mark(n, skmSt(), team); }
  /* 칸 옆 짧은 표시 — 모를 땐 빈칸(칸마다 「모름」을 되풀이하지 않고 skmNote 한 줄로) */
  function skmTag(n, team) { var m = skmMark(n, team), M = SKM.MARK[m]; return M && M.short ? M.short : ""; }
  function skmNote() { var t = SKM.note(skmSt()); return t ? '<p class="small muted skm-note">스킬 ' + esc(t) + " — 고를 수는 있어요.</p>" : ""; }
  /* AI 요청 규칙에 붙는 글 — 모르면 한 번만 「모름」 */
  function skmMarkText(n, team) { var m = skmMark(n, team), M = SKM.MARK[m]; return M ? M.long + (M.ok ? " · 맥이 폴더 확인" : "") : "설치 여부 모름"; }
  /* 지금 쓰는 말이 이 칸의 대화인가 — 일: WT 대화 문서 · 팀: 열린 부서 · 팀 대화 */
  function skmTurns(o) {
    try {
      if (o.doc && typeof WT === "object" && WT.cur() === o.doc) return (WT.turns() || []).filter(function (x) { return x && x.role === "user" && !(typeof FB === "object" && FB.turnSkip(x)); }).map(function (x) { return x.content; });
      if (o.teamChat) { var th = (S.chat && S.chat.team === o.teamChat ? S.chat : (S.threads || []).filter(function (x) { return x && x.team === o.teamChat; })[0]) || {}; return (th.turns || []).filter(function (x) { return x && x.role === "user" && !x.pending; }).map(function (x) { return x.content; }); }
    } catch (e) {}
    return [];
  }
  /* o: { where, team, doc(일 대화 문서), teamChat(팀 경로), skills, check, kindLabel, lock, base } */
  function skmRec(o) { return SKM.mergeRec({ msgs: skmTurns(o), skills: o.skills, st: skmSt(), team: o.team, lock: o.lock, base: o.base, check: o.check, kindLabel: o.kindLabel }); }
  function skmMsgHtml(key) {
    var M = S.skm.msg[key], A = S.abMsg && S.abMsg.at === "skm:" + key && S.abMsg.err ? S.abMsg : null;
    if (A && !(M && M.at > (A.t0 || 0))) M = { t: A.t, err: true };
    if (!M) return "";
    return '<p class="small skm-msg' + (M.err ? " err" : "") + '" role="status">' + esc(M.t) + (M.link ? ' <a href="' + esc(M.link) + '">' + esc(M.linkT || "열기") + "</a>" : "") + "</p>";
  }
  function skmMergeHtml(key, o) {
    var r = skmRec(o); if (!r) return "";
    S.skm.ctx[key] = o;
    var h = '<div class="skm-merge" role="group" aria-label="기존 스킬에 합치기 추천"><p><b>🔗 ' + (r.skill ? "기존 스킬에 합치기 추천" : "맞는 기존 스킬이 없어요 — 따로 만들기 후보") + "</b></p>";
    if (r.skill) h += '<p class="small">기존 스킬 · <b>' + esc(skmName(r.skill)) + "</b>" + (SKM.MARK[r.mark] && SKM.MARK[r.mark].short ? ' <span class="muted">(' + esc(SKM.MARK[r.mark].short) + ")</span>" : "") + "</p>";
    h += '<p class="small">근거 · ' + esc(r.why) + '</p><p class="small">추가할 줄 · ' + esc(r.line.replace(/^- /, "")) + '</p><p class="small">검수 기준 · ' + esc(r.check) + "</p>";
    h += '<div class="row skm-acts">' + (r.skill ? '<button type="button" class="btn" data-skm="mergeask" data-skm-k="' + esc(key) + '">✍ 합치기 제안 요청을 입력칸에</button>' : "") +
      '<button type="button" class="btn quiet" data-skm="mergenew" data-skm-k="' + esc(key) + '">＋ 따로 새 스킬로</button></div>';
    return h + '<p class="small muted">추천만이에요 — 스킬 파일은 제안을 보고 「넣어」 한 뒤에만 바뀌어요.</p>' + skmMsgHtml(key + ":m") + "</div>";
  }
  function skmBoxHtml(key, o) {
    S.skm.ctx[key] = o;
    var f = S.skm.f[key] || {}, d = SKM.draft(f), open = !!S.skm.open[key], prev = !!S.skm.prev[key], busy = !!S.abBusy, why = SKM.why(d, { st: skmSt(), team: o.team });
    var fld = function (k, label, ph, max) { return '<label class="dept-f"><span>' + label + '</span><input data-ime="1" data-skm-f="' + k + '" data-skm-k="' + esc(key) + '" maxlength="' + max + '" value="' + esc(f[k] || "") + '" placeholder="' + esc(ph) + '"></label>'; };
    var h = '<details class="skm-d" data-skm-open="' + esc(key) + '"' + (open ? " open" : "") + '><summary class="skm-s">＋ 새 스킬 만들기 <span class="small muted">— 있는 스킬로 안 될 때</span></summary><div class="skm-b">';
    h += fld("name", "스킬 이름", "예: inquiry-digest", SKM.LIM.name) + fld("when", "언제(반복 상황)", "예: 주간 광고 보고 때마다 문의가 빠짐", SKM.LIM.when) +
      fld("how", "원하는 방법", "예: 문의 시트와 보고를 대조해 빠진 건을 먼저 표시", SKM.LIM.how) + fld("check", "검수 기준", o.check || "예: 빠진 문의 0건을 사람이 확인", SKM.LIM.check);
    h += '<div class="row skm-acts"><button type="button" class="btn" data-skm="prev" data-skm-k="' + esc(key) + '">미리보기</button></div>';
    if (prev) {
      if (why) h += '<p class="small skm-msg err" role="status">' + esc(why) + "</p>";
      else {
        h += '<pre class="skm-pv" aria-label="만들기 요청 미리보기">' + esc(SKM.request(d, o)) + "</pre>";
        h += '<p class="small muted">아래에서 하나를 골라야만 넘어가요 — 고르기 전엔 아무 데도 저장 · 전송하지 않아요.</p><div class="row skm-acts">' +
          '<button type="button" class="btn primary" data-skm="save" data-skm-k="' + esc(key) + '"' + (busy ? " disabled" : "") + ">🧩 스킬 후보로 저장</button>" +
          (o.doc || o.teamChat ? '<button type="button" class="btn" data-skm="ask" data-skm-k="' + esc(key) + '">✍ 지금 대화 입력칸에 요청 넣기</button>' : "") +
          '<button type="button" class="btn quiet" data-skm="copy" data-skm-k="' + esc(key) + '">📋 요청 글 복사</button></div>' +
          '<p class="small muted">후보 저장은 기록이에요 — 스킬이 만들어지거나 켜지는 건 🧩 후보 화면에서 검토 · 승인하고 대화에서 「넣어」 한 뒤예요.</p>';
      }
    }
    return h + skmMsgHtml(key) + "</div></details>";
  }
  /* 칸 하나만 다시 — 쓰던 글 · 한글 조합은 그대로 */
  function skmRedraw(el, key) {
    var b = el && el.closest(".skm-d"), o = S.skm.ctx[key]; if (!b || !o) { if (typeof render === "function") render(); return; }
    var w = document.createElement("div"); w.innerHTML = skmBoxHtml(key, o); b.replaceWith(w.firstChild);
  }
  /* 입력칸에 잇기만 — 보내기는 직접 */
  function skmPut(o, tx, key) {
    var put = function (inp) { if (!inp) return false; var cur = inp.value.replace(/\s+$/, ""); if (cur.indexOf(tx) >= 0) return true; inp.value = cur ? cur + "\n\n" + tx : tx; try { inp.dispatchEvent(new Event("input", { bubbles: true })); inp.focus(); } catch (e) {} return true; };
    if (o.doc && typeof wtRevealChat === "function" && typeof WT === "object" && WT.cur() === o.doc) {
      var wrap = document.querySelector(".wt-ttwrap[hidden]"), row = wrap && wrap.querySelector("[data-ttn]");
      if (row) wtRevealChat(row.getAttribute("data-ttn"));
    }
    if (o.doc) return put(typeof WT === "object" && WT.cur() === o.doc ? document.getElementById("wt-in") : null);
    if (o.teamChat) {
      if (S.chat && S.chat.team === o.teamChat && put(document.getElementById("chat-input"))) return true;
      if (typeof openTeamChat === "function") { openTeamChat(o.teamChat); setTimeout(function () { if (!(S.chat && S.chat.team === o.teamChat) || !put(document.getElementById("chat-input"))) skmCopy(tx, key); }, 80); return true; }
    }
    return false;
  }
  function skmCopy(tx, key, okMsg) {
    var say = function (t, err) { if (key) { S.skm.msg[key] = { t: t, err: !!err, at: Date.now() }; var o = S.skm.ctx[key.replace(/:m$/, "")]; var el = document.querySelector('[data-skm-k="' + CSS.escape(key.replace(/:m$/, "")) + '"]'); if (el && !/:m$/.test(key)) skmRedraw(el, key); else if (typeof render === "function") render(); } };
    if (!(navigator.clipboard && navigator.clipboard.writeText)) { say("복사가 안 돼요 — 미리보기 글을 길게 눌러 직접 복사해 주세요.", true); return; }
    navigator.clipboard.writeText(tx).then(function () { say(okMsg || "복사했어요 — 붙여 넣고 직접 보내요(홈은 보내지 않아요)."); }, function () { say("복사가 안 됐어요 — 미리보기 글을 직접 복사해 주세요.", true); });
  }
  /* 🧩 후보 저장 — 기존 스킬·에이전트 화면의 저장 길(abilDo) 그대로. 서버에서 다시 읽어 있을 때만 「저장 확인」 */
  function skmSave(key, el) {
    var o = S.skm.ctx[key], d = SKM.draft(S.skm.f[key]), why = o ? SKM.why(d, { st: skmSt(), team: o.team }) : "칸을 다시 열어 주세요";
    var say = function (t, err, link) { S.skm.msg[key] = { t: t, err: !!err, at: Date.now(), link: link, linkT: "🧩 후보 목록 열기" }; skmRedraw(document.querySelector('.skm-d[data-skm-open="' + CSS.escape(key) + '"]') ? document.querySelector('.skm-d[data-skm-open="' + CSS.escape(key) + '"] [data-skm-k]') : el, key); };
    if (why) { say(why, true); return; }
    if (typeof abilDo !== "function" || typeof ABIL !== "object" || typeof opsStore !== "function") { say("이 화면에서는 후보를 저장할 수 없어요 — 📋 요청 글 복사를 써 주세요.", true); return; }
    var nid = ABIL.newId(), at = "skm:" + key;
    S.skm.msg[key] = { t: "저장하는 중…", at: Date.now() };
    if (S.abMsg && S.abMsg.at === at) S.abMsg = null;
    abilDo({ t: "candAdd", id: nid, kind: "skill", name: d.name, memo: SKM.memo(d, o), parts: [] }, at, d.name + " — 스킬 후보로 저장", function () {
      S.skm.msg[key] = { t: "서버에서 다시 읽어 확인하는 중…", at: Date.now() };
      opsStore().read("marks/abil").then(function (r) {
        var mg = ABIL.mgNorm(r.data), hit = mg.cands.some(function (c) { return c.id === nid && c.name === d.name && c.kind === "skill"; });
        if (hit) { S.skm.f[key] = {}; S.skm.prev[key] = false; }
        say(hit ? "✓ 「" + d.name + "」 스킬 후보 저장 확인(서버에서 다시 읽음) — 아직 스킬 파일이 생기거나 켜진 건 아니에요. 검토 · 승인은 후보 목록에서." : "저장 뒤 다시 읽었는데 후보가 안 보여요 — 만들어지지 않았어요. 잠시 뒤 다시 눌러 주세요.", !hit, hit ? "#today/ops/skills/cand" : "");
      }, function () { say("저장은 됐다고 왔지만 다시 읽어 확인하지 못했어요 — 🧩 후보 목록에서 직접 확인해 주세요.", true, "#today/ops/skills/cand"); });
    });
    if (!S.abBusy && S.abMsg && S.abMsg.at === at && S.abMsg.err) say(S.abMsg.t, true);   /* abilDo 가 바로 막은 때(연결 · 보기 전용) */
  }
  function skmAct(t) {
    var a = t.getAttribute("data-skm"), key = t.getAttribute("data-skm-k") || "", o = S.skm.ctx[key]; if (!o) return;
    if (a === "prev") { S.skm.prev[key] = true; S.skm.msg[key] = null; skmRedraw(t, key); return; }
    if (a === "save") { skmSave(key, t); return; }
    var d = SKM.draft(S.skm.f[key]);
    if (a === "ask" || a === "copy") {
      var why = SKM.why(d, { st: skmSt(), team: o.team }); if (why) { S.skm.msg[key] = { t: why, err: true, at: Date.now() }; skmRedraw(t, key); return; }
      var tx = SKM.request(d, o);
      if (a === "copy") { skmCopy(tx, key); return; }
      S.skm.msg[key] = skmPut(o, tx, key) ? { t: "입력칸에 넣었어요 — 읽고 고친 뒤 직접 보내요(아직 아무것도 안 만들었어요).", at: Date.now() } : { t: "이 대화 입력칸이 지금 안 열려 있어요 — 📋 요청 글 복사를 써 주세요.", err: true, at: Date.now() };
      skmRedraw(t, key); return;
    }
    if (a === "mergeask") {
      var r = skmRec(o), tx2 = SKM.mergeAsk(r, o);
      S.skm.msg[key + ":m"] = !tx2 ? { t: "합칠 기존 스킬이 지금은 없어요.", err: true, at: Date.now() } : skmPut(o, tx2, key + ":m") ? { t: "입력칸에 넣었어요 — 읽고 직접 보내요. 스킬 파일은 아직 그대로예요.", at: Date.now() } : { t: "이 대화 입력칸이 안 열려 있어요 — 대화를 연 뒤 다시 눌러 주세요.", err: true, at: Date.now() };
      if (typeof render === "function") render(); return;
    }
    if (a === "mergenew") {
      var r2 = skmRec(o), f = S.skm.f[key] = S.skm.f[key] || {};
      if (r2 && !f.when) f.when = r2.why.replace(/^.*— /, "").replace(/[「」]/g, "").slice(0, SKM.LIM.when);
      if (r2 && !f.check) f.check = r2.check.slice(0, SKM.LIM.check);
      S.skm.open[key] = true; S.skm.prev[key] = false;
      if (typeof render === "function") render();
      setTimeout(function () { var n = document.querySelector('[data-skm-f="name"][data-skm-k="' + CSS.escape(key) + '"]'); if (n) try { n.focus(); n.scrollIntoView({ block: "center" }); } catch (e) {} }, 30);
    }
  }
  if (typeof document !== "undefined") {
    document.addEventListener("click", function (ev) { var t = ev.target.closest && ev.target.closest("[data-skm]"); if (!t || (typeof app === "object" && app && !app.contains(t))) return; ev.preventDefault(); skmAct(t); });
    document.addEventListener("input", function (ev) {
      var e = ev.target; if (!e || !e.getAttribute || !e.getAttribute("data-skm-f")) return;
      var k = e.getAttribute("data-skm-k"), f = S.skm.f[k] = S.skm.f[k] || {}; f[e.getAttribute("data-skm-f")] = e.value;
      if (S.skm.prev[k]) { S.skm.prev[k] = false; var pv = e.closest(".skm-b"); if (pv) pv.querySelectorAll(".skm-pv, .skm-acts:not(:first-of-type), .skm-msg").forEach(function (x) { x.remove(); }); }   /* 고치면 미리보기를 다시 봐야 넘어간다 */
    }, true);
    document.addEventListener("toggle", function (ev) { var d = ev.target; if (d && d.getAttribute && d.getAttribute("data-skm-open") != null) S.skm.open[d.getAttribute("data-skm-open")] = d.open; }, true);
  }
