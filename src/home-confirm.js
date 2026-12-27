  /* ---------- ✅ 확인 (#today/confirm) — 2026-12-20 동욱: 확인(결산·예약·후크)을 오늘 탭 상단에 구분·통합
     · 「📁 프로젝트·제안」 탭 칸 줄(#sec-bar)의 「✅ 확인」에서 🗳 결산 · ⏰ 예약 작업 · 🪝 후크 전부를 한 곳에서 본다.
     · 줄을 누르면 자세히: 무엇을 하나 · 왜 하나 · 언제 도나 · 최근 결과 · 근거 · 오류가 나면 — 글은 맥이 올린 sync/alerts-info(정본 볼트 alerts_info.json).
     · 할 수 있는 것은 두 칸으로 나눈다(초안과 실행을 섞지 않는다):
         ⚡ 바로 하기 — 누르면 맥에서 바로: 🔄 상태 다시 받기(읽기만) · ▶ 지금 한 번 돌리기(맥이 run 으로 허락한 줄만 · 한 번 더 묻기) · ✓ 결과 확인(marks/alerts)
         📝 초안 — T3에 초안만(보내기를 눌러야 시작): 🧵 고치기 맡기기(al:<id>) · 💬 묻기(aq:<id> — 답만, home-t3.js ask)
     · 요청은 al.req/<새 id> 새 문서만(덮어쓰기 없음) — 결과(끝 · 시작함 · 막힘 + 한 줄)는 맥 alerts_app.py 가 그 문서에 적고 이 화면이 그대로 보인다.
     · 주소: #today/confirm · #today/confirm/<줄 id>(그 줄 자세히 + 그 자리로) · #today/confirm/settle · #today/confirm/all(전체 묻기). 옛 #today/alerts · #confirm(및 하위) → #today/confirm.
     · 오늘 본 화면에는 확인할 것이 있을 때만 한 줄(confirmLine) · 상단 「✅ 확인」 칩과 하단 「오늘」 탭에 배지. 계산은 home-alerts.js ALERTS. */
  S.cfOpen = ""; S.cfQ = {}; S.cfRunAsk = ""; S.cfBusy = {}; S.cfMsg = {}; S.alReqs = []; S.alReqRead = false; S.alInfo = null; S.cfJumped = "";
  function alWhen(iso) { return iso ? iso.slice(5, 10).replace("-", "/") + " " + iso.slice(11, 16) : "기록 없음"; }
  function cfSeen() { var s = S.alMarks && S.alMarks.seen; return s && typeof s === "object" ? s : {}; }
  function cfCanWrite() { return !!S.db && !S.readOnly && S.alReqRead; }
  function cfIco(ok) { return ok === "실패" ? "⛔" : ok === "기다림" ? "✋" : ok === "성공" ? "✓" : ok === "도는 중" ? "⏳" : "?"; }
  function cfPill(ok) { return '<span class="pill' + (ok === "실패" || ok === "기다림" ? " warn" : ok === "성공" ? " good" : ok === "도는 중" ? " accent" : "") + '">' + esc(ok) + "</span>"; }
  function cfIsActive() { return S.tab === "today" && (tdCur() === "confirm" || tdCur() === "auto"); }
  /* 줄 펼침 주소 — 지금 보는 칸(✅ 확인 · ⏰ 훅·예약)을 그대로 두고 그 뒤에 줄 id */
  function cfHref(id) { return "#today/" + (S.tab === "today" && tdCur() === "auto" ? "auto" : "confirm") + (id ? "/" + encodeURIComponent(id) : ""); }
  function cfMacStale() { return !!(S.alDoc && S.alDoc.updatedAt && ALERTS.staleMac(S.alDoc.updatedAt, Date.now())); }

  /* ---------- 오늘 탭 한 줄 · 탭 배지 ---------- */
  function cfGlance() { var nl = ledgerOpen().length, nr = repFresh().length; return ALERTS.glance(S.alDoc, S.alMarks, nl, nr); }
  function confirmLine() {
    var gl = cfGlance(), stale = cfMacStale();
    if (gl.zero && !stale) return "";
    var parts = [gl.ledger ? "결산 대기 " + gl.ledger : "", gl.reports ? "새 점검 " + gl.reports : "", gl.sched ? "예약 " + gl.sched : "", gl.hookErr ? "후크 오류 " + gl.hookErr : "", stale ? "맥 소식 끊김" : ""].filter(Boolean);
    return '<a class="card cf-line" href="#today/confirm"><span><b>✅ 확인할 것</b> ' + esc(parts.join(" · ")) + '</span><span class="cf-go">확인 보기 →</span></a>';
  }
  function cfTabBadge() {
    var n = cfGlance().badge, txt = n > 99 ? "99+" : String(n);
    var el = document.getElementById("tab-confirm-n");
    if (el) { el.textContent = txt; el.hidden = !n; }
    var tb = document.getElementById("tab-confirm");
    if (tb) tb.setAttribute("aria-label", "확인" + (n ? " — 확인할 것 " + n + "개" : ""));
    /* 아래 탭 「프로젝트·제안」 배지(#tab-work-n)는 secTabs(home-today.js)가 같은 cfGlance 로 매번 맞춘다 (2026-12-27) */
  }

  /* ---------- 요청 줄 · 보내기 ---------- */
  function cfReqLines(list, n) {
    var now = Date.now(), L = list.filter(function (r) { var a = ALERTS.ageMin(r.at, now); return a == null || a < 24 * 60; }).slice(0, n);
    if (!L.length) return "";
    return '<ul class="cf-reqs" aria-label="보낸 요청 결과">' + L.map(function (r) { var l = ALERTS.reqLine(r, now); return '<li class="cf-req cf-' + l.tone + '"><span class="small muted">' + esc(kstText(r.at) || "") + "</span> " + esc(l.t) + "</li>"; }).join("") + "</ul>";
  }
  function cfSend(action, id) {
    if (!cfCanWrite()) return;
    var x = action === "run" ? ALERTS.norm(S.alDoc).filter(function (z) { return z.id === id; })[0] : null;
    if (action === "refresh" && !ALERTS.canRefresh(S.alReqs, Date.now()).ok) return;
    if (action === "run" && !ALERTS.canRun(x, S.alReqs, Date.now()).ok) return;   /* 화면이 먼저 막고 맥이 다시 본다 */
    var doc = ALERTS.newReq(action, id, Date.now()); if (!doc) return;
    var key = action + ":" + (id || ""), ref = S.db.collection("al.req").doc("r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
    S.cfBusy[key] = true; S.cfMsg[key] = null; S.cfRunAsk = ""; render();
    ref.set(doc).then(function () { S.cfBusy[key] = false; render(); }, function (e) {
      S.cfBusy[key] = false; S.cfMsg[key] = { t: "못 보냈어요 (" + ((e && e.code) || "연결 확인") + ") — 잠시 뒤 다시 눌러 주세요", err: true };
      ref.delete().catch(function () {});   /* 이 화면에 남은 「대기」 사본을 치워 단추가 막히지 않게 */
      render();
    });
  }
  function cfMsgHtml(key) { var m = S.cfMsg[key]; return m ? '<p class="small' + (m.err ? " err" : "") + '" role="status">' + esc(m.t) + "</p>" : ""; }
  /* 상태 다시 받기는 1분에 한 번 — 막혀 있으면 이유를 보이고, 다시 누를 수 있는 때(until)에 화면을 한 번 다시 그려 단추를 켠다(타이머 하나만) */
  function cfWake(t) {
    if (!t || S.cfWakeAt === t) return;
    clearTimeout(S.cfWakeT); S.cfWakeAt = t;
    S.cfWakeT = setTimeout(function () { S.cfWakeAt = 0; if (cfIsActive()) softRender(); }, Math.max(t - Date.now() + 300, 300));
  }
  function cfRefreshBtn(where) {
    var cr = ALERTS.canRefresh(S.alReqs, Date.now()), busy = S.cfBusy["refresh:"];
    if (!cr.ok) cfWake(cr.until);
    return '<button type="button" class="btn cf-btn" data-act="cfrefresh" data-w="' + where + '"' + (cfCanWrite() && cr.ok && !busy ? "" : " disabled") + (cr.ok ? "" : ' title="' + esc(cr.why) + '"') + ">" + (busy ? "보내는 중…" : "🔄 지금 상태 다시 받기") + "</button>" +
      (!cr.ok && !busy && where === "top" ? '<span class="small muted cf-why">' + esc(cr.why) + "</span>" : "");
  }

  /* ---------- 자세히 ---------- */
  function cfDl(rows) { return '<dl class="cf-dl">' + rows.filter(function (r) { return r; }).map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl>"; }
  var CF_CHIPS = { bad: ["왜 실패했어?", "지금 다시 돌려도 괜찮아?", "언제부터 이랬어?"], ok: ["이거 무슨 일을 해?", "지금 제대로 돌고 있어?", "이거 끄면 어떻게 돼?"],
    settle: ["결산이 제대로 돌았어?", "결산 대기 중 뭐부터 정할까?", "어제 결산에서 빠진 거 있어?"], all: ["지금 문제 있는 거 있어?", "오늘 확인할 것만 짧게 정리해 줘", "자주 실패하는 예약이 뭐야?"] };
  function cfAskBox(id, chips) {
    var k = "aq:" + id, q = S.cfQ[id] || "", open = S.t3Open === k, it = open ? t3ItemByKey(k) : null, fid = "cfq-" + id.replace(/[^A-Za-z0-9_-]/g, "_");
    return '<div class="cf-askbox"><label for="' + esc(fid) + '"><b>💬 직접 묻기</b> <span class="small muted">결과 · 근거 · 설명은 저절로 붙어요 · 답만 하고 고치지 않아요</span></label>' +
      '<div class="chips">' + chips.map(function (c) { return '<button type="button" class="chip" data-act="cfqfill" data-id="' + esc(id) + '" data-v="' + esc(c) + '">' + esc(c) + "</button>"; }).join("") + "</div>" +
      '<textarea id="' + esc(fid) + '" class="grow" rows="2" data-cfq="' + esc(id) + '" placeholder="궁금한 것을 써 주세요 — 예: ' + esc(chips[0]) + '"' + (S.db ? "" : " disabled") + ">" + esc(q) + "</textarea>" +
      '<div class="row end">' + t3Sent(k) + '<button type="button" class="btn" data-act="t3open" data-k="' + esc(k) + '" data-cfask="' + esc(id) + '" aria-expanded="' + open + '"' + (q.trim() || open ? "" : " disabled") + ">" + (open ? "질문 초안 닫기" : "📝 질문 초안 보기") + "</button></div>" +
      (it ? '<div class="al-t3" data-cfpanel="' + esc(k) + '">' + t3Panel(it) + "</div>" : "") + "</div>";
  }
  function cfDraftBlk(inner) { return '<div class="cf-blk cf-draft"><h4>📝 초안 <span class="small muted">T3에 초안만 열려요 — T3에서 보내기를 눌러야 시작해요</span></h4>' + inner + "</div>"; }
  function cfNowBlk(inner) { return '<div class="cf-blk cf-now"><h4>⚡ 바로 하기 <span class="small muted">누르면 맥에서 바로 돌아요 (초안 아님)</span></h4>' + inner + "</div>"; }
  function cfDetail(x, fresh) {
    var inf = ALERTS.infoOf(x, S.alInfo), now = Date.now(), cr = ALERTS.canRun(x, S.alReqs, now), k3 = "al:" + x.id, t3o = S.t3Open === k3, can = cfCanWrite();
    var h = cfDl([
      ["무엇을 하나", inf.what || (S.alInfo ? "이 줄의 설명은 아직 없어요 — 맥 설명 파일에 더하면 여기 떠요." : "설명을 맥에서 아직 못 받았어요 — 맥이 켜지면 몇 분 안에 떠요.")],
      inf.reason ? ["왜 하나", inf.reason] : null,
      ["언제 도나", ALERTS.kindLabel(x.kind) + (x.when ? " · " + x.when : "")],
      ["최근 결과", x.ok + (x.note ? " — " + x.note : "") + " · " + ALERTS.lastLabel(x) + " " + alWhen(x.last) + (ALERTS.lastIsLog(x) && x.last ? " (실행 시각이 아니에요 — 맥은 실행 시각을 따로 남기지 않아 로그 파일이 바뀐 때를 보여요)" : "") + (fresh ? " · 아직 확인 안 함" : x.last ? " · 확인함" : "")],
      ["근거", (inf.src || "맥이 모은 목록") + " · 맥이 본 시각 " + alWhen((S.alDoc && S.alDoc.updatedAt) || "")],
      ["오류가 나면", inf.fix || "「🧵 T3로 고치기 맡기기」를 누르면 T3가 기록을 읽고 원인을 찾아요."]
    ]);
    var acts = cfRefreshBtn("row");
    if (x.run) {
      if (S.cfRunAsk === x.id) acts += '<div class="cf-runask" role="group" aria-label="지금 한 번 돌리기 확인"><p><b>「' + esc(x.title) + '」을(를) 맥에서 지금 한 번 돌릴까요?</b></p>' + (inf.does ? '<p class="small">하는 일: ' + esc(inf.does) + "</p>" : "") +
        '<p class="small muted">초안이 아니에요 — 누르면 맥이 바로 시작해요. 이미 도는 중이면 겹쳐 돌리지 않고, 15분 안에 맥이 못 받으면 돌리지 않아요.</p><div class="row end"><button type="button" class="btn cf-btn" data-act="cfrunno">취소</button><button type="button" class="btn primary cf-btn" data-act="cfrunyes" data-id="' + esc(x.id) + '"' + (can && cr.ok ? "" : " disabled") + ">▶ 돌리기</button></div></div>";
      else acts += '<button type="button" class="btn cf-btn" data-act="cfrunask" data-id="' + esc(x.id) + '"' + (can && cr.ok && !S.cfBusy["run:" + x.id] ? "" : " disabled") + ">" + (S.cfBusy["run:" + x.id] ? "보내는 중…" : "▶ 지금 한 번 돌리기") + "</button>" + (cr.ok ? "" : '<span class="small muted cf-why">' + esc(cr.why) + "</span>");
    }
    if (fresh) acts += '<button type="button" class="btn cf-btn" data-act="alsee" data-id="' + esc(x.id) + '"' + (S.alReady && !S.alBusy && S.db && !S.readOnly ? "" : " disabled") + ">✓ 이 결과 확인</button>";
    if (x.go) acts += '<a class="btn cf-btn" href="' + esc(x.go.href) + '"' + (x.go.where === "mac" ? ' target="_blank" rel="noopener noreferrer"' : "") + ">↗ " + esc(x.go.name) + (x.go.where === "mac" ? " (맥에서만)" : "") + "</a>";
    var nowIn = '<div class="cf-acts">' + acts + "</div>" + (x.run ? "" : '<p class="small muted">▶ 바로 돌리기 없음 — ' + esc(inf.why || "홈에서 바로 돌리지 않는 작업이에요.") + "</p>") +
      cfMsgHtml("run:" + x.id) + cfReqLines(ALERTS.reqsOf(S.alReqs, "run", x.id), 3);
    h += cfNowBlk(nowIn);
    h += cfDraftBlk('<div class="cf-acts"><button type="button" class="btn cf-btn" data-act="t3open" data-k="' + esc(k3) + '" aria-expanded="' + t3o + '">🧵 T3로 고치기 맡기기</button>' + t3Sent(k3) + "</div>" +
      (t3o ? '<div class="al-t3">' + t3Panel(t3ItemByKey(k3)) + "</div>" : "") + cfAskBox(x.id, ALERTS.needs(x) ? CF_CHIPS.bad : CF_CHIPS.ok));
    return '<div class="cf-detail" id="cf-d-' + esc(x.id) + '">' + h + "</div>";
  }
  function cfRow(x, seen) {
    var open = S.cfOpen === x.id, fresh = !!x.last && !ALERTS.isSeen(x, seen), sub = [ALERTS.kindLabel(x.kind), x.when, ALERTS.lastLabel(x) + " " + alWhen(x.last)].filter(Boolean).join(" · ");
    return '<li class="cf-row' + (ALERTS.needs(x) ? " cf-bad" : "") + (open ? " open" : "") + '" id="cf-i-' + esc(x.id) + '">' +
      '<button type="button" class="cf-head" data-act="cfopen" data-id="' + esc(x.id) + '" aria-expanded="' + open + '">' +
      '<span class="cf-ico" aria-hidden="true">' + cfIco(x.ok) + '</span><span class="cf-tt"><b>' + esc(x.title) + '</b><span class="small muted">' + esc(sub) + "</span>" + (x.note ? '<span class="small">' + esc(x.note) + "</span>" : "") + "</span>" +
      '<span class="cf-st">' + cfPill(x.ok) + (fresh ? '<span class="pill accent">새 결과</span>' : "") + '<span class="cf-fx">' + (open ? "접기 ▴" : "자세히 ▾") + "</span></span></button>" +
      (open ? cfDetail(x, fresh) : "") + "</li>";
  }
  /* 예약 · 후크 한 묶음 — 새 결과(확인할 것) 위 → 나머지. 「새 결과 모두 확인」 하나 */
  function cfGroup(id, title, sub, gp, emptyTx, g) {
    var seen = cfSeen(), all = gp.fresh.concat(gp.done, gp.quiet).sort(function (a, b) { var fa = gp.fresh.indexOf(a) >= 0, fb = gp.fresh.indexOf(b) >= 0; return fa !== fb ? (fa ? -1 : 1) : 0; });
    var h = '<section class="card cf-sec" id="' + id + '" aria-labelledby="' + id + '-h"><div class="progress-row"><h2 id="' + id + '-h">' + title + ' <span class="pill">' + all.length + "</span>" + (gp.fresh.length ? ' <span class="pill' + (gp.nBad ? " warn" : " accent") + '">새 결과 ' + gp.fresh.length + "</span>" : "") + "</h2></div>" + '<p class="small muted">' + sub + "</p>";
    if (!all.length) return h + '<p class="small muted">' + emptyTx + "</p></section>";
    h += '<ul class="cf-list">' + all.map(function (x) { return cfRow(x, seen); }).join("") + "</ul>";
    if (gp.fresh.some(function (x) { return x.last; })) h += '<button type="button" class="btn cf-btn cf-all" data-act="alall" data-g="' + g + '"' + (S.alReady && !S.alBusy && S.db && !S.readOnly ? "" : " disabled") + ">새 결과 모두 확인 (" + gp.fresh.length + ")</button>";
    return h + "</section>";
  }
  /* 🗳 결산 — 결산 대기 · 새 점검 · 마지막 결산 + 자세히(무엇 · 언제 · 근거 · 대처) · T3 같이 정리 · 묻기. 정하기는 기록 탭(#notes/led) 한 곳 */
  function cfSettle(nl, nr) {
    var lg = S.ledger, y = new Date(NOW); y.setDate(y.getDate() - 1);
    var de = S.dayend[ymd(y)], open = S.cfOpen === "settle", si = ALERTS.settleInfo(S.alInfo), k = "st:ledger", t3o = S.t3Open === k;
    var lgTx = !S.lgRead && !lg ? "읽는 중…" : lg && lg.updatedAt ? whenKo(lg.updatedAt) : "아직 없음", deTx = (S.deArch || {})[ymd(y)] ? "보관됨" : !S.deLive && !de ? "읽는 중…" : de && de.doneAt ? whenKo(de.doneAt) : de ? "정리하는 중" : "아직 안 함";
    var h = '<section class="card cf-sec" id="cf-settle" aria-labelledby="cf-settle-h"><h2 id="cf-settle-h">🗳 결산' + (nl ? ' <span class="pill warn">정할 것 ' + nl + "</span>" : "") + "</h2>";
    h += '<ul class="cf-list"><li class="cf-line"><span>' + (nl ? "결산 대기 <b>" + nl + "</b>개 — 내가 정할 것" : "결산 대기 0개") + "</span>" + (nl ? '<a class="btn cf-btn" href="#notes/led" aria-label="결산 대기 ' + nl + '개 정하러 기록 탭으로">정하러 가기</a>' : '<span class="small muted">정할 것 없음</span>') + "</li>";
    h += '<li class="cf-line"><span>' + (nr ? "새 점검 결과 <b>" + nr + "</b>개" : "새 점검 결과 0개") + "</span>" + (nr ? '<a class="btn cf-btn" href="#notes/sug" aria-label="새 점검 결과 ' + nr + '개 보러 기록 탭으로">보러 가기</a>' : '<span class="small muted">새 점검 없음</span>') + "</li></ul>";
    h += '<p class="small muted">마지막 결산 — 결산 원장 ' + esc(lgTx) + " · 어제 클라우드 결산 " + esc(deTx) + "</p>";
    if (lg && ALERTS.staleLedger(lg.updatedAt, Date.now())) h += '<p class="notice warn small" role="status">결산이 안 돌았을 수 있어요 — 결산 원장이 30시간 넘게 안 바뀌었어요(마지막 ' + esc(whenKo(lg.updatedAt)) + "). 아래 예약에서 「하루 결산」 · 「결산 되살리기」 결과를 봐 주세요.</p>";
    h += '<ul class="cf-list"><li class="cf-row' + (open ? " open" : "") + '" id="cf-i-settle"><button type="button" class="cf-head" data-act="cfopen" data-id="settle" aria-expanded="' + open + '"><span class="cf-ico" aria-hidden="true">🗳</span><span class="cf-tt"><b>결산은 무엇이고 언제 도나</b><span class="small muted">설명 · 같이 정리 · 묻기</span></span><span class="cf-st"><span class="cf-fx">' + (open ? "접기 ▴" : "자세히 ▾") + "</span></span></button>";
    if (open) {
      var d = cfDl([["무엇을 하나", si.what || "설명을 맥에서 아직 못 받았어요."], si.reason ? ["왜 하나", si.reason] : null, si.when ? ["언제 도나", si.when] : null, ["근거", (si.src || "결산 원장 · 클라우드 결산") + " — 원장 " + lgTx + " · 어제 " + deTx], si.fix ? ["안 돌았으면", si.fix] : null]);
      d += cfNowBlk('<div class="cf-acts">' + (nl ? '<a class="btn cf-btn" href="#notes/led">결산 대기 정하러 가기</a>' : "") + cfRefreshBtn("settle") + '</div><p class="small muted">결산 대기 하나하나는 기록 탭에서 정해요(이 탭에서는 저장하지 않아요).</p>');
      d += cfDraftBlk((nl || nr ? '<div class="cf-acts"><button type="button" class="btn cf-btn" data-act="t3open" data-k="' + k + '" aria-expanded="' + t3o + '">🧵 T3에서 결산 같이 정리</button>' + t3Sent(k) + "</div>" + (t3o ? '<div class="al-t3">' + t3Panel(t3ItemByKey(k)) + "</div>" : "") : "") + cfAskBox("settle", CF_CHIPS.settle));
      h += '<div class="cf-detail" id="cf-d-settle">' + d + "</div>";
    }
    return h + "</li></ul></section>";
  }
  function viewConfirm() {
    var src = S.alDoc, nl = ledgerOpen().length, nr = repFresh().length, gl = ALERTS.glance(src, S.alMarks, nl, nr), G = ALERTS.groups(src, S.alMarks), cn = ALERTS.counts(src, S.alMarks);
    var h = '<div class="td-panel" id="today-confirm" role="tabpanel" data-tv="confirm">';
    h += '<section class="card cf-top" aria-label="지금 상황"><p class="small muted">결산 · 예약 · 후크를 한 곳에서 — 줄을 누르면 자세히 · 바로 하기 · 묻기</p><p class="al-glance" role="status">' + (gl.zero && src && S.lgRead ? "지금 확인할 것이 없어요" : "결산 대기 " + gl.ledger + " · 새 점검 " + gl.reports + " · 예약 확인할 것 " + gl.sched + " · 후크 오류 " + gl.hookErr) + "</p>";
    h += '<p class="small muted">' + (src ? "맥이 본 시각 " + esc(alWhen(src.updatedAt || "")) + " · 예약 " + cn.sched + "개 · 후크 " + cn.hook + "개" : S.alRead ? "예약 · 후크는 맥에서 아직 안 올라왔어요 — 맥이 켜져 있으면 몇 분 안에 떠요." : "예약 · 후크를 서버에서 읽는 중이에요…") + "</p>";
    if (cfMacStale()) h += '<p class="notice warn small" role="status">맥에서 최신이 안 올라오고 있어요 · 마지막 ' + esc(alWhen(src.updatedAt)) + " — 맥이 꺼져 있거나 동기화가 멈췄을 수 있어요. 보낸 요청은 맥이 켜지면 처리되고, 돌리기는 15분이 지나면 하지 않아요.</p>";
    h += '<div class="cf-acts">' + cfRefreshBtn("top") + '<a class="btn cf-btn" href="' + cfHref("all") + '" data-act="cfopen" data-id="all">💬 전체 상황 묻기</a></div>';
    h += cfMsgHtml("refresh:") + cfReqLines(ALERTS.reqsOf(S.alReqs, "refresh", ""), 1);
    if (S.alMsg) h += '<p class="small' + (S.alMsg.err ? " err" : "") + '" role="status">' + esc(S.alMsg.t) + "</p>";
    if (!S.alReady && src) h += '<p class="small muted" role="status">확인 기록을 서버에서 읽는 중이에요…</p>';
    if (S.cfOpen === "all") h += '<div class="cf-detail" id="cf-d-all">' + cfDraftBlk(cfAskBox("all", CF_CHIPS.all)) + '<div class="row end"><button type="button" class="btn quiet cf-btn" data-act="cfopen" data-id="all">닫기</button></div></div>';
    h += "</section>";
    h += cfSettle(nl, nr);
    h += blgCard("confirm");   /* 🧹 밀린 결산 AI 정리 (home-backlog-view.js) */
    h += cfGroup("cf-sched", "⏰ 예약 작업", "정해진 시각에 저절로 도는 일 — 맥 · Claude · T3", G.sched, src ? "예약 작업이 없어요." : "맥에서 아직 안 올라왔어요.", "sched");
    h += cfGroup("cf-hook", "🪝 후크", "Claude가 일할 때 저절로 도는 검사 · 기록 장치", G.hook, src ? "후크 목록이 없어요." : "맥에서 아직 안 올라왔어요.", "hook");
    return h + "</div>";
  }

  /* ---------- ⏰ 훅·예약 (2026-12-27 동욱 「기본적으로 내가 만든 훅과 예약들을 정리해서 볼수 있는 칸도 만들어」) ----------
     「✅ 확인」은 확인할 것(새 결과) 중심이라 정상인 줄은 뒤에 묻혔다. 여기는 정상까지 전부 — 종류 · 언제 · 상태 · 마지막 시각을 한 줄씩, 칩으로 거르기.
     줄을 누르면 확인 칸과 같은 자세히(무엇 · 왜 · 바로 돌리기 · T3 고치기 · 묻기 — cfRow/cfDetail 그대로). 계산은 ALERTS.board(home-alerts.js) · 주소 #today/auto(/줄 id) */
  S.autoF = { kind: "", bad: false };
  function autoTabInfo() {
    /* 배지는 하나만 — 문제 수 경고는 「✅ 확인」 칸 배지가 맡고, 이 칸은 전체 개수만 숫자로(2026-12-27 Codex 검수 — 같은 숫자 배지 두 개) */
    var B = ALERTS.board(S.alDoc, {}), nb = B.n.bad;
    return B.n.all ? { n: String(B.n.all), aria: "전체 " + B.n.all + "개" + (nb ? " · 문제 " + nb + "개(✅ 확인에 표시)" : " · 문제 없음") } : {};
  }
  function viewAuto() {
    var src = S.alDoc, F = S.autoF || {}, B = ALERTS.board(src, F), n = B.n, seen = cfSeen();
    var h = '<div class="td-panel" id="today-auto" role="tabpanel" data-tv="auto">';
    h += '<section class="card cf-top au-top" aria-labelledby="au-h"><h2 id="au-h">⏰ 훅 · 예약 <span class="pill">' + n.all + '</span></h2><p class="small muted">내가 만든 예약 작업과 후크 전부 — 정상인 것까지. 줄을 누르면 무엇을 하는지 · 바로 돌리기 · 고치기 맡기기</p>';
    h += '<p class="al-glance" role="status">' + (src ? "예약 " + n.sched + " · 후크 " + n.hook + " — " + (n.bad ? "⚠ 문제 " + n.bad + " · " : "") + "정상 " + n.ok + (n.run ? " · 도는 중 " + n.run : "") + (n.unk ? " · 상태 모름 " + n.unk : "") : S.alRead ? "예약 · 후크는 맥에서 아직 안 올라왔어요 — 맥이 켜져 있으면 몇 분 안에 떠요." : "예약 · 후크를 서버에서 읽는 중이에요…") + "</p>";
    if (src) h += '<p class="small muted">맥이 본 시각 ' + esc(alWhen(src.updatedAt || "")) + "</p>";
    if (cfMacStale()) h += '<p class="notice warn small" role="status">맥에서 최신이 안 올라오고 있어요 · 마지막 ' + esc(alWhen(src.updatedAt)) + " — 맥이 꺼져 있거나 동기화가 멈췄을 수 있어요.</p>";
    h += '<div class="cf-acts">' + cfRefreshBtn("top") + '<a class="btn cf-btn" href="#today/confirm">✅ 결산 · 새 결과 확인은 「확인」 칸</a></div>' + cfMsgHtml("refresh:") + cfReqLines(ALERTS.reqsOf(S.alReqs, "refresh", ""), 1);
    var chip = function (v, lab, k) { var on = v === "bad" ? !!F.bad : !F.bad && (F.kind || "") === v; return '<button type="button" class="chip" data-act="autof" data-v="' + v + '" aria-pressed="' + on + '">' + lab + ' <span class="num">' + k + "</span></button>"; };
    h += '<div class="chips au-f" role="group" aria-label="거르기">' + chip("", "전체", n.all) + chip("sched", "⏰ 예약", n.sched) + chip("hook", "🪝 후크", n.hook) + chip("bad", "⚠ 문제만", n.bad) + "</div>";
    if (S.alMsg) h += '<p class="small' + (S.alMsg.err ? " err" : "") + '" role="status">' + esc(S.alMsg.t) + "</p>";
    h += "</section>";
    h += '<section class="card cf-sec" id="au-list" aria-label="훅 · 예약 목록">';
    if (!B.list.length) h += '<p class="small muted">' + (!src ? "아직 목록이 없어요." : F.bad ? "문제인 예약 · 후크가 없어요 — 모두 정상이에요." : "이 종류는 없어요.") + "</p>";
    else h += '<p class="small muted">상태 순(문제 → 모름 → 도는 중 → 정상) · 같은 상태면 맥 예약 → Claude 예약 → T3 예약 → 후크</p><ul class="cf-list">' + B.list.map(function (x) { return cfRow(x, seen); }).join("") + "</ul>";
    return h + "</section></div>";
  }

  /* ---------- 확인 저장(marks/alerts) — 서버에서 한 번 읽은 뒤에만 · 실패하면 되돌림 ---------- */
  function alSave(res, msg) {
    if (!res.changed || !S.db || S.readOnly || !S.alReady || S.alBusy) return;
    var prev = S.alMarks; S.alMarks = res.doc; S.alBusy = true; S.alMsg = null; render();
    S.db.doc("marks/alerts").set(res.doc).then(function () { S.alBusy = false; S.alMsg = { t: msg }; render(); },
      function (e) { S.alBusy = false; S.alMarks = prev; S.alMsg = { t: "저장하지 못해 되돌렸어요 (" + ((e && e.code) || "연결 확인") + ") — 잠시 뒤 다시 해 주세요", err: true }; render(); });
  }
  /* ---------- 주소 ---------- */
  /* 옛 주소(#today/alerts · #confirm · #confirm/<id>) → #today/confirm(및 하위). 시작할 때와 주소가 바뀔 때 탭을 고르기 전에 부른다 */
  function cfLegacyHash() {
    var h = String(location.hash || ""), to = "";
    if (h === "#today/alerts" || h === "#confirm") to = "#today/confirm";
    else if (h.indexOf("#confirm/") === 0) to = "#today/confirm/" + h.slice("#confirm/".length);
    if (!to) return;
    try { history.replaceState(null, "", location.pathname + location.search + to); } catch (e) { location.hash = to; }
  }
  function cfHashId() { var m = /^#(?:today\/)?(?:confirm|auto)\/(.+)$/.exec(location.hash || ""); if (!m) return ""; try { return decodeURIComponent(m[1]); } catch (e) { return ""; } }
  /* 그리기 전 — 주소의 줄을 연다(주소가 바뀐 처음 한 번) */
  function cfFromHash() {
    if (!cfIsActive()) return;
    var id = cfHashId(); if (!id || S.cfJumped === location.hash) return;
    S.cfOpen = id;
  }
  /* 그린 뒤 — 그 줄로(처음 한 번). 없는 줄이면 맨 위 그대로 */
  function cfHashJump() {
    if (!cfIsActive()) { S.cfJumped = ""; return; }
    var id = cfHashId(); if (!id || S.cfJumped === location.hash) return; S.cfJumped = location.hash;
    var go = function () { var el = document.getElementById(id === "all" ? "cf-d-all" : "cf-i-" + id); if (el) el.scrollIntoView({ block: "start" }); };
    setTimeout(go, 0); setTimeout(go, 120);
  }
  function cfSetOpen(id) {
    if (S.t3Open && /^(al|aq):|^st:/.test(S.t3Open)) { t3Reset(S.t3Open); S.t3Open = null; }
    S.cfOpen = S.cfOpen === id ? "" : id; S.cfRunAsk = "";
    var nh = cfHref(S.cfOpen);
    if (location.hash !== nh) { try { history.replaceState(null, "", location.pathname + location.search + nh); lastHash = location.hash; S.cfJumped = location.hash; } catch (e) {} }
    render();
  }
  /* ---------- 누름 · 글 ---------- */
  function cfAct(act, t, ev) {
    var id = t.getAttribute("data-id") || "";
    if (act === "cfopen") { if (ev && t.tagName === "A") ev.preventDefault(); cfSetOpen(id); return true; }
    if (act === "cfrefresh") { cfSend("refresh", ""); return true; }
    if (act === "cfrunask") { S.cfRunAsk = id; render(); var b = document.querySelector('.cf-runask [data-act="cfrunyes"]'); if (b && b.focus) b.focus({ preventScroll: true }); return true; }
    if (act === "cfrunno") { S.cfRunAsk = ""; render(); return true; }
    if (act === "cfrunyes") { if (S.cfRunAsk === id) cfSend("run", id); return true; }
    if (act === "cfqfill") {
      S.cfQ[id] = t.getAttribute("data-v") || ""; cfAskMark("aq:" + id); render();
      var ta = document.querySelector('textarea[data-cfq="' + CSS.escape(id) + '"]'); if (ta) { ta.focus({ preventScroll: true }); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {} }
      return true;
    }
    if (act === "alsee") { alSave(ALERTS.see(S.alMarks, S.alDoc, [id]), "확인했어요"); return true; }
    if (act === "autof") { var v = t.getAttribute("data-v") || ""; S.autoF = v === "bad" ? { kind: "", bad: true } : { kind: v, bad: false }; S.cfOpen = ""; render(); return true; }
    if (act === "alall") { alSave(ALERTS.seeAll(S.alMarks, S.alDoc, t.getAttribute("data-g") || ""), "모두 확인했어요"); return true; }
    return false;
  }
  /* 질문 초안이 열린 뒤 질문이 바뀌면(2026-12-20 검수 탈락 후속) — 옛 글로 만든 T3 링크 · 글 복사는 바로 못 쓰게 한다.
     확인한 글(S.t3Seen)을 「바뀜」 표시로 바꿔 두면 글을 원래대로 되돌려도 「바뀐 내용 확인」을 다시 눌러야 넘어간다(t3Go → t3Stale · t3go/t3copyone 도 t3IsOk 로 막음) */
  var CF_CHANGED = "\u0000질문이 바뀜";
  function cfAskMark(k) {
    if (S.t3Open !== k || S.t3Seen[k] == null || S.t3Seen[k] === CF_CHANGED) return;
    var it = t3ItemByKey(k); if (it && S.t3Seen[k] !== t3Prompt(it)) { S.t3Seen[k] = CF_CHANGED; delete S.t3Tried[k]; }
  }
  /* 묻기 칸 글 — 화면 전체를 다시 그리지 않는다(쓰는 중 커서 · 한글 조합 그대로). 초안 칸이 열려 있으면 그 칸만 새로 그려 옛 링크를 그 자리에서 없앤다 */
  function cfInput(el) {
    var id = el.getAttribute("data-cfq"), k = "aq:" + id; S.cfQ[id] = el.value; if (el.classList.contains("grow")) grow(el);
    if (S.t3Open === k) {
      cfAskMark(k);
      var it = t3ItemByKey(k), box = document.querySelector('[data-cfpanel="' + CSS.escape(k) + '"]');
      if (it && box) box.innerHTML = t3Panel(it);
      return;
    }
    var b = document.querySelector('[data-cfask="' + CSS.escape(id) + '"]'); if (b) b.disabled = !el.value.trim();
  }
