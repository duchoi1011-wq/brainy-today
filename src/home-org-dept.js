  /* ---------- 🗂 조직도 — 부서별 할 일 · 「끝난 일 → 어떤 스킬을 최적화할까요?」 (2026-12-29) ----------
     home-org.js 의 창 안에 그리는 두 칸. 계산은 org-dept.js. 재료: 맥이 올린 snapshot/main.org(부서 · 소속 · 규칙 · 최근 끝난 일) · 내 일 줄(thAllRows — 상태가 붙은 것) · 답한 표시 marks/orgKeep · 명령 S.cmds.
     · 부서 칸은 보기 · 이동만. 필요한 일 셋까지 보이고 나머지 · 소속은 접는다. 보류는 수만.
     · 끝난 일 칸만 맥에 보낸다: 스킬 고르기 → 확인 칸 → 「네, 보내기」 한 번. 「남기지 않기」는 표시만(되돌리기 있음).
     · 표시는 서버에서 읽고 그 일 한 칸만 바꿔 쓴다(버전 맞춰). 보냈는지 모르는 것도 보낸 것으로 쳐 두 번 보내지 않는다.
     · 업무 대화에서 먼저 답한 일(노트 로그의 「배운 것 |」)은 맥이 kept 로 올려 다시 묻지 않는다. */
  var thK = { id: "", v: "", sk: "", t: "", busy: false, msg: "", err: false, cmds: {} };
  function thOrgD() { return S.main && ORGDEPT.valid(S.main.org) ? S.main.org : null; }
  function okSnap(s) { S.okeep = s.exists ? s.data() : {}; if (!(s.metadata && s.metadata.fromCache)) S.okReady = true; }
  function thKeepList() {
    var o = thOrgD(), m = (S.okeep && S.okeep.items) || {};
    return ((o && o.done) || []).map(function (x) {
      var id = ORGDEPT.id(x), k = m[id] || null, c = ORGDEPT.cmdOf(x, k, S.cmds);
      if (c && c.missing && thK.cmds[c.id]) c = thK.cmds[c.id];
      /* lost — 표시는 있는데 맥에 간 명령을 못 찾음(보내다 창이 닫힘 · 연결 끊김). 2분은 보내는 중으로 본다 */
      var lost = !!k && k.v !== "none" && !k.cmd && !c && !(thK.busy && thK.id === id) && !(Date.now() - Date.parse(k.at) < 120000);
      return { x: x, id: id, mark: k, cmd: c, lost: lost, bad: lost || !!(c && /못|확인 필요|멈춤/.test(c.status || "")), ans: !!(x.kept || k || c) };
    });
  }
  /* 최근 15개 밖의 명령은 따로 읽는다 — 끝난 결과는 한 번, 아직이면 20초마다 */
  function thKeepOld() {
    if (!S.db) return;
    thKeepList().forEach(function (e) {
      var id = e.mark && e.mark.cmd, o = id && thK.cmds[id];
      if (!id || (S.cmds || []).some(function (c) { return c.id === id; }) || (o && (o.status === "끝" || Date.now() - o.readAt < 20000))) return;
      thK.cmds[id] = Object.assign({ id: id, status: "", missing: true }, o, { readAt: Date.now() });
      S.db.collection("cmd").doc(id).get().then(function (s) { var was = thK.cmds[id].status; if (s.exists) { thK.cmds[id] = Object.assign({}, s.data(), { id: id, old: true, readAt: Date.now() }); if (thK.cmds[id].status !== was) thKeepDraw(); } }, function () {});
    });
  }
  function thSkName(s) { return ORGDEPT.SKN[s] ? ORGDEPT.SKN[s] + " · " + s : s; }
  function thKeepWhat(e) {
    var m = e.mark, c = e.cmd;
    if (m && m.v === "none") return "남기지 않기로 함";
    var v = m ? m.v : c ? (/전체 스킬로/.test(String(c.text || "").split("\n")[0]) ? "skill" : "task") : "";
    if (!v) return "업무 대화에서 이미 답함";
    return v === "skill" ? "🧰 스킬 최적화" + (m && m.sk ? " — " + thSkName(m.sk) : "") : "📌 이 태스크에만";
  }
  /* 일반 누름은 현재 화면 위에서 대화. 새 탭·다른 대화 방법은 기존 팀 주소. */
  function thTeamLink(path, lb) { return '<a class="tho-act tho-team" href="' + esc(thTeamHref(path)) + '" data-tho="teamchat" data-team="' + esc(path) + '">' + esc(lb) + "</a>"; }
  /* 업무 중 고른 부서 · 팀 · 스킬(이 기기 brainy-dept:<wk>) — 끝난 일의 프로젝트 · 제목으로 만든 같은 일 번호가 맞을 때만 */
  function thKeepSaved(x) {
    try {
      var wk = TALKHUB.handKey({ proj: x.project || "", title: ORGDEPT.title(x.title) }), raw = dpGet(DP_LS + wk, null);
      var s = raw && DEPT.norm(raw, { wk: wk, proj: x.project || "", title: ORGDEPT.title(x.title), from: raw.from });
      return s;
    } catch (er) { return null; }
  }
  function thKeepSel(x) {
    return TOPEN.keepPick(thOrgD(), thKeepSaved(x));
  }
  function thKeepScope(x) {
    var org = thOrgD(), saved = thKeepSaved(x);
    var path = saved && saved.team || TOPEN.ownTeam(org, x);
    if (!path) return null;
    return { team: TOPEN.team(org, path), skills: TOPEN.teamSkills(org, path).map(function (a) { return a.id; }) };
  }
  function thKeepAsk(e) {
    var x = e.x, on = thK.id === e.id, BZ = thK.busy ? ' aria-disabled="true"' : "", b = function (v, sk, lb) { var p = on && thK.v === v && thK.sk === sk; /* 보내는 동안은 aria-disabled — 끄면 키보드 자리를 잃는다. 막는 것은 thKeepAct */ return '<button type="button" class="tho-act' + (p ? " on" : "") + '" data-tho="keep" data-id="' + e.id + '" data-v="' + v + '" data-sk="' + esc(sk) + '" aria-pressed="' + p + '"' + BZ + ">" + esc(lb) + "</button>"; };
    var h = '<li class="tho-kp" data-kid="' + e.id + '"><p class="tho-kt"><b>' + esc(noT(x.title)) + '</b><span class="muted">' + esc([x.project, x.done.slice(5).replace("-", "/") + " 끝남"].filter(Boolean).join(" · ")) + "</span></p>";
    var scope = thKeepScope(x), sks = scope ? scope.skills : ORGDEPT.skills(x, TALKHUB), R = ORGDEPT.rec(x), ok1 = rqCanCmd() && S.okReady;
    var SL = thKeepSel(x);
    if (R && scope && R.v === "skill" && !sks.includes(R.sk)) R = null;
    if (SL) h += '<div class="tho-rec1 tho-sel"><p><b>🏢 업무 중 고른 것 · ' + esc([SL.team, SL.asked ? "스킬 「" + thSkName(SL.asked) + "」" : "", SL.mode === "repeat" ? "반복 개선" : SL.mode === "once" ? "이번 수정" : ""].filter(Boolean).join(" · ")) + "</b></p>" +
      "<p>" + (SL.v === "skill" ? "🧰 보낼 것 · 스킬 「" + esc(thSkName(SL.skill)) + "」 개선 제안" : "📌 보낼 것 · 이 태스크에만 남기기") + (SL.note ? ' <span class="small muted">— ' + esc(SL.note) + "</span>" : "") + "</p>" +
      '<p class="small muted">' + (SL.v === "skill" ? "맥이 기록에서 되풀이될 순서만 골라 스킬 원본(그 부서 · 팀 프로젝트의 .claude/skills 먼저)에 제안하고 반영 전 확인을 받아요." : "스킬은 그대로 — 맥이 이 태스크 기록에만 배운 것을 남겨요.") + '</p><div class="tho-acts"><button type="button" class="btn" data-tho="keepsel" data-id="' + e.id + '"' + (ok1 ? BZ : " disabled") + ">" + (on && thK.busy ? "보내는 중…" : "업무 중 고른 대로 마무리") + "</button></div></div>";
    if (R) {
      h += '<div class="tho-rec1"><p><b>' + (R.v === "skill" ? "🧰 추천 · 「" + esc(thSkName(R.sk)) + "」에 넣기" : R.v === "task" ? "📌 추천 · 이 태스크에만 남기기" : "추천 · 남길 것 없음") + "</b></p>" + (R.add ? "<p>" + esc(R.add) + "</p>" : "") + (R.why ? '<p class="small muted">왜 · ' + esc(R.why) + "</p>" : "") +
        '<div class="tho-acts"><button type="button" class="btn" data-tho="keeprec" data-id="' + e.id + '"' + (ok1 || (R.v === "none" && S.okReady) ? BZ : " disabled") + ">" + (on && thK.busy ? "보내는 중…" : "추천대로 마무리") + "</button>" + (on && thK.alt ? "" : '<button type="button" class="tho-act" data-tho="keepopen" data-id="' + e.id + '"' + BZ + ">다르게 고르기</button>") + "</div></div>";
      if (!on || !thK.alt) return h + (on && thK.msg ? '<p class="small' + (thK.err ? " tho-warn" : "") + '" role="status">' + esc(thK.msg) + "</p>" : "") + "</li>";
    }
    if (!on) return h + '<div class="tho-kc"><span class="small muted">' + (sks.length ? "후보 " + esc(sks.map(function (s) { return ORGDEPT.SKN[s] || s; }).join(" · ")) : "맞는 스킬을 맥이 찾아요") + '</span><button type="button" class="tho-act" data-tho="keepopen" data-id="' + e.id + '" aria-label="' + esc(noT(x.title)) + ' — 최적화할 스킬 고르기"' + BZ + ">고르기</button></div></li>";
    h += '<div class="tho-acts" role="group" aria-label="' + esc(noT(x.title)) + ' — 최적화할 스킬">' + sks.map(function (s) { return b("skill", s, "🧰 " + thSkName(s)); }).join("") + (scope ? "" : b("skill", "", "🔎 맞는 스킬 찾아서")) + b("task", "", "📌 이 태스크에만") + b("none", "", "남기지 않기") + "</div>";
    if (on && thK.v) {
      var can = rqCanCmd() && S.okReady;
      h += '<div class="tho-kask" role="group" aria-label="보내기 전 확인"><p>' + (thK.v === "skill" ? "맥이 이 일의 기록에서 다음에도 되풀이될 순서만 골라 " + (thK.sk ? "스킬 「" + esc(thSkName(thK.sk)) + "」에" : "맞는 스킬에") + " 넣어요. 꼭 지킬 규칙이나 예약은 바꾸지 않고 물어봐요." : "맥이 이 태스크 노트의 기록에만 배운 것을 한두 줄 남겨요. 스킬은 그대로예요.") + "</p>" +
        '<label class="small" for="tho-kn">꼭 남길 말 (비워도 돼요)</label><textarea id="tho-kn" rows="2" maxlength="500" data-ime="1">' + esc(thK.t) + "</textarea>" +
        (can ? "" : '<p class="small tho-warn">' + (rqCanCmd() ? "앞서 답한 기록을 읽는 중이에요. 잠시 뒤 다시 눌러 주세요." : "지금은 맥에 보낼 수 없어요. 연결을 확인해 주세요.") + "</p>") +
        '<div class="tho-acts"><button type="button" class="btn" data-tho="keepyes" data-id="' + e.id + '"' + (can ? BZ : " disabled") + ">" + (thK.busy ? "보내는 중…" : "네, 보내기") + '</button><button type="button" class="btn quiet" data-tho="keepno"' + BZ + ">취소</button></div></div>";
    }
    return h + (on && thK.msg ? '<p class="small' + (thK.err ? " tho-warn" : "") + '" role="status">' + esc(thK.msg) + "</p>" : "") + "</li>";
  }
  function thKeepDone(e) {
    var c = e.cmd, st = c ? c.status || "상태 확인 중" : e.lost ? "맥에 간 기록 없음" : e.mark && e.mark.v !== "none" ? "보내는 중" : "", bad = e.bad;
    var h = '<li class="tho-kp" data-kid="' + e.id + '"><p class="tho-kt"><b>' + esc(noT(e.x.title)) + '</b><span class="muted">' + esc(thKeepWhat(e)) + (st ? " · " + esc(st) : "") + "</span></p>";
    if (c && c.result) h += '<p class="tho-kres">' + esc(noT(c.result)) + "</p>";
    if (c && c.error && bad) h += '<p class="small tho-warn">' + esc(c.error) + "</p>";
    if (c && bad) h += '<p class="small tho-warn">' + (st === "확인 필요" ? "맥에 닿았는지 확실하지 않아요. 기록 탭 「명령」에서 결과를 먼저 확인해 주세요." : "아직 반영되지 않았어요.") + "</p>" + ((S.cmds || []).some(function (y) { return y.id === c.id; }) ? '<div class="tho-acts"><button type="button" class="tho-act" data-tho="keepretry" data-id="' + esc(c.id) + '"' + (S.retrying[c.id] || !rqCanCmd() ? " disabled" : "") + ">" + (S.retrying[c.id] ? "다시 보내는 중…" : "맥에 다시 보내기") + "</button></div>" : "");
    if (e.lost) h += '<p class="small tho-warn">보내는 도중 끊긴 것 같아요. 아직 반영되지 않았어요.</p>';
    if (thK.retry && c && c.id === thK.retry && S.cmdErr && S.cmdMsg && !S.retrying[c.id]) h += '<p class="small tho-warn" role="status">' + esc(S.cmdMsg) + "</p>";
    if (e.mark && (e.mark.v === "none" || e.lost)) h += '<div class="tho-acts"><button type="button" class="tho-act" data-tho="keepundo" data-id="' + e.id + '" data-at="' + esc(e.mark.at) + '"' + (thK.busy ? ' aria-disabled="true"' : "") + ">" + (e.lost ? "다시 고르기" : "되돌리기") + "</button></div>";
    return h + "</li>";
  }
  function thKeepHtml() {
    var L = thKeepList(); if (!L.length) return "";
    var ask = L.filter(function (e) { return !e.ans; }), bad = L.filter(function (e) { return e.ans && e.bad; }), ans = L.filter(function (e) { return e.ans && !e.bad; });
    var h = '<section class="tho-keep" aria-label="끝난 일 — 스킬 최적화">' + (bad.length ? '<ul class="tho-kbad">' + bad.map(thKeepDone).join("") + "</ul>" : "") +
      '<details class="tho-more" data-oid="kp:all"' + (thK.id ? " open" : "") + '><summary><span class="tho-pn">✅ 끝난 일 ' + (ask.length ? '<b class="num">' + ask.length + "</b>건 — 어떤 스킬을 최적화할까요?" : "— 다 답했어요") + "</span></summary>";
    if (thK.msg && !ask.some(function (e) { return e.id === thK.id; })) h += '<p class="small' + (thK.err ? " tho-warn" : "") + '" role="status">' + esc(thK.msg) + "</p>";
    if (ask.length) h += "<ul>" + ask.slice(0, 2).map(thKeepAsk).join("") + "</ul>";
    if (ask.length > 2) h += '<details class="tho-more" data-oid="kp:ask"' + (ask.slice(2).some(function (e) { return e.id === thK.id; }) ? " open" : "") + "><summary>끝난 일 " + (ask.length - 2) + "건 더</summary><ul>" + ask.slice(2).map(thKeepAsk).join("") + "</ul></details>";
    if (ans.length) h += '<details class="tho-more" data-oid="kp:ans"><summary>답한 일 ' + ans.length + "건 · 결과 보기</summary><ul>" + ans.map(thKeepDone).join("") + "</ul></details>";
    return h + "</details></section>";
  }
  /* 끝난 일 칸만 다시 — 펼침 · 누르던 단추 · 적던 글 자리를 지킨다. 한글 조합 중이면 그리지 않는다(끝나면 다음 감시 때) */
  function thKeepDraw() {
    var B = document.getElementById("tho-keepb"); if (!B || thOrgS.comp) return;
    var op = {}, a = document.activeElement, f = a && B.contains(a) ? (a.id === "tho-kn" ? "#tho-kn" : a.hasAttribute("data-tho") ? '[data-tho="' + a.getAttribute("data-tho") + '"][data-id="' + a.getAttribute("data-id") + '"]' + (a.hasAttribute("data-v") ? '[data-v="' + a.getAttribute("data-v") + '"][data-sk="' + a.getAttribute("data-sk") + '"]' : "") : a.tagName === "SUMMARY" ? '[data-oid="' + a.parentNode.getAttribute("data-oid") + '"] > summary' : "") : "", s0 = a && a.selectionStart, s1 = a && a.selectionEnd;
    B.querySelectorAll("details[data-oid]").forEach(function (d) { op[d.getAttribute("data-oid")] = d.open; });
    B.innerHTML = thKeepHtml(); thOrgDef(B);
    B.querySelectorAll("details[data-oid]").forEach(function (d) { var k = d.getAttribute("data-oid"); if (k in op) d.open = op[k] || (k === "kp:all" && thK.busy) || (thK.show && (k === "kp:all" || (k === "kp:ask" && !!d.querySelector('[data-kid="' + thK.id + '"]')))); });   /* 다시 고르기 — 옮겨 간 자리를 펼쳐 보인다 */
    thK.show = false;
    if (!f) return;
    var n = [f, '[data-kid="' + thK.id + '"] button', "summary, button"].reduce(function (g, q) { return g || [].slice.call(B.querySelectorAll(q)).filter(function (z) { return z.getClientRects().length; })[0]; }, null); if (!n) return;
    try { n.focus({ preventScroll: true }); if (f === "#tho-kn") n.setSelectionRange(s0, s1); } catch (e) {}
  }
  /* 표시 쓰기 — 서버의 지금 값에 그 일 한 칸만. 그사이 다른 기기가 바꿨으면 다시 읽어 한 번 더 */
  function thKeepMark(id, val, own, again) {   /* own = 화면에서 본 표시의 시각 — 그 표시일 때만 바꾸거나 지운다 */
    var BC = window.BRAINY; if (!BC || !BC.read) return Promise.reject(new Error("저장소에 연결되지 않았어요"));
    return BC.read("marks/orgKeep").then(function (r) {
      var d = JSON.parse(JSON.stringify(r.data || {})), it = d.items || {};
      if (it[id] && it[id].at !== own) { var e = new Error("이미 답한 기록이 있어요. 위에서 결과를 확인해 주세요."); e.code = "answered"; throw e; }
      if (val) it[id] = val; else delete it[id];
      d.items = it; d.updatedAt = new Date().toISOString();
      return BC.put("marks/orgKeep", d, r.at);
    }).catch(function (e) { if (e && e.code === "conflict" && !again) return thKeepMark(id, val, own, true); throw e; });
  }
  function thKeepAct(a, b) {
    var id = b.getAttribute("data-id") || "", e = thKeepList().filter(function (y) { return y.id === id; })[0];
    if (a === "keepretry") { if (S.retrying[id]) return; thK.retry = id; thK.msg = ""; thK.err = false; S.cmdMsg = ""; S.cmdErr = false; retryCmd(id); thKeepDraw(); return; }
    if (thK.busy) return;
    if (a === "keepno") { var pid = thK.id; thK.v = ""; thK.msg = ""; thKeepDraw(); var li = document.querySelector('#tho-keepb [data-kid="' + pid + '"] button'); if (li) li.focus({ preventScroll: true }); return; }
    if (!e) return;
    var fin = function (msg, err) { thK.busy = false; thK.msg = msg; thK.err = !!err; if (!err) { thK.v = ""; thK.t = ""; } thKeepDraw(); };
    if (a === "keepopen") { thK.id = id; thK.alt = true; thK.v = ""; thK.t = ""; thK.msg = ""; thK.err = false; thKeepDraw(); return; }
    var none = function () {
      thK.busy = true; thKeepDraw();
      thKeepMark(id, { v: "none", at: new Date().toISOString() }).then(function () { fin("남기지 않기로 했어요. 「답한 일」에서 되돌릴 수 있어요."); }, function (x) { fin((x && x.code === "answered" ? x.message : "저장하지 못했어요. 다시 눌러 주세요."), true); });
    };
    if (a === "keepsel") {   /* 업무 중 고른 부서 · 스킬 — 단추 위에 그대로 보인다. 이 누름이 확인이다 */
      var SL = thKeepSel(e.x); if (!SL || e.ans || !S.okReady || !rqCanCmd()) return;
      thK.id = id; thK.v = ""; thK.alt = false; thK.msg = ""; thK.err = false;
      thKeepSend(e, SL.v, SL.v === "skill" ? SL.skill : "", "", "", fin, SL.team); return;
    }
        if (a === "keeprec") {   /* 넣을 내용이 단추 위에 그대로 보인다 — 이 누름이 확인이다 */
      var R = ORGDEPT.rec(e.x); if (!R || e.ans || !S.okReady) return;
      thK.id = id; thK.v = ""; thK.alt = false; thK.msg = ""; thK.err = false;
      if (R.v === "none") { none(); return; }
      if (!rqCanCmd()) return;
      thKeepSend(e, R.v, R.sk || "", "", R.add, fin); return;
    }
    if (a === "keep") {
      var v = b.getAttribute("data-v"), sk = b.getAttribute("data-sk") || "";
      if (thK.id !== id) thK.t = "";
      thK.id = id; thK.v = v === "none" ? "" : v; thK.sk = sk; thK.msg = ""; thK.err = false;
      if (v !== "none") { thKeepDraw(); return; }
      none();
      return;
    }
    if (a === "keepundo") { thK.id = id; thK.v = ""; thK.busy = true; thKeepMark(id, null, b.getAttribute("data-at")).then(function () { thK.id = id; thK.alt = false; thK.show = true; fin("다시 골라 주세요."); }, function () { fin("되돌리지 못했어요. 다시 눌러 주세요.", true); }); return; }
    if (a !== "keepyes" || thK.id !== id || !thK.v) return;
    if (e.ans) { fin("이미 답한 일이에요. 「답한 일」에서 결과를 볼 수 있어요.", true); return; }
    if (!rqCanCmd() || !S.okReady) { fin("지금은 맥에 보낼 수 없어요.", true); return; }
    thKeepSend(e, thK.v, thK.sk, thK.t, "", fin);
  }
  function thKeepSend(e, v, sk, note, add, fin, team) {
    /* 표시를 먼저 남긴다 — 다른 기기에서 같은 일을 동시에 보내지 않게. 보냈는지는 화면 사본이 아니라 서버의 그 명령 문서로 판정한다:
       있음 → 보냄 · 없음 → 표시를 지우고 못 보냄 · 읽지 못함 / 확인 필요 → 모름(두 번 보내지 않게 표시를 둔다) */
    var scope = thKeepScope(e.x);
    if (v === "skill" && scope) {
      if (!scope.team || !scope.skills.includes(sk)) return fin("이 조직에서 확인한 스킬을 다시 골라 주세요.", true);
      team = scope.team.label;
    }
    var text = ORGDEPT.compose(e.x, v, sk, note, add, team), id = e.id, mk = { v: v, sk: sk, at: new Date().toISOString() };
    thK.busy = true; thK.msg = ""; thKeepDraw();
    thKeepMark(id, mk).then(function () {
      var why = "", p = sendCommand(text, false, true), cid = S.lastCmdId;
      return p.then(null, function (x) { why = (x && x.message) || "맥에 닿지 않았어요"; }).then(function () { return window.BRAINY.read("cmd/" + cid); }).then(function (r) { return !r.data || r.data.status === "못 보냄" ? "no" : r.data.status === "확인 필요" ? "unsure" : "yes"; }, function () { return "unsure"; }).then(function (got) {
        if (got !== "no") return thKeepMark(id, Object.assign({ cmd: cid }, mk), mk.at).catch(function () {}).then(function () { return got; });   /* 번호를 못 남겨도 명령 글의 열쇠로 찾는다 */
        S.db.collection("cmd").doc(cid).delete().catch(function () {});   /* 서버에 없는(또는 못 보낸) 명령이 화면에 「보내는 중」으로 남지 않게 */
        return thKeepMark(id, null, mk.at).then(function () { throw new Error("못 보냈어요 — " + (why || "저장되지 않았어요") + " 고른 것은 그대로예요."); }, function () { throw new Error("못 보냈어요. 잠시 뒤 「다시 고르기」가 뜨면 다시 골라 주세요."); });
      });
    }).then(function (got) { if (got === "yes") fin("맥에 보냈어요. 결과는 「답한 일」에 떠요."); else { fin("맥에 닿았는지 확실하지 않아요. 두 번 보내지 말고 결과를 먼저 확인해 주세요."); thK.err = true; thKeepDraw(); } }, function (x) { fin((x && x.message) || "못 보냈어요. 다시 눌러 주세요.", true); });
  }
  /* ---------- 부서별 ---------- */
  function thDeptRow(x, C) {
    var r = x.r, me = C.r && C.r.wk === r.wk;
    return '<li><button type="button" class="tho-row' + (me ? " on" : "") + '" data-tho="go" data-wk="' + esc(r.wk) + '"' + (me ? ' aria-current="true"' : "") + '><span class="tho-t">' + (me ? "👉 " : "") + esc(noT(r.title)) + "</span>" + thPill(r) +
      '<span class="tho-to">' + esc([x.u ? x.u.name : r.proj || "프로젝트 없음", r.next ? "다음: " + noT(r.next) : ""].filter(Boolean).join(" · ")) + "</span></button></li>";
  }
  function thDeptUnits(D, C) {
    var PL = thOrgPlaces(C.B), sp = {};
    Object.keys(PL).forEach(function (k) { if (PL[k].content) PL[k].spaces.forEach(function (s) { if (!sp[s.key]) sp[s.key] = { pl: PL[k], s: s }; }); });
    return "<ul>" + D.units.map(function (U) {
      var u = U.u, t = u.space && sp[u.space], ps = (u.state || []).filter(function (p) { return p.name !== u.name || p.st !== "진행"; }).map(function (p) { return p.name + (p.st !== "진행" ? "(" + p.st + ")" : ""); });
      return '<li class="tho-un"><p class="tho-kt"><b>' + esc(u.parent ? ((TOPEN.team(thOrgD(), D.d.id + '/' + u.id) || {}).label || u.name) : u.name) + '</b><span class="muted">' + esc(["할 일 " + U.open, U.hold ? "보류 " + U.hold : "", u.auto ? "새 프로젝트 — 소속 확인" : ""].filter(Boolean).join(" · ")) + "</span></p>" +
        (ps.length ? '<p class="small muted">' + esc(ps.join(" · ")) + "</p>" : "") + (t ? '<p class="tho-ubd">' + thOrgBadges(t.s, t.pl, false) + "</p>" : "") +
        '<p class="tho-acts">' + thTeamLink(D.d.id + "/" + u.id, "💬 팀 대화 · 방식 개선") + (t ? '<button type="button" class="tho-act" data-tho="jump" data-oid="' + thOrgOid("sp:" + t.pl.name, t.s.key) + '">검수 단계 보기</button>' : "") + (/^https:\/\//.test(u.app || "") ? '<a class="tho-act" href="' + esc(u.app) + '" data-tho="nav">앱 열기 ↗</a>' : "") + "</p></li>";
    }).join("") + "</ul>";
  }
  function thDeptHtml(C) {
    var o = thOrgD(); if (!o) return '<p class="tho-empty" role="status">' + (S.main ? "맥에서 부서 자료가 아직 안 왔어요. 아래에서 프로젝트별로 볼 수 있어요." : "부서를 불러오는 중이에요…") + "</p>";
    var R = ORGDEPT.place(thAllRows(C.B), o);
    var card = function (id, name, open, mine, hold, units) {
      var cur = C.r && open.some(function (x) { return x.r.wk === C.r.wk; }), rest = open.slice(3);
      return '<section class="tho-dp' + (cur ? " tho-cur" : "") + '" aria-label="' + esc(name) + '" data-dept="' + esc(id) + '"><h4 class="tho-dh"><span class="tho-pn">' + esc(name) + '</span><span class="muted">할 일 <b class="num">' + open.length + "</b></span>" + (mine ? '<span class="tho-bd tho-bd-me">✋ 내 차례 ' + mine + "</span>" : "") + "</h4>" +
        (units ? '<p class="tho-acts tho-dteam">' + thTeamLink(id, "💬 부서 대화 · 방식 개선") + (open.length ? "" : '<span class="small muted">할 일이 없어도 이 부서의 일하는 방식부터 다듬을 수 있어요</span>') + "</p>" : "") +
        (open.length ? "<ul>" + open.slice(0, 3).map(function (x) { return thDeptRow(x, C); }).join("") + "</ul>" : '<p class="tho-empty">지금 할 일이 없어요.</p>') +
        (rest.length ? '<details class="tho-more" data-oid="dr:' + esc(id) + '"' + (C.r && rest.some(function (x) { return x.r.wk === C.r.wk; }) ? " open" : "") + "><summary>할 일 " + rest.length + "건 더</summary><ul>" + rest.map(function (x) { return thDeptRow(x, C); }).join("") + "</ul></details>" : "") +
        (units && units.units.length ? '<details class="tho-more" data-oid="du:' + esc(id) + '"><summary>소속 ' + units.units.length + "곳" + (hold ? " · 보류 " + hold : "") + "</summary>" + thDeptUnits(units, C) + "</details>" : hold ? '<p class="small muted">보류 ' + hold + "</p>" : "") + "</section>";
    };
    return '<nav class="tho-dn" aria-label="부서 바로 가기">' + R.depts.map(function (D) { return '<button type="button" class="tho-chip" data-tho="dept" data-id="' + esc(D.d.id) + '" aria-label="' + esc(D.d.name + ", 할 일 " + D.open.length + "건" + (D.mine ? ", 내 차례 " + D.mine + "건" : "")) + '"><span>' + esc((D.d.icon ? D.d.icon + " " : "") + D.d.name.replace(/\s*부서$/, "")) + '</span><b class="num">' + D.open.length + "</b>" + (D.mine ? '<span class="tho-bd tho-bd-me">✋' + D.mine + "</span>" : "") + "</button>"; }).join("") + '</nav><div class="tho-dps">' + R.depts.map(function (D) { return card(D.d.id, (D.d.icon ? D.d.icon + " " : "") + D.d.name, D.open, D.mine, D.hold, D); }).join("") +
      (R.none.length ? card("none", "❔ 부서 미정", R.none, R.none.filter(function (x) { return x.r.state.main === "mine" || x.r.state.main === "direct"; }).length, 0, null) : "") + "</div>";
  }

  /* 업무파악 첫 화면. 승인과 수정은 기존 결재 한 장에서만 한다. */
  function deptApprovals() {
    var cards = new Map(), now = Date.now(), cmds = opsCmdsAll();
    opsBoard(S.ops.items).by.decide.forEach(function (x) {
      if (!x.id || x.missionArchived || OPSA.mode(x, x.flow && x.flow.kind) !== "ask") return;
      var pending = OPS.openCmd(cmds, S.ops, x.id, now, S.opsOut, false);
      if (pending && /^(accept|revise)$/.test(pending.cmd.action)) return;
      if (OPS.usedRev(cmds, S.ops, x, now, "accept") || OPS.usedRev(cmds, S.ops, x, now, "revise")) return;
      cards.set(x.id, x);
    });
    return cards;
  }
  function deptWorkItem(x) {
    var r = x.row, title = r.src === "task" ? wtDisp(r) : noT(r.title);
    var place = [x.unit && x.unit.name, r.proj].filter(function (s, i, a) { return s && a.indexOf(s) === i; });
    var status = x.cards.length ? (x.doing ? "진행 중 · 결재 대기" : "결재 대기") :
      x.doing ? "진행 중" : r.state.mine ? "내 확인" : r.state.direct ? "직접 할 일" : "다음 할 일";
    var url = r.src === "ops" ? opsHref(r.opsId) : thIdHref(r.wk);
    var head = '<a class="dbo-job" href="' + esc(url) + '"><span><b>' + esc(title) + "</b>" +
      (place.length ? '<span class="small muted">' + esc(place.join(" · ")) + "</span>" : "") +
      '</span><span class="small dbo-state">' + status + ' →</span></a>';
    var app = specialistFor(r, r.src === "task" ? taskByKey(r.key) : null, x.unit);
    return "<li>" + head + app + x.cards.map(function (c) {
      return '<a class="dbo-card" href="' + esc(opsHref(c.id)) + '"><span>' + esc(c.ask.q) + '</span><b>결재 보기 →</b></a>';
    }).join("") + "</li>";
  }
  function deptOverviewHtml(f) {
    var org = thOrgD(), start = '<section id="dept-overview" class="card dbo' + (f ? "" : " dbo-summary") + '" aria-labelledby="dbo-h"><h2 id="dbo-h">부서별 업무</h2>';
    if (!org) return start + '<p class="small muted" role="status">부서 정보를 아직 받지 못했어요. 아래에서 프로젝트별로 확인할 수 있어요.</p></section>';
    var unavailable = S.opsErr || (S.opsRead && !(S.ops && S.ops.ok)) || opsConn().off;
    var ready = !unavailable && S.opsRead && S.opsCmdRead;
    var cards = ready ? deptApprovals() : new Map();
    var board = ORGDEPT.overview(thAllRows(thBuild()), org, cards), n = board.total;
    var filters = [["open", "열린 일"], ["doing", "진행 중"], ["ask", "내 결재"]];
    var h = start + '<nav class="dbo-tabs" aria-label="부서별 업무 거르기">' + filters.map(function (a) {
      var href = f === a[0] ? "#work" : "#work/dept/" + a[0];
      return '<a href="' + href + '" data-act="secsub" data-h="' + href + '"' + (f === a[0] ? ' aria-current="page"' : "") + '>' +
        a[1] + ' <b class="num">' + (a[0] === "ask" && !ready ? "—" : n[a[0]]) + '</b></a>';
    }).join("") + "</nav>";
    if (!ready) h += '<p class="small muted" role="status">' + (unavailable ? "업무판을 확인할 수 없어 결재 수를 표시하지 않았어요." : "업무판과 결재 기록을 확인하고 있어요.") + ' <a href="#today/ops">업무판 보기 →</a></p>';
    var rows = board.groups.map(function (g) {
      var items = g.items.filter(function (x) { return !f || f === "open" || (f === "doing" ? x.doing : x.cards.length); });
      if (!items.length) return "";
      var d = g.dept, name = '<span class="dbo-name">' + esc((d.icon ? d.icon + " " : "") + d.name) + '</span>';
      var metrics = '<span class="dbo-counts"><span>열린 일 ' + g.items.length + '</span><span>진행 ' + g.doing +
        '</span><span' + (g.ask ? ' class="dbo-due"' : "") + '>내 결재 ' + (ready ? g.ask : "—") + '</span></span>';
      return foldHtml("dbo:" + (f || "open") + ":" + d.id, name + metrics, '<ul class="dbo-list">' + items.map(deptWorkItem).join("") + "</ul>",
        { flat: true, cls: "dbo-group", open: f === "ask" || f === "doing" });
    }).join("");
    if (!rows && (f !== "ask" || ready)) rows = '<p class="small muted" role="status">' + (!n.open ? "열린 업무가 없어요." :
      (f === "ask" ? "지금 결재할 업무 카드가 없어요." : "진행 중인 업무가 없어요.") + " 「열린 일」에서 전체를 볼 수 있어요.") + "</p>";
    var note = "";
    if (f === "ask") note = "열린 업무의 승인 카드만 세요. 대본 컨펌과 일반 질문은 제외해요.";
    var other = cards.size - n.ask;
    if (other) note += " 목록 밖 결재 " + other + "건이 있어요.";
    if (ready && S.ops.dropped) note += " 읽지 못한 업무 " + S.ops.dropped + "건이 있어요.";
    if (note) rows += '<p class="small muted dbo-help">' + note + ' <a href="#today/ops">업무판 보기 →</a></p>';
    return h + rows + "</section>";
  }
