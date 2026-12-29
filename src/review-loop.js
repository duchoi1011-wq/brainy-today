/* 반복 검수 묶음 (2026-12-29)
   새 대화창을 만들지 않는다 — 검수가 되풀이되는 일을 「같은 프로젝트 · 같은 전문방 · 같은 검수 종류」 한 묶음으로 모아
   「내 일」에 카드 하나로 보이고, 묶음 안 일마다 그 일의 원래 대화(하나뿐인 대화) 바로가기만 둔다.
   근거(기록에 있는 것만 — 짐작하지 않는다):
     · sig  — 태스크 신호(제목 · 다음 걸음 · 업무판 그 일의 제목 · 단계 · 다음 · 결재 물음)에 되풀이 말(매주 · 매일 · 정기 · 반복 · 회차 · ~때마다 …)과
              검수 말(검수 · 검토 · 확인 · 점검 · 컨펌 …)이 함께 있거나, 되풀이 말 + 지금 검수 기다림. 「말 반복」처럼 되풀이 일이 아닌 말은 뺀다.
     · multi — 같은 일(같은 일 번호 = 프로젝트 + 제목)에 업무판 결재(결정 칸 · 준비된 자료 · 확정됨)가 따로 2건 이상.
     · past — 업무판 그 일에 앞서 확정한 단계 기록(context.accepted · ask.prev 가 step)이 있음 = 지난 검수 회차.
   빼는 것: 보류 · 끝(태스크 자체 상태) · 보관 허브 — 근거가 있어도 안 보인다(다시 열지 않음).
   같은 제목이라도 프로젝트가 다르면 다른 묶음(묶는 열쇠에 프로젝트 · 묶음 이름을 넣고, 업무판 항목은 그 줄에 붙은 id 로만 찾는다).
   현재 검수 먼저 — 묶음 안은 내 확인(결재 기다림) › 준비된 자료 › 진행 › 그 밖, 묶음 차례도 지금 검수가 있는 묶음 먼저.
   기준 다듬기는 새 대화가 아니라 대표 일(맨 앞)의 원래 대화에서 「📏 프로젝트 기준 제안」으로 — 정하기 전엔 적용 · 저장하지 않는다.
   새 문서 · 로그 · 자동 전송 · 승인이 없다 — 업무판(S.ops)과 태스크 목록이 바뀌면 다시 그릴 때 저절로 새로 셈(순수 계산).
   순수 계산 + 글 만들기 — 브라우저(window.RLOOP)와 node 시험(tests/home/reviewloop.cjs) 둘 다에서 돈다. 화면 연결은 home-talkhub.js thLoopHtml. */
(function (root) {
  "use strict";
  var TH = (typeof module === "object" && module.exports && typeof require === "function") ? require("./talk-hub.js") : root.TALKHUB;

  function s(x) { return String(x == null ? "" : x); }
  function nfc(x) { x = s(x); try { return x.normalize("NFC"); } catch (e) { return x; } }
  /* 되풀이 일이 아닌 「반복」 — 말 · 단어 · 세트 반복 같은 것은 지우고 본다 */
  var NOT_LOOP = /(말|단어|낱말|문장|어구|세트|구간|동작)\s*반복/g;
  var LOOP = /매주|매일|매달|매월|매년|매번|격주|격일|주간|월간|정기|루틴|반복|회차|때마다|주마다|달마다|요일마다|(^|[^A-Za-z])(weekly|daily|monthly|recurring|every)(?![A-Za-z])/i;
  var REVIEW = /검수|검토|확인|점검|리뷰|컨펌|결재|감수|(^|[^A-Za-z])(review|QA|check)(?![A-Za-z])/i;
  var ASK_KIND = { script: "대본 확인", decide: "결정", use: "자료 사용" };

  function loopWord(tx) { var m = LOOP.exec(nfc(tx).replace(NOT_LOOP, " ")); return m ? (m[2] || m[0]).trim() : ""; }
  function reviewWord(tx) { var m = REVIEW.exec(nfc(tx)); return m ? (m[2] || m[0]).trim() : ""; }

  /* 이 줄의 업무판 항목(정리된 것) — 줄에 붙은 id 로만. 같은 제목 다른 프로젝트 항목은 붙지 않는다(줄을 만들 때 프로젝트까지 맞춘 것만 r.ops 에) */
  function itemsOf(r, opt) {
    var get = opt && typeof opt.item === "function" ? opt.item : function () { return null; };
    return (r.ops || []).map(function (o) { return { o: o, x: o && o.id ? get(o.id) : null }; });
  }
  function closedRow(r) {
    var st = r.state || (TH ? TH.stateOf(r) : { base: r.st });
    return !!r.arch || st.base === "hold" || st.base === "done";
  }
  /* 한 줄의 근거 — { sig, multi, past, rounds, mine, ready, why: [글] } 또는 null(근거 없음) */
  function evidence(r, opt) {
    if (!r || closedRow(r)) return null;
    var st = r.state || TH.stateOf(r), IT = itemsOf(r, opt), texts = [r.title, r.next];
    IT.forEach(function (p) {
      if (p.o && p.o.title) texts.push(p.o.title);
      var x = p.x; if (!x) return;
      texts.push(x.title, x.step, x.next);
      if (x.ask) texts.push(x.ask.look, x.ask.q);
    });
    var tx = texts.filter(Boolean).join(" \n "), lw = loopWord(tx), rw = reviewWord(tx);
    var ready = IT.filter(function (p) { return p.o && (p.o.state === "review" || (p.x && p.x.state === "review")); }).length;
    var decIds = {}, nDec = 0;
    IT.forEach(function (p) {
      var o = p.o || {}, x = p.x || {};
      var isDec = o.lane === "decide" || o.state === "review" || o.state === "accepted" || x.state === "review" || x.state === "accepted";
      if (isDec && o.id && !decIds[o.id]) { decIds[o.id] = 1; nDec++; }
    });
    var rounds = 0, prevStep = 0;
    IT.forEach(function (p) {
      var x = p.x; if (!x) return;
      if (x.context && Array.isArray(x.context.accepted)) rounds += x.context.accepted.filter(Boolean).length;
      if (x.ask && x.ask.prev && x.ask.prev.how === "step") prevStep++;
    });
    var past = Math.max(rounds, prevStep);
    var sig = !!lw && (!!rw || st.mine > 0 || ready > 0), multi = nDec >= 2, why = [];
    if (sig) why.push(rw ? "태스크에 「" + lw + "」 · 「" + rw + "」" : "태스크에 「" + lw + "」 · 지금 검수 기다림");
    if (multi) why.push("같은 일의 결재 " + nDec + "건(따로)");
    if (past) why.push("앞서 확정한 단계 " + past + "번" + (rounds ? "" : "(앞 단계 승인)"));
    if (!why.length) return null;
    return { sig: sig, multi: multi, past: past, nDec: nDec, mine: st.mine || 0, ready: ready, loop: lw, why: why };
  }
  /* 검수 종류 — 부르는 쪽이 준 검수 자리 이름(그 일의 검수 앱 · 강의 칸) › 지금 결재 종류(대본 확인 · 결정 · 자료 사용) › 전문방 검수 자리 */
  function reviewKind(r, opt) {
    var v = opt && typeof opt.review === "function" ? s(opt.review(r)).trim() : "";
    if (v) return v;
    var k = itemsOf(r, opt).map(function (p) { return p.x && p.x.ask ? ASK_KIND[p.x.ask.kind] || "" : ""; }).filter(Boolean)[0];
    if (k) return k;
    var K = TH ? TH.kindInfo(r.kindId || TH.kindOf(r).id) : null;
    return (K && K.review && K.review.label) || "결과 검수";
  }
  /* 묶음 안 차례 — 지금 검수(내 확인) › 준비된 자료 › 진행 › 직접 › 다음. 같으면 근거가 센 것 › 제목 */
  function prio(m) { var st = m.r.state; return m.ev.mine > 0 ? 0 : m.ev.ready > 0 ? 1 : st.base === "doing" ? 2 : st.direct ? 3 : 4; }
  function weight(ev) { return (ev.multi ? 4 : 0) + (ev.past ? 2 : 0) + (ev.sig ? 1 : 0); }

  /* rows: TALKHUB.build 를 거친 줄(state · kindId · wk · proj · group · ops) — 화면의 thAllRows.
     opt: { item(id) → 업무판 항목(OPS.norm 꼴) | null, review(r) → 검수 자리 이름 | "" }
     → [{ key, proj, group, kindId, kindLabel, icon, review, members: [{ r, ev }], lead: { r, ev }, now(지금 검수 수), why: [묶음 근거 글] }] */
  function groups(rows, opt) {
    opt = opt || {};
    var by = {}, order = [], seen = {};
    (rows || []).forEach(function (r) {
      if (!r || !r.wk || r.src === "ops" || seen[r.wk]) return;
      seen[r.wk] = 1;
      var ev = evidence(r, opt); if (!ev) return;
      var kid = r.kindId || (TH ? TH.kindOf(r).id : "general"), rv = reviewKind(r, opt);
      /* 묶는 열쇠 — 프로젝트(없으면 보이는 묶음 이름) · 전문방 · 검수 종류. 같은 제목이라도 프로젝트가 다르면 다른 열쇠 */
      var pk = r.proj ? "p\u0001" + nfc(r.proj) : "g\u0001" + nfc(r.group || "단독 태스크"), key = pk + "\u0002" + kid + "\u0002" + nfc(rv);
      var G = by[key];
      if (!G) {
        var K = TH ? TH.kindInfo(kid) : { label: kid, icon: "📎" };
        G = by[key] = { key: key, proj: r.proj || "", group: r.group || r.proj || "단독 태스크", kindId: kid, kindLabel: K.label, icon: K.icon, review: rv, members: [] };
        order.push(key);
      }
      G.members.push({ r: r, ev: ev });
    });
    var out = order.map(function (k) {
      var G = by[k];
      G.members.sort(function (a, b) { return prio(a) - prio(b) || weight(b.ev) - weight(a.ev) || nfc(a.r.title).localeCompare(nfc(b.r.title), "ko"); });
      G.lead = G.members[0];
      G.now = G.members.filter(function (m) { return m.ev.mine > 0 || m.ev.ready > 0; }).length;
      var W = {}; G.why = [];
      G.members.forEach(function (m) { m.ev.why.forEach(function (w) { if (!W[w]) { W[w] = 1; G.why.push(w); } }); });
      return G;
    });
    return out.sort(function (a, b) {
      return (b.now > 0) - (a.now > 0) || b.now - a.now || weight(b.lead.ev) - weight(a.lead.ev) || nfc(a.group).localeCompare(nfc(b.group), "ko") || a.kindLabel.localeCompare(b.kindLabel, "ko");
    });
  }

  /* 이 일이 든 묶음 — 없으면 null (태스크 방 안내에서 「같은 묶음 n개」를 보일 때) */
  function groupOf(G, wk) { for (var i = 0; i < (G || []).length; i++) if (G[i].members.some(function (m) { return m.r.wk === wk; })) return G[i]; return null; }

  /* ---------- 글 — 「내 일」 카드. 단추는 원래 대화(thsel) · 결재 한 장 열기(링크)뿐 — 만들기 · 보내기 · 승인 단추 없음 ----------
     h: { esc, noT, rowBtn(r) → 원래 대화 단추 html, opsHref(id), decideOf(r) → 결재 항목 id | "", max(처음 펼칠 묶음 수 · 기본 2) } */
  function card(G, h) {
    var esc = h.esc, noT = h.noT || function (x) { return x; }, L = G.lead, lt = noT(L.r.title), op = L.ev.mine > 0 && h.decideOf ? h.decideOf(L.r) : "";
    var head = '<p class="th-lph"><b>' + esc(G.group) + "</b> · " + G.icon + " " + esc(G.kindLabel) + ' <span class="small muted">· 검수 ' + esc(G.review) + "</span>" +
      (G.now ? ' <span class="pill warn">지금 검수 ' + G.now + "</span>" : "") + ' <span class="pill">' + G.members.length + "개</span></p>";
    var why = (h.destination ? h.destination(L.r, {short:true, lb:"→"}) : "") + '<p class="small th-lpw">근거 · ' + esc(G.why.join(" · ")) + "</p>";
    var go = '<button type="button" class="btn primary th-lpgo" data-act="thsel" data-wk="' + esc(L.r.wk) + '" title="이 일의 원래 대화로 — 새 대화를 만들지 않아요">' +
      (G.now ? "▶ 지금 검수부터 — 「" : "▶ 이어서 — 「") + esc(lt) + "」</button>" +
      (op ? '<a class="btn quiet th-lpok" href="' + esc(h.opsHref(op)) + '" title="승인은 결재 한 장에서만">✋ 결재 한 장 열기</a>' : "");
    var rest = G.members.slice(1);
    var list = rest.length ? '<div class="th-lpm" aria-label="같은 묶음의 다른 일 — 각자 원래 대화">' + rest.map(function (m) { return h.rowBtn(m.r); }).join("") + "</div>" : "";
    var tip = '<p class="small muted th-lpt">새 대화창은 만들지 않아요 — 일마다 원래 대화 하나로 이어요. 검수 기준은 「' + esc(lt) + "」 대화에서 「📏 프로젝트 기준 제안」으로 다듬고, 정하기 전엔 적용 · 저장하지 않아요.</p>";
    return '<section class="th-lp' + (G.now ? " now" : "") + '" aria-label="' + esc(G.group + " " + G.kindLabel + " 반복 검수") + '">' + head + why + '<div class="th-lpr">' + go + "</div>" + list + tip + "</section>";
  }
  function html(G, h) {
    if (!G || !G.length) return "";
    var max = h.max || 2, top = G.slice(0, max), more = G.slice(max);
    var body = top.map(function (g) { return card(g, h); }).join("") +
      (more.length ? (h.fold ? h.fold("th:loopmore", "반복 검수 묶음 더 · " + more.length, more.map(function (g) { return card(g, h); }).join(""), { flat: true, cls: "th-f1" }) : more.map(function (g) { return card(g, h); }).join("")) : "");
    return '<div class="th-loop" id="th-loop"><p class="th-sec">🔁 반복 검수 · ' + G.length + '묶음 <span class="small muted">— 같은 프로젝트 · 전문방 · 검수 종류끼리</span></p>' + body + "</div>";
  }

  var api = { groups: groups, groupOf: groupOf, evidence: evidence, reviewKind: reviewKind, loopWord: loopWord, reviewWord: reviewWord, card: card, html: html };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.RLOOP = api;
})(typeof window !== "undefined" ? window : globalThis);
