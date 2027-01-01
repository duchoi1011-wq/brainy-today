  /* ---------- 💬 업무 대화 — 홈 첫 화면 (2026-12-29 업무 대화 중심 · Slack 처럼 · 같은 날 정정: 스킬을 갖춘 전문방 단위 · 다시 정정: 프로젝트가 맨 위)
     전엔 98개 카드 목록 + 「대화 이어가기」 단추였다. 이제 Slack 처럼 — 왼쪽 좁은 목록(프로젝트 › 그 안 업무 시스템별 전문방 › 태스크), 오른쪽 넓은 칸에 고른 일의 원래 대화와 쓰는 칸이 바로.
     · 프로젝트를 누르면 오른쪽에 프로젝트 방(#work/talk/<프로젝트>) — 프로젝트 대화(전략 · 새 일: 지난 프로젝트 대화가 있으면 이어 열고, 없으면 Slack 프로젝트 기본방이 입구) · 안의 전문방 · 태스크.
       프로젝트 안 전문방은 #work/talk/<프로젝트>/<방 id>. 일이 없는 · 보류 · 끝 · 보관 · 단독 · 미분류 묶음도 목록 아래에 길이 남는다.
     · 전문방 바로가기(#work/talk/skill/<방 id>)는 그대로 — 스킬 단위로만 시작하고 싶을 때.
     · 전문방 = 같은 스킬을 되풀이해 쓰는 일의 종류(work-kinds.json 한 곳). 방마다 입력 재료 → 스킬 → 결과 → 사람이 검수할 앱을 짧게 보이고,
       비어 있는 방(자막 · 음성 · 쇼츠 …)도 열어 사용법 · 스킬 · 새 일 /log 제안으로 시작한다(#work/talk/skill/<방 id>).
     · 대화는 늘 그 태스크의 원래 방 하나(작업실 pw.talk/<열쇠> · 광고 실습 과 ad.talk/<과>) — 태스크 세부와 같은 칸(home-talk.js ttBox · work-talk.js WT)을 그대로 쓴다.
       새 대화 문서를 만들지 않고, 작업실 · 다른 앱 전체를 이 안에 또 띄우지 않는다(링크로만).
     · 주소: #work/talk(처음 = 마지막에 고른 일 › 최근 대화가 있는 열린 일 › 진행 중인 일) · #work/talk/id/wk-xxxxxxxx(그 일 하나 — Slack 에 붙일 주소)
       · #work/talk/<프로젝트>(/<방 id>)(프로젝트 방 · 프로젝트 안 전문방) · #work/talk/skill/<방 id>(모든 프로젝트의 그 전문방).
     · 폰(900px 밑)은 대화가 먼저, 「☰ 방 목록」 한 번으로 목록 · 고르면 바로 대화. 쓰던 글은 칸(대화 문서)마다 이 기기에 남아 새로고침 · 재진입에도 그대로.
     · ✋ 승인 · 막힘 — 보류 · 끝은 빼고, 결재는 기존 결재 한 장(#today/ops/<id>)으로만. 실습에서 온 일은 /log 제안 글까지만.
     · Slack — marks/talkSlack 을 로그인 뒤 한 번만 읽어(talk-slack.js) 여는 링크와 「번호 · 주소 복사」만. 보내거나 고치지 않는다.
       이 일의 원글(번호 · 프로젝트 · 제목 · 채널이 다 맞을 때만) › 프로젝트 안 전문방 › 프로젝트 기본방 › 공통 스킬방(프로젝트 Slack 을 정하지 않은 일만) › 업무 입구.
       원글 링크와 방 링크는 이름이 다르다. 태스크 세부 등 다른 길의 대화 칸(ttBox)에도 같은 링크(thSlackHtml).
     · 계산(분류 · 상태 · 찾기 · 맥락 줄 · /log 제안 · 승인·막힘)은 talk-hub.js(TALKHUB). 찾기 칸은 한글 조합 중 다시 그리지 않는다(목록 칸만 바꿈). ---------- */
  S.thF = S.thF || "open"; S.thQ = S.thQ || ""; S.thLog = S.thLog || null; S.thPane = S.thPane || "room"; S.thBox = !!S.thBox;
  var TH_WK = /^wk-[0-9a-f]{8}$/;
  function thRoute() {
    var p = String(location.hash || "").replace(/^#/, "").split("/"), dec = function (x) { try { return decodeURIComponent(x || ""); } catch (e) { return ""; } };
    if (p[0] !== "work" || p[1] !== "talk") return null;
    if (p[2] === "id") { var w = dec(p[3]); return { wk: TH_WK.test(w) ? w : "", bad: !TH_WK.test(w) }; }
    if (p[2] === "team") { var tp = dec(p[3]); return /^[\w-]{1,40}(?:\/[\w-]{1,40})?$/.test(tp) ? { team: tp } : { bad: true, team: "" }; }   /* 🏢 부서 · 팀 대화(home-talkopen.js) */
    if (p[2] === "skill") { var k = dec(p[3]); return TALKHUB.isKind(k) ? { kind: k, skill: true } : { bad: true, skill: true }; }
    return { proj: dec(p[2]), kind: dec(p[3]) };
  }
  function thHref(proj, kind) { var path = proj === "id" ? "%69d" : proj === "skill" ? "%73kill" : proj === "team" ? "%74eam" : encodeURIComponent(proj || ""); return "#work/talk" + (proj ? "/" + path + (kind ? "/" + encodeURIComponent(kind) : "") : ""); }
  /* 보이는 제목 — 맥이 준 본문 최신 제목(displayTitle)이 있으면 그것. 열쇠 · 일 번호 · 저장은 원래 이름 그대로 */
  function thDisp(r) { return r && r.src === "task" && typeof wtDisp === "function" ? wtDisp({ key: r.key, title: r.title }) : noT((r && r.title) || ""); }
  function thIdHref(wk) { return "#work/talk/id/" + wk; }
  function thSkillHref(k) { return "#work/talk/skill/" + k; }
  /* 담당이 사람인가 — 비었으면 모름(직접 아님), AI · 자동 담당이 아니면 사람 몫. 이름을 코드에 적지 않는다 */
  var TH_AI = /(^|[^A-Za-z])(AI|Claude|Codex|GPT|Gemini|Brainy)(?![A-Za-z])|에이전트|자동|클로드|코덱스|제미나이/i;
  function thDirect(w) { w = String(w || "").trim(); return !!w && !TH_AI.test(w); }
  var thMemo = { sig: null, rows: [] }, thBM = { rows: null, B: null };
  function thOpsLane(x) { try { return OPSL.lane(x).lane; } catch (e) { return ""; } }
  /* 이 기기에만 — 마지막에 고른 일 · 최근 이은 일 · 쓰던 글(칸마다). 못 쓰면(사생활 창) 없이 돈다 */
  function thLsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function thLsPut(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* 강의 실습 자료(cr.data/main)의 강의 ↔ 태스크 연결 — 실습 첫 화면(home-practice-view.js)과 같은 S.pr.cr. 없으면 이 화면에서 한 번만 읽는다(앱 colls 는 안 늘림) */
  var thCrAsk = 0;
  function thCourses() {
    var P = S.pr || (S.pr = {});
    if (P.cr) return P.cr;
    if (!thCrAsk && S.db && window.BRAINY && window.BRAINY.fetch) {
      thCrAsk = 1;
      window.BRAINY.fetch("cr.data/main").then(function (d) { if (!P.cr) P.cr = d || {}; thMemo.sig = null; softRender(); }, function () { thCrAsk = 2; });
    }
    return null;
  }
  /* 태스크 이름(NFC) → { cid, cname } — 그 강의 자료에 이름이 그대로 있을 때만. 두 강의에 같은 이름이면 고르지 않는다(null) */
  function thCourseMap(cr) {
    var m = {}, dup = {};
    ((cr && cr.courses) || []).forEach(function (c) { (c.tasks || []).forEach(function (o) { var k = nfKey(o && (o.name || o.title)); if (!k) return; if (m[k] && m[k].cid !== c.id) dup[k] = 1; else m[k] = { cid: c.id, cname: c.name || c.id }; }); });
    Object.keys(dup).forEach(function (k) { m[k] = null; });
    return m;
  }
  /* 태스크 줄 + 업무판에만 있는 줄 → TALKHUB.build 재료 (wk = 같은 일 번호) */
  function thRows() {
    var all = tasksAll(), items = S.ops && S.ops.ok ? S.ops.items || [] : [], cr = thCourses(), sig = [all, items, S.ops, S.pw, S.tw, S.twV || 0, S.prio, cr];
    if (thMemo.sig && sig.every(function (v, i) { return v === thMemo.sig[i]; })) return thMemo.rows;
    /* 같은 일 번호(wk) — 태스크는 T3 · 작업실 로그와 같은 handKey(프로젝트 · 제목). 업무판에만 있는 줄은 업무 id 를 더해 따로 — 같은 제목 · 다른 프로젝트 업무가 태스크와 한 번호가 되지 않게 */
    var used = {}, cm = thCourseMap(cr), wk = function (r) { r.wk = r.src === "ops" ? TALKHUB.handKey({ proj: "ops\u0001" + r.opsId, title: r.title }) : TALKHUB.handKey(r); return r; };
    var rows = all.map(function (t) {
      var its = typeof roomItems === "function" ? roomItems(t.title) : [], co = cm[nfKey(t.title)] || null;
      its.forEach(function (x) { used[x.id] = true; });
      return wk({ key: t.key, title: t.title, proj: t.proj || "", group: t.group, arch: !!(t.proj && archOf(t.proj)), st: stLive(t), next: t.next || "",
        direct: thDirect(t.worker), kind: pwAd(t) || co ? "practice" : "", course: co, src: "task",
        ops: its.map(function (x) { return { id: x.id, lane: thOpsLane(x), state: x.state, title: x.title }; }) });
    });
    items.filter(function (x) { return !used[x.id]; }).forEach(function (x) {
      var p = projOf(x.project || ""), ln = thOpsLane(x);
      rows.push(wk({ key: "ops:" + x.id, title: x.title || x.id, proj: p ? p.name : "", group: p ? p.name : "업무판에만 있는 일", st: x.state === "accepted" ? "done" : "todo", next: x.next || x.step || "",
        direct: false, kind: x.kind === "course" ? "practice" : "", src: "ops", opsId: x.id, ops: [{ id: x.id, lane: ln, state: x.state, title: x.title }] }));
    });
    /* 판에서 「끝남」으로 뺀 것(opsClosedOf — 태스크 목록 어디에도 없고 목록이 판보다 새것)도 끝 줄로 — 숨은 일 없음. 태스크가 있는 것은 위 태스크 줄이 맡는다 */
    ((S.ops && S.ops.ok && S.ops.closed) || []).filter(function (c) { return c && !c.t && !used[c.id]; }).forEach(function (c) {
      var x = (S.opsRaw && S.opsRaw.items || []).filter(function (y) { return y.id === c.id; })[0] || {}, p = projOf(x.project || "");
      rows.push(wk({ key: "ops:" + c.id, title: c.title || c.id, proj: p ? p.name : "", group: p ? p.name : "업무판에만 있는 일", st: c.st === "보류" ? "hold" : "done", next: "", direct: false, kind: x.kind === "course" ? "practice" : "", src: "ops", opsId: c.id, ops: [] }));
    });
    thMemo = { sig: sig, rows: rows };
    return rows;
  }
  function thBuild() {
    var rows = thRows(); if (thBM.rows === rows && thBM.B) return thBM.B;
    var ri = rootInfo();
    thBM = { rows: rows, B: TALKHUB.build(rows, { projOrder: function (P) { var x = P.proj && ri[P.proj]; return (P.arch ? 1e6 : 0) + (x ? x.ord : P.solo ? 5e5 : 4e5); } }) };
    return thBM.B;
  }
  /* 같은 일 번호 → 줄(주 방 · 상태가 붙은 것). 태스크 줄이 업무판 줄보다 먼저 */
  function thIdx(B) {
    if (B.__idx) return B.__idx;
    var m = {}; B.projects.forEach(function (P) { P.kinds.forEach(function (K) { K.rows.forEach(function (r) { if (!m[r.wk] || (m[r.wk].src !== "task" && r.src === "task")) m[r.wk] = r; }); }); });
    return (B.__idx = m);
  }
  /* 한 태스크의 분류 줄(방 안 맥락 · T3 · BR_ROOM) — 없으면 null */
  function thRowOf(name) {
    var k = nfKey(name), r = thRows().filter(function (x) { return x.src === "task" && nfKey(x.title) === k; })[0];
    if (!r) return null;
    var t = taskByKey(r.key), kd = TALKHUB.kindOf(r), review = t ? thReview(r, t) : null;
    return Object.assign({}, r, { kindId: kd.id, also: kd.also, state: TALKHUB.stateOf(r), review: review });
  }
  /* 목록과 태스크 방에서 같은 검수 자리를 쓴다. 제목에 강의라는 말만 있는 옛 일은 다른 강의가 열리지 않게 한다. */
  function thReview(r, t) {
    if (r.course) {
      var a = appByKey("course");
      return a ? { label: "강의 실습 · " + r.course.cname, href: a.url + "#task/" + encodeURIComponent(t.title) } : null;
    }
    var ta = taskApp(t);
    if (appWait(t) || (ta.auto && ta.app && ta.app.key === "course")) return null;
    var href = appHref(ta.app, t);
    if (href && /\/ad\/(?:\?[^#]*)?#book\/[A-Za-z]{1,3}\d{1,3}$/.test(href)) href += "/review";
    return { label: appLabel(ta.app, t), href: href };
  }
  /* 작업실 로그 중 이 일의 같은 일 번호가 적힌 마지막 줄 — 없으면 null. 날짜 · 제목으로 짐작하지 않는다 */
  function thRunOf(t, hk) { var x = pwOf(t), L = (x && x.log) || []; for (var i = L.length - 1; i >= 0; i--) if (String(L[i]).indexOf(hk) >= 0) return logParse(L[i]); return null; }
  function thCtx(name) { var r = thRowOf(name); return r ? TALKHUB.ctxLines(r).join("\n") : ""; }

  /* ---------- Slack 설정 — 로그인된 홈에서 한 번만 읽는다(없으면 Slack 없이 그대로) ---------- */
  function thSlackLoad() {
    if (S.thSlack !== undefined || typeof TSLACK === "undefined") return;
    if (!S.db || !window.BRAINY || !window.BRAINY.fetch) return;
    S.thSlack = null;
    window.BRAINY.fetch("marks/talkSlack").then(function (d) { S.thIntake = d && {team:d.team, domain:d.domain, intake:d.intake}; S.thDuet = d && d.duet; S.thSlack = TSLACK.parse(d, TALKHUB.table().order) || null; if (S.thSlack || S.thDuet) softRender(); }, function () { S.thSlack = null; });
  }

  /* ---------- 처음 열 일 고르기 ----------
     주소의 일 › 이 창에서 고른 일 › 이 기기에서 마지막에 고른 일 › (프로젝트 주소면 그 프로젝트의 열린 일) › 최근 대화가 있는 열린 일 › 진행 중인 일.
     「최근 대화」는 열린 일 몇 개(내 확인 · 직접 · 진행 · 다음 순 6개)의 실제 대화 문서를 한 번 읽어 마지막 말 시각으로 고른다 — 짐작하지 않는다. */
  var TH_RANK = { mine: 0, direct: 1, doing: 2, todo: 3 };
  function thAllRows(B) { var L = []; B.projects.forEach(function (P) { P.kinds.forEach(function (K) { L = L.concat(K.rows); }); }); return L; }
  function thOpenRows(B) { return thAllRows(B).filter(function (r) { return TH_RANK[r.state.main] != null; }).sort(function (a, b) { return TH_RANK[a.state.main] - TH_RANK[b.state.main] || (b.src === "task") - (a.src === "task"); }); }
  function thLatestKick(B) {
    if (S.thLatest !== undefined) return;
    if (!S.db || !window.BRAINY || !window.BRAINY.fetch || typeof TTR === "undefined") { S.thLatest = ""; return; }
    if (!S.pw) { if (S.pwErr) S.thLatest = ""; else pwLoad(); return; }
    var C = thOpenRows(B).filter(function (r) { return r.src === "task" && pwByName(r.key); }).slice(0, 6);
    if (!C.length) { S.thLatest = ""; return; }
    S.thLatest = null;
    var fin = function (wk) { if (S.thLatest !== null) return; S.thLatest = wk || ""; softRender(); };
    setTimeout(function () { fin(""); }, 6000);
    Promise.all(C.map(function (r) {
      return window.BRAINY.fetch(TTR.doc(pwByName(r.key))).then(function (d) {
        var T = d && Array.isArray(d.turns) ? d.turns : [], z = T[T.length - 1];
        if (typeof FBV === "object") FBV.see(TTR.doc(pwByName(r.key)), d, { wk: r.wk, proj: r.proj, kind: r.kindId });   /* 📌 이미 읽은 문서만 기준 색인에(home-feedback-view.js) — 새로 읽지 않음 */
        return { r: r, at: T.length ? Date.parse((z && z.at) || d.at || "") || 0 : 0 };
      }, function () { return { r: r, at: 0 }; });
    })).then(function (L) { var b = L.filter(function (x) { return x.at > 0; }).sort(function (x, y) { return y.at - x.at; })[0]; fin(b ? b.r.wk : ""); });
  }
  function thPick(B, R) {
    var idx = thIdx(B), got = function (r, why) { S.thSel = r.wk; return { r: r, why: why }; };
    if (R.bad) return { miss: true };
    if (R.wk) return idx[R.wk] ? got(idx[R.wk], "id") : { miss: true };
    if (R.skill) return { room: R.kind };
    if (R.proj) return thProjFind(B, R.proj) ? { proj: R.proj, kind: TALKHUB.isKind(R.kind) ? R.kind : "" } : { pmiss: R.proj };   /* 프로젝트 방 — 태스크를 대신 고르지 않는다 */
    if (S.thSel && idx[S.thSel]) return { r: idx[S.thSel], why: S.thWhy || "sel" };
    var last = thLsGet("brainy-th-last", ""); if (last && idx[last]) { S.thWhy = "last"; return got(idx[last], "last"); }
    if (S.thLatest === undefined) thLatestKick(B);
    if (S.thLatest === undefined || S.thLatest === null) return { pending: true };
    if (S.thLatest && idx[S.thLatest]) { S.thWhy = "latest"; return got(idx[S.thLatest], "latest"); }
    var f = thOpenRows(B)[0]; if (f) { S.thWhy = "first"; return got(f, "first"); }
    return { none: true };
  }
  var TH_WHY = { id: "주소로 연 일", sel: "고른 일", last: "마지막에 고른 일", latest: "가장 최근 대화가 있는 열린 일", proj: "이 프로젝트의 열린 일", first: "먼저 볼 열린 일" };
  /* 고르기 — 마지막에 고른 일 · 최근 이은 일(6개)만 이 기기에 */
  function thRemember(wk) {
    if (!TH_WK.test(wk)) return;
    thLsPut("brainy-th-last", wk);
    var L = (thLsGet("brainy-th-recent", []) || []).filter(function (x) { return x !== wk && TH_WK.test(x); }); L.unshift(wk); thLsPut("brainy-th-recent", L.slice(0, 6));
  }

  /* ---------- 왼쪽 목록 — 전문방 › 프로젝트 › 태스크 ---------- */
  var TH_FILTERS = [["open", "열린 일"], ["mine", "내 확인"], ["direct", "직접"], ["doing", "진행"], ["todo", "다음"], ["wait", "기다림"], ["hold", "보류"], ["done", "끝"], ["all", "전체"]];
  function thChips(c) {
    return '<div class="th-chips" role="group" aria-label="상태로 거르기">' + TH_FILTERS.map(function (f) {
      return '<button type="button" class="chip th-f th-f-' + f[0] + '" data-act="thf" data-f="' + f[0] + '" aria-pressed="' + (S.thF === f[0]) + '">' + f[1] + ' <b class="num">' + (c[f[0]] || 0) + "</b></button>";
    }).join("") + "</div>";
  }
  function thPill(r) { return '<span class="th-st th-st-' + r.state.main + '">' + esc(r.state.label) + "</span>"; }
  function thRowBtn(r, also, cls, short) {   /* short: 프로젝트 아래 목록 — 목적지 줄에서 프로젝트는 뺀다 */
    var R0 = thRoute() || {}, on = S.thSel === r.wk && !R0.skill && !R0.proj, b = [];
    if (r.state.mine) b.push('<span class="th-b warn" title="내 확인 ' + r.state.mine + '">✋' + r.state.mine + "</span>");
    else if (r.state.direct && r.state.main !== "direct") b.push('<span class="th-b" title="직접 몫">🙋</span>');
    return '<button type="button" class="' + (cls || "th-row") + " th-" + r.state.main + (also ? " th-also" : "") + (on ? " on" : "") + '" data-act="thsel" data-wk="' + esc(r.wk) + '" data-k="' + esc(r.key) + '"' + (on ? ' aria-current="true"' : "") +
      ' title="' + esc(noT(r.title) + " — " + r.state.label + (also ? " · 주 방은 " + TALKHUB.kindInfo(r.kindId).label : "") + " · 열리는 곳: " + thDestText(thDest(r))) + '"><span class="th-dot" aria-hidden="true"></span>' + (also ? '<span class="th-al" aria-hidden="true">↪</span>' : "") + '<span class="th-t">' + esc(thDisp(r)) + "</span>" +
      '<span class="th-rs">' + b.join("") + '<span class="th-sl">' + esc(r.state.label) + "</span></span>" + thDestHtml(r, { short: !!short, lb: "→" }) + "</button>";
  }
  function thFiltered(B) { return B; }   /* 예전엔 프로젝트 주소면 그 프로젝트만 — 이제 목록은 늘 모든 프로젝트(주소의 프로젝트는 펼침 · 오른쪽 프로젝트 방) */
  function thRecentHtml(B) {
    var idx = thIdx(B), L = (thLsGet("brainy-th-recent", []) || []).filter(function (w) { return idx[w]; }).slice(0, 5);
    if (!L.length) return "";
    return '<div class="th-recent"><p class="th-sec">🕘 최근 이은 일</p>' + L.map(function (w) { return thRowBtn(idx[w], false, "th-rc"); }).join("") + "</div>";
  }
  /* ---------- 프로젝트가 맨 위 — 정본 프로젝트 차례(projTree) 그대로 · 단독 · 미분류는 뒤 ---------- */
  function thNames() { try { return projTree().map(function (x) { return { name: x.p.name, arch: !!x.a, depth: x.d || 0 }; }); } catch (e) { return []; } }
  function thIsSolo(n) { return (typeof isSoloG === "function" && isSoloG(n)) || n === "단독 태스크"; }
  function thProjs(V, B) { return TALKHUB.projects(V, B, thNames(), thIsSolo); }
  function thProjFind(B, name) { var k = TALKHUB.nfc(name); return thProjs(TALKHUB.view(B, "all", ""), B).filter(function (x) { return TALKHUB.nfc(x.name) === k; })[0] || null; }
  function thPLabel(Pn) { return Pn.solo && typeof grpLabel === "function" ? grpLabel(Pn.name) : Pn.name; }
  function thPIcon(Pn) { return Pn.solo ? "📎 " : Pn.misc ? "❓ " : Pn.arch ? "🗄 " : "📁 "; }
  var TH_PST = { hold: "보류", done: "끝", empty: "일 없음" };
  function thPState(Pn) { return Pn.arch ? "보관" : Pn.solo ? "프로젝트 밖" : Pn.misc ? "미분류" : TH_PST[Pn.state] || ""; }
  function thPLink(Pn, on) {
    var st = thPState(Pn);
    return '<a class="th-ek th-pe' + (on ? " on" : "") + '" id="th-p-' + tid(TALKHUB.nfc(Pn.name)) + '" href="' + esc(thHref(Pn.name)) + '"' + (on ? ' aria-current="true"' : "") + ' title="' + esc(thPLabel(Pn) + " — 프로젝트 방" + (st ? " · " + st : "")) + '">' + thPIcon(Pn) + esc(thPLabel(Pn)) + (st ? ' <span class="small muted">' + esc(st) + "</span>" : "") + "</a>";
  }
  function thListHtml() {
    var B = thBuild(), R = thRoute() || {}, q = S.thQ, f = S.thF, V = TALKHUB.view(B, f, q), busy = !!(q || (f !== "open" && f !== "all"));
    var sel = S.thSel && !R.proj && !R.skill && thIdx(B)[S.thSel], PL = thProjs(V, B), rp = R.proj ? TALKHUB.nfc(R.proj) : "", selG = sel ? TALKHUB.nfc(sel.group || "단독 태스크") : "";
    if (!V.projects.length && (q || busy)) {
      var why = q ? "「" + esc(q) + "」가 들어간 일이 없어요" + (f !== "open" && f !== "all" ? " (" + esc(TALKHUB.STATE[f] || f) + "만 보는 중)" : "") : "이 상태인 일이 없어요";
      return '<p class="notice" role="status">' + why + ' — <button type="button" class="btn quiet" data-act="thf" data-f="open" data-clear="1">거르기 · 찾기 풀기</button></p>';
    }
    var h = '<p class="th-sec">프로젝트</p>', rest = [], empty = [];
    h += PL.map(function (Pn) {
      var key = TALKHUB.nfc(Pn.name);
      if (!Pn.kinds.length) { if (!busy) (Pn.state === "empty" && !Pn.solo && !Pn.misc ? empty : rest).push(Pn); return ""; }   /* 거른 뒤 보일 일이 없는 프로젝트는 아래 링크로 — 길은 남긴다 */
      var open = busy || key === rp || key === selG, mine = 0;
      Pn.kinds.forEach(function (K) { K.rows.forEach(function (r) { if (r.state.mine) mine++; }); });
      var here = key === rp || key === selG;   /* 고른 일 · 주소의 프로젝트 — 접혀 있어도 소속이 보이게 */
      var hd = '<span class="th-k">' + thPIcon(Pn) + esc(thPLabel(Pn)) + "</span>" + (here ? '<span class="pill accent th-here" title="' + (key === rp ? "지금 연 프로젝트" : "고른 일이 이 프로젝트 소속") + '">' + (key === rp ? "여기" : "고른 일") + "</span>" : "") + (mine ? '<span class="pill warn">✋ ' + mine + "</span>" : "") + '<span class="pill">' + Pn.shown + "</span>";
      var body = '<a class="th-plink' + (key === rp && !R.kind ? " on" : "") + '" href="' + esc(thHref(Pn.name)) + '">' + (Pn.solo || Pn.misc ? "🗂 이 묶음 한눈에 →" : "🗂 프로젝트 방 — 대화 · 전략 · 새 일 →") + "</a>" +
        Pn.kinds.map(function (K) {
          return '<div class="th-pk"><a class="th-pkn' + (key === rp && R.kind === K.id ? " on" : "") + '" href="' + esc(thHref(Pn.name, K.id)) + '" title="' + esc(thPLabel(Pn) + " 안의 " + K.label + " 방") + '">' + K.icon + " " + esc(K.label) + ' <span class="muted">· ' + K.rows.length + "</span></a>" +
            K.rows.map(function (r) { return thRowBtn(r, false, "", true); }).join("") + K.also.map(function (r) { return thRowBtn(r, true); }).join("") + "</div>";
        }).join("");
      return '<div class="th-pg' + (here ? " th-pg-on" : "") + '" id="th-p-' + tid(key) + '">' + foldHtml("th:p:" + key, hd, body, { flat: true, open: open, cls: "th-proj" }) + "</div>";
    }).join("");
    if (rest.length) h += foldHtml("th:p:~rest", "보류 · 끝 · 보관 · 프로젝트 밖 · " + rest.length, '<div class="th-empties">' + rest.map(function (Pn) { return thPLink(Pn, TALKHUB.nfc(Pn.name) === rp); }).join("") + "</div>",
      { flat: true, open: rest.some(function (Pn) { return TALKHUB.nfc(Pn.name) === rp; }), cls: "th-prest" });
    if (empty.length) h += '<p class="th-sec">아직 일이 없는 프로젝트 · ' + empty.length + '</p><div class="th-empties">' + empty.map(function (Pn) { return thPLink(Pn, TALKHUB.nfc(Pn.name) === rp); }).join("") + "</div>";
    if (!busy) {   /* 전문방 바로가기 — 스킬 단위로만 시작하고 싶을 때(모든 프로젝트의 그 방) */
      var RM = TALKHUB.rooms(V, B);
      h += '<p class="th-sec">전문방 바로가기 · 스킬 단위로 시작</p><div class="th-empties th-skills">' + RM.map(function (K) {
        return '<a class="th-ek' + ((R.skill && R.kind === K.id) ? " on" : "") + '" id="th-k-' + tid(K.id) + '" href="' + esc(thSkillHref(K.id)) + '" title="' + esc(K.label + " — 모든 프로젝트의 이 방 · 사용법 · 스킬 · 새 일 /log 제안") + '">' + K.icon + " " + esc(K.label) + (K.n ? ' <b class="num">' + K.n + "</b>" : "") + "</a>";
      }).join("") + "</div>";
    }
    return h;
  }
  /* ✋ 승인 · 막힘 — 보류 · 끝 빼고, 결재는 기존 결재 한 장으로만 */
  function thBoxHtml() {
    var B = thBuild(), L = TALKHUB.inbox(B, S.thQ);
    var h = '<p class="small muted th-boxh">보류 · 끝은 빼요. 승인은 결재 한 장에서만 — 여기서는 열기만 해요.' + (S.thQ ? " 「" + esc(S.thQ) + "」로 찾는 중." : "") + "</p>";
    if (!L.length) return h + '<p class="notice" role="status">' + (S.thQ ? "찾는 말에 맞는 승인 · 막힘이 없어요" : "지금 승인 · 막힘이 없어요") + "</p>";
    return h + '<ul class="th-bl">' + L.map(function (x) {
      var r = x.r, t = r.src === "task" ? taskByKey(r.key) : null, rv = t ? thReview(r, t) : null, go = [];
      if (x.ok.length) go.push('<a class="btn" href="' + esc(opsHref(x.ok[0].id)) + '">✋ 결재 한 장 열기 →</a>');
      else go.push('<a class="btn" href="' + esc(opsHref(x.block[0].id)) + '">⛔ 업무 자세히 →</a>');
      go.push('<button type="button" class="btn quiet" data-act="thsel" data-wk="' + esc(r.wk) + '">💬 대화</button>');
      if (rv && rv.href) go.push('<a class="btn quiet" href="' + esc(rv.href) + '" title="보기만 — 승인 아님">👀 ' + esc(rv.label) + "</a>");
      if (r.kindId === "practice") go.push('<button type="button" class="btn quiet" data-act="thboxlog" data-wk="' + esc(r.wk) + '" title="실습에서 온 일 — 새 일은 /log 제안까지만">📋 /log 제안 복사</button>');
      return '<li class="th-bi"><div class="th-bt">' + (x.ok.length ? '<span class="pill warn">✋ 승인 ' + x.ok.length + "</span>" : "") + (x.block.length ? '<span class="pill">⛔ 막힘 ' + x.block.length + "</span>" : "") +
        '<code class="th-wk">' + esc(r.wk) + "</code> <b>" + esc(noT(r.title)) + '</b>' + thDestHtml(r, {lb:"→"}) + "</div>" +
        '<div class="row th-go">' + go.join("") + "</div></li>";
    }).join("") + "</ul>";
  }
  function thNewHtml() {
    var q = String(S.thQ || "").trim(); if (!q || TH_WK.test(q)) return "";
    var mw = /\bwk-[0-9a-f]{8}\b/.exec(q), hit = mw && thIdx(thBuild())[mw[0]];   /* 제안 글에 일 번호가 있으면 그 일로 이어 가기 — 새 일을 만들지 않음 */
    if (hit) return '<div class="th-new th-cont"><p class="small">이 글에 있는 일 번호 <code>' + esc(mw[0]) + '</code> 의 일이 있어요 — 새로 만들지 말고 이어 가요.</p><button type="button" class="btn primary" data-act="thsel" data-wk="' + esc(mw[0]) + '">🔗 「' + esc(noT(hit.title)) + '」 이어 가기 →</button></div>';
    var kd = TALKHUB.kindInfo(TALKHUB.kindOf({ title: q }).id);
    var d = S.thLog && S.thLog.q === q ? S.thLog.text : TALKHUB.logDraft({ text: q, proj: (thRoute() || {}).proj || "", kindLabel: kd.label, skills: kd.skills, from: "Brainy 홈 업무 대화 찾기" });
    return '<details class="th-new"' + (S.thLog && S.thLog.q === q ? " open" : "") + '><summary>새 일이에요? — 목록에 있으면 그 줄을 눌러 이어 가고, 없으면 /log 제안</summary>' +
      '<p class="small muted">여기서는 태스크를 만들지 않아요. 글을 고친 뒤 복사해 Brainy 대화나 Claude에 붙여 넣으면 /log 관문이 묻고 넣어요.</p>' +
      '<textarea id="th-log" data-ime="1" rows="6" aria-label="/log 제안 글">' + esc(d) + '</textarea><div class="row end"><button type="button" class="btn" data-act="thlogcopy">📋 /log 제안 복사</button></div><p class="small" id="th-log-msg" role="status"></p></details>';
  }
  /* 왼쪽 — 「내 일」 첫 화면: ＋ 새 일 · 셈 기준 · 지금 할 일 한 건 · 다음 급한 일 · 접힌 최근 · 보류 · 끝 · 찾기 · 프로젝트 */
  function thSideHtml(B, c) {
    var tasks = thRows().filter(function (r) { return r.src === "task"; }).length, opsOnly = B.total - tasks, nb = TALKHUB.inbox(B, S.thQ).length, busy = !!(S.thQ || (S.thF !== "open" && S.thF !== "all"));
    var find = '<div class="th-search"><input id="th-q" data-ime="1" type="search" placeholder="일 · 번호(wk-…) · 프로젝트 · 전문방 찾기" aria-label="내 일 찾기" autocomplete="off" value="' + esc(S.thQ) + '"></div>' +
      '<div class="th-tools"><button type="button" class="chip th-boxb" data-act="thbox" aria-pressed="' + S.thBox + '">✋ 승인 · 막힘 <b class="num">' + nb + "</b></button></div>" +
      (S.thBox ? "" : thChips(c)) + '<div id="th-new">' + (S.thBox ? "" : thNewHtml()) + "</div>" + '<div id="th-box"' + (S.thBox ? "" : " hidden") + ">" + (S.thBox ? thBoxHtml() : "") + "</div>";
    return '<aside class="th-side" id="th-side" aria-label="내 일">' +
      '<div class="th-sh"><h2 class="th-h">내 일</h2><button type="button" class="btn primary th-newb" data-act="thnew" aria-expanded="' + !!S.thNewOpen + '" aria-controls="th-newp">＋ 새 일</button>' +
      '<button type="button" class="btn quiet th-toroom" data-act="thpane" data-v="room">대화로 →</button></div>' +
      (S.thNewOpen ? thNewPanel() : "") +
      '<div class="th-scroll" id="th-scroll">' + (busy || S.thBox ? "" : thHomeHtml(B)) +
      (busy || S.thBox ? "" : INTAKE.html(S.thIntake, {ios: TSLACK.isIOS(navigator)})) +
      '<a class="btn quiet th-ad-review" href="../ad/#review">광고 실습 · 내 검수</a><a class="btn quiet" href="../versions/#home">앱 버전 기록</a>' +
      foldHtml(busy || S.thBox ? "th:findq" : "th:find", "🔎 찾기 · 거르기 · ✋ 승인 · 막힘", find, { flat: true, open: busy || S.thBox, cls: "th-find" }) +
      (S.thBox ? "" : foldHtml(busy ? "th:projq" : "th:proj", "📁 프로젝트 · 전문방", '<div id="th-list">' + thListHtml() + "</div>", { flat: true, open: busy || !!((thRoute() || {}).proj || (thRoute() || {}).skill), cls: "th-projf" })) + "</div>" +
      '<p class="small muted th-sum">모두 ' + B.total + "개 — 태스크 " + tasks + (opsOnly ? " + 업무판에만 " + opsOnly : "") + " · 👀 보기는 승인이 아니에요.</p>" +
      "</aside>";
  }

  /* ---------- 🎯 지금 할 일 — 업무 탭 첫 화면 목록 맨 위 (2026-12-29 업무 대화 + 업무진행 합침) ----------
     오늘 할 일(오늘 목록에서 태스크와 이은 줄) · 진행 중 · 검수할 일(✋ 내 확인)을 한 줄 탭으로 바꿔 보며 고르면 바로 그 일의 원래 대화.
     목록은 기록 그대로 — 오늘 목록 · 태스크 상태 · 업무판 결재만 읽는다(새로 담거나 바꾸지 않는다). 태스크와 잇지 않은 오늘 할 일은 수만 보이고 오늘 할 일 칸으로 */
  function thDayPend() {
    if (typeof dayItems !== "function") return [];
    var H = typeof dayHeldMap === "function" ? dayHeldMap() : {};
    return dayItems().filter(function (x) { return x && !H[x.id] && x.state !== "done" && x.state !== "later"; });
  }
  /* 이 태스크의 오늘 할 일 줄(끝 · 미룸 · 보류 아님) — 없으면 null */
  function thDayOf(key) { var L = thDayPend().filter(function (x) { return x.task === key; }); return L[0] || null; }
  /* 열린 일 + 오늘 할 일 상태 — TGUIDE.rank 에 넘길 꼴. 오늘 줄은 기록 그대로(담거나 바꾸지 않음) */
  function thHomeRows(B) {
    var D = {}, seen = {}, free = 0, idx = {};
    thAllRows(B).forEach(function (r) { if (r.src === "task" && !idx[r.key]) idx[r.key] = r; });
    thDayPend().forEach(function (x) { if (x.task && idx[x.task]) { if (D[x.task] !== "doing") D[x.task] = x.state === "doing" ? "doing" : "todo"; } else free++; });
    var L = thAllRows(B).filter(function (r) { if (seen[r.wk]) return false; seen[r.wk] = 1; return true; })
      .map(function (r) { return { wk: r.wk, title: r.title, state: r.state, day: r.src === "task" ? D[r.key] || "" : "", row: r }; });
    return { rows: L, free: free };
  }
  function thNowCounts() { try { var H = thHomeRows(thBuild()), C = TGUIDE.counts(H.rows); return { mine: C.mine, doing: C.doing, today: H.rows.filter(function (x) { return x.day; }).length }; } catch (e) { return null; } }
  function thMineOp(r) { var m = (r.ops || []).filter(function (o) { return o.lane === "decide"; })[0]; return m ? m.id : ""; }
  function thHomeHtml(B) {
    var H = thHomeRows(B), RK = TGUIDE.rank(H.rows), C = TGUIDE.counts(H.rows);
    var h = '<div class="th-home" id="th-home"><div class="th-cnt" id="th-cnt" role="group" aria-label="내 일 셈">' +
      '<button type="button" class="chip th-cm' + (C.mine ? " warn" : "") + '" data-act="thf" data-f="mine" title="내 확인만 보기">✋ 내 확인 <b class="num">' + C.mine + "</b></button>" +
      '<button type="button" class="chip th-cd" data-act="thf" data-f="doing" title="진행 중만 보기">▶ 진행 중 <b class="num">' + C.doing + "</b></button>" +
      '<span class="small muted th-rule">' + esc(TGUIDE.COUNT_RULE) + "</span></div>";
    if (!RK.length) h += '<p class="notice th-nowc" id="th-nowc" role="status">지금 열린 일이 없어요 — 「＋ 새 일」로 시작해요.</p>';
    else {
      var x = RK[0], r = x.row || x.r.row || x.r, K = TALKHUB.kindInfo(TALKHUB.kindOf(r).id), op = x.tier === "mine" ? thMineOp(r) : "";
      var big = op ? '<a class="btn primary th-gbig th-nowgo th-ok" href="' + esc(opsHref(op)) + '">' + esc(TGUIDE.verb("mine")) + "</a>"
        : '<button type="button" class="btn primary th-gbig th-nowgo" data-act="thsel" data-wk="' + esc(r.wk) + '">' + esc(TGUIDE.verb(x.tier, K.label)) + "</button>";
      h += '<section class="th-nowc" id="th-nowc" aria-label="지금 할 일"><p class="th-sec">지금 할 일</p><p class="th-nowt"><b>' + esc(thDisp(r)) + '</b></p><p class="small th-nowy">' + esc(x.why) + "</p>" + thDestHtml(r, { tag: "p", lb: op ? "💬 대화는" : "→ 열리는 곳" }) + big +
        (op ? '<button type="button" class="btn quiet th-nowc2" data-act="thsel" data-wk="' + esc(r.wk) + '">💬 대화 먼저 보기</button>' : "") + "</section>";
      var nx = RK.slice(1, 4);
      if (nx.length) h += '<div class="th-next" id="th-next"><p class="th-sec">다음 급한 일</p>' + nx.map(function (y) { return thRowBtn(y.r.row || y.r, false, "th-row th-nextr"); }).join("") + "</div>";
    }
    h += thLoopHtml(B);   /* 🔁 반복 검수 묶음 — 지금 할 일 · 다음 급한 일 아래(폰 첫 화면 위쪽은 그대로) · review-loop.js */
    if (H.free) h += '<a class="small th-nowf" href="#today/run" data-act="secsub" data-h="#today/run">태스크와 잇지 않은 오늘 할 일 ' + H.free + "개 — ▶ 오늘 할 일에서 →</a>";
    var all = thAllRows(B), hold = all.filter(function (r) { return r.state.main === "hold"; }), done = all.filter(function (r) { return r.state.main === "done"; });
    var rc = thRecentHtml(B);
    if (rc) h += foldHtml("th:recent", "🕘 최근 이은 일", rc, { flat: true, cls: "th-f1" });
    h += foldHtml("th:hold", "⏸ 보류 · " + hold.length, hold.length ? '<p class="small muted">다시 시작할 조건은 일을 고르면 보여요 — 상태는 작업실 그 태스크에서 바꿔요.</p>' + hold.map(function (r) { return thRowBtn(r); }).join("") : '<p class="small muted">보류한 일이 없어요</p>', { flat: true, cls: "th-f1" });
    h += foldHtml("th:done", "✓ 끝 · " + done.length, done.length ? done.slice(0, 20).map(function (r) { return thRowBtn(r); }).join("") + (done.length > 20 ? '<p class="small muted">더 있으면 「🔎 찾기」에서 「끝」으로 봐요</p>' : "") : '<p class="small muted">끝낸 일이 없어요</p>', { flat: true, cls: "th-f1" });
    return h + "</div>";
  }
  /* 🔁 반복 검수 묶음 (2026-12-29) — 계산 · 글은 review-loop.js(RLOOP). 여기는 재료만 넘긴다: 화면과 같은 줄(thAllRows) · 업무판 항목(id 로만) · 검수 자리(thReview).
     새 문서 · 로그 · 보내기 없음 — 업무판 · 태스크가 바뀌어 다시 그릴 때 저절로 새로 셈(같은 재료면 지난 셈 그대로) */
  var thLoopM = { B: null, ops: null, G: null };
  function thLoops(B) {
    if (typeof RLOOP === "undefined") return [];
    if (thLoopM.B === B && thLoopM.ops === S.ops) return thLoopM.G;
    var by = {}; ((S.ops && S.ops.ok && S.ops.items) || []).forEach(function (x) { by[x.id] = x; });
    var G = RLOOP.groups(thAllRows(B), { item: function (id) { return by[id] || null; },
      review: function (r) { var t = r.src === "task" ? taskByKey(r.key) : null, v = t ? thReview(r, t) : null; return v && v.label || ""; } });
    thLoopM = { B: B, ops: S.ops, G: G };
    return G;
  }
  function thLoopHtml(B) {
    try { return RLOOP.html(thLoops(B), { esc: esc, noT: noT, opsHref: opsHref, fold: foldHtml, decideOf: thMineOp, destination: thDestHtml, rowBtn: function (r) { return thRowBtn(r, false, "th-row th-lpr"); } }); }
    catch (e) { return ""; }   /* 묶음을 못 그려도 내 일 첫 화면은 그대로 */
  }
  /* ＋ 새 일 — 비슷한 기존 일 먼저(합치지 않음) · 새 일은 지금 대화와 따로인 /log 제안(만들거나 대화 칸에 쓰지 않음) */
  function thNewSim(q) {
    q = String(q || "").trim();
    if (!q) return '<p class="small muted">한 줄로 쓰면 비슷한 기존 일을 먼저 보여 줘요.</p>';
    var L = TGUIDE.similar(q, thAllRows(thBuild()), 5);
    return L.length ? '<p class="small"><b>비슷한 기존 일 ' + L.length + "</b> — 같은 일이면 그 대화로 이어 가요(자동으로 합치지 않아요)</p>" + L.map(function (r) { return thRowBtn(r, false, "th-row th-simr"); }).join("")
      : '<p class="small muted">비슷한 기존 일이 없어요 — 아래 제안 글로 새 일을 올려요.</p>';
  }
  function thNewDraft(q) {
    var kd = TALKHUB.kindInfo(TALKHUB.kindOf({ title: q || "" }).id);
    return TALKHUB.logDraft({ text: String(q || "").trim() || "(무엇을 할지 한 줄로)", proj: (thRoute() || {}).proj || "", kindLabel: kd.label, skills: kd.skills, from: "Brainy 홈 내 일 · ＋ 새 일 (지금 대화와 따로인 독립 제안)" });
  }
  function thNewPanel() {
    var d = S.thND != null ? S.thND : thNewDraft(S.thNQ);
    return '<section class="th-newp" id="th-newp" aria-label="새 일 제안"><label class="th-nl" for="th-nq">무엇을 할 일인가요?</label>' +
      '<input id="th-nq" data-ime="1" type="text" autocomplete="off" placeholder="예: 다음 주 광고 소재 세 개" value="' + esc(S.thNQ || "") + '">' +
      '<div id="th-nsim">' + thNewSim(S.thNQ) + "</div>" +
      '<details class="th-ndd"><summary>📋 새 일 /log 제안 글</summary><p class="small muted">새 일은 지금 대화와 따로인 제안이에요 — 여기서 만들거나 대화 칸에 쓰지 않아요. 복사해 붙이면 /log 관문이 확인을 물어요.</p>' +
      '<textarea id="th-nd" data-ime="1" rows="6" aria-label="새 일 /log 제안 글">' + esc(d) + '</textarea><div class="row end"><button type="button" class="btn" data-act="thncopy">📋 /log 제안 복사</button></div><p class="small" id="th-nd-msg" role="status"></p></details></section>';
  }
  /* 다른 칸(오늘 할 일 · 맡긴 업무)에서 같은 일의 대화로 — 그 태스크 줄이 하나로 정해질 때만 */
  function thWkOfKey(key) { var r = thRows().filter(function (x) { return x.src === "task" && x.key === key; })[0]; return r ? r.wk : ""; }
  function thWkOfName(name) { var k = nfKey(name), L = thRows().filter(function (x) { return x.src === "task" && nfKey(x.title) === k; }); return L.length === 1 ? L[0].wk : ""; }
  function thTalkLink(wk, from, label, cls) {
    if (!TH_WK.test(wk || "")) return "";
    var r = thDestOfWk(wk), dt = thDestText(thDest(r));   /* 누르기 전에 「프로젝트 › 전문방 › 실제 열릴 대화」 — 단추 안 작은 줄(th-to) */
    return '<a class="btn quiet th-talkgo' + (cls ? " " + cls : "") + '" href="' + esc(thIdHref(wk)) + '" data-act="thfrom" data-from="' + esc(from || "") + '" title="' + esc("업무 탭 대화에서 이 일 — 같은 원래 대화" + (dt ? " · 열리는 곳: " + dt : "")) + '"' + (label ? "" : ' aria-label="' + esc("이 일 대화로" + (dt ? " — " + dt : "")) + '"') + ">" + (label || "💬") + (r ? thDestHtml(r, { cls: "th-to", lb: "→" }) : "") + "</a>";
  }

  /* ---------- 태스크 방 안내 — 주 행동 하나 · 대화 칸에 넣기 · 진행 상황(기록 기준) · 도움말(접힘) ----------
     글 · 기준은 talk-guide.js(TGUIDE · 분류표 값만). 넣기는 WT.fill(…, { append: true }) — 쓰던 글 뒤에 붙고 같은 글이면 다시 안 붙음 · 보내지 않음 */
  function thWide() { return !(window.matchMedia && matchMedia("(max-width: 899px)").matches); }
  function thWide3() { return !!(window.matchMedia && matchMedia("(min-width: 1200px)").matches); }   /* 컴퓨터 3단 — 안내가 오른쪽 칸에 펼쳐짐(home-talkhub.css) */
  function thGuideHtml(r, t, K, o) {
    if (typeof TGUIDE === "undefined") return thFlowHtml(K, false);
    var rv = o.rv, mineId = o.mineId, M = TGUIDE.main({ mine: r.state.mine, done: r.state.main === "done", reviewHref: rv && rv.href, hasRun: !!o.run });
    var big = "";
    if (M.id === "decide" && mineId) big = '<a class="btn primary th-gbig th-ok" href="' + esc(opsHref(mineId)) + '">' + esc(M.label) + "</a>";
    else if ((M.id === "review" || M.id === "see") && rv && rv.href) big = '<a class="btn primary th-gbig" href="' + esc(rv.href) + '" title="' + esc(thRvTitle(rv)) + '">' + esc(M.label) + " · " + esc(rv.label) + "</a>";
    else if (M.id === "write") big = '<button type="button" class="btn primary th-gbig" data-act="thfill" data-v="material">' + esc(M.label) + "</button>";
    /* 한 화면에 대화 칸까지 보이게 — 주 행동 + 넣기 칩 한 줄 · 오늘 할 일 · 진행 상황 · 도움말은 한 줄(진행 · 도움말은 접힘) */
    var h = '<section class="th-guide" aria-label="이 방에서 할 일">';
    h += '<div class="th-grow">' + big + '<span class="th-gfill" role="group" aria-label="대화 칸에 넣기 — 보내지 않아요">' +
      (M.id === "write" ? "" : '<button type="button" class="chip" data-act="thfill" data-v="material" title="대화 칸에 재료 틀 넣기 — 보내지 않아요">📎 재료 틀</button>') +
      '<button type="button" class="chip" data-act="thfill" data-v="example" title="대화 칸에 요청 예문 넣기 — 보내지 않아요">💡 요청 예문</button>' +
      (TGUIDE.FIX || []).filter(function (f) { return f.id === "revise"; }).map(function (f) {
        var sh = { revise: "🔧 수정", rule: "📏 기준 제안", skill: "🧰 스킬 제안" }[f.id];
        return '<button type="button" class="chip th-fix th-fix-' + f.id + '" data-act="thfill" data-v="' + f.id + '" title="' + esc(f.note + " — 대화 칸에 넣기만 · 보내지 않아요") + '"><span class="th-lw">' + esc(f.label) + '</span><span class="th-ln">' + esc(sh) + "</span></button>";
      }).join("") + '</span><span class="th-gq"><b>지금 할 것</b> <span class="small muted">' + esc(M.why) + "</span></span></div>";
    var row2 = [];
    /* 오늘 할 일 — 이 일의 오늘 줄(있으면 상태 · 시작 · 끝) 아니면 담기. 담기는 오늘 할 일의 「담기」와 같은 길(dayAddTask — 이미 있으면 안 담음) */
    if (t) {
      var w = S.db && !S.readOnly, dx = thDayOf(t.key), st = stLive(t);
      if (dx) row2.push('<span class="th-gday"><span class="pill' + (dx.state === "doing" ? " accent" : "") + '">📌 오늘 · ' + (dx.state === "doing" ? "하는 중" : "대기") + "</span>" +
        (dx.state !== "doing" ? '<button type="button" class="btn quiet" data-act="daystart" data-id="' + esc(dx.id) + '"' + (w ? "" : " disabled") + ">▶ 시작</button>" : "") +
        '<button type="button" class="btn quiet" data-act="daydone" data-id="' + esc(dx.id) + '"' + (w ? "" : " disabled") + ' title="오늘 할 일 목록의 이 줄만 끝으로 — 태스크 완료 · 결과 확정이 아니에요">✓ 오늘 줄 끝</button></span>');
      else if (st !== "done" && st !== "hold" && st !== "wait") row2.push('<span class="th-gday"><button type="button" class="btn quiet" data-act="daytk" data-k="' + esc(t.key) + '"' + (w && !(S.dayAdding && S.dayAdding[t.key]) ? "" : " disabled") + '><span>＋ 오늘<span class="th-lw"> 할 일</span>에 담기</span></button>' +
        (S.tkDayMsg && S.tkDayMsg.k === t.key ? '<span class="small' + (S.tkDayMsg.err ? " warn" : "") + '" role="status">' + esc(S.tkDayMsg.t) + "</span>" : "") + "</span>");
    }
    /* 진행 상황 — 기록 기준(근거가 없으면 「아직 없음」). 접힌 머리에도 결과 기록 · 검수 한 줄 */
    var SP = TGUIDE.steps({ stateLabel: r.state.label, wk: r.wk, run: o.run ? { d: o.run.d ? md(o.run.d) : "", tx: clip(noT(o.run.tx), 80) } : null, mine: r.state.mine, done: r.state.main === "done", reviewLabel: rv && rv.label, today: null });
    var sRun = SP.filter(function (x) { return x.id === "run"; })[0], sRv = SP.filter(function (x) { return x.id === "review"; })[0], w3 = thWide3() ? " open" : "";
    var T3s = TGUIDE.t3Stage({ sent: o.sent, run: o.run, mine: r.state.mine, done: r.state.main === "done" });   /* T3 — 요청 · 실행 · 완료를 따로 */
    SP.splice(2, 0, { id: "t3", label: "T3", value: T3s.label, src: T3s.note || "T3 초안 · 실행 기록 없음", warn: T3s.id === "asked" });
    var C0 = TGUIDE.checks(K), a0 = K.review && K.review.app ? appByKey(K.review.app) : null;
    var fixP = (TGUIDE.FIX || []).filter(function (f) { return f.id !== "revise"; }).map(function (f) { return '<button type="button" class="chip th-fix th-fix-' + f.id + '" data-act="thfill" data-v="' + f.id + '" title="' + esc(f.note + " — 대화 칸에 넣기만 · 보내지 않아요") + '">' + esc(f.label) + "</button>"; }).join("");
    row2.push('<details class="th-crit"' + w3 + '><summary>✅ <span class="th-lw">검수 기준</span><span class="th-ln">기준</span> <span class="small muted">· ' + esc(rv && rv.label ? rv.label : TGUIDE.reviewTx(K)) + '</span></summary><p class="small">이번 결과만 고치려면 「수정」을 눌러요. 다음에도 지킬 기준이면 기존 스킬 보완을 제안해요. 별도 절차가 필요할 때만 새 스킬을 검토해요.</p><ul class="th-chk">' + C0.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
      '<p class="small">결과 보는 곳 · ' + (rv && rv.href ? '<a href="' + esc(rv.href) + '">' + esc(rv.label) + "</a>" : a0 ? '<a href="' + esc(a0.url) + '"' + (tabsOk() ? ' target="_blank" rel="noopener"' : "") + ">" + esc((K.review && K.review.label) || a0.name) + "</a>" : esc(TGUIDE.reviewTx(K))) + ' <span class="muted">— 보기만 · 승인은 결재 한 장에서</span></p>' +
      '<p class="th-hsub">고치기 — 이번 건과 따로 <span class="small muted">· 이번 결과는 위 「🔧 수정」 · 아래는 제안으로만(정하기 전엔 적용 안 함)</span></p><div class="th-gfill th-fixp" role="group" aria-label="제안 넣기 — 보내지 않아요">' + fixP + "</div></details>");
    row2.push('<details class="th-prog"' + w3 + '><summary>📍 진행 <span class="small muted">· 결과 기록 ' + esc(sRun.ok ? "있음" : "아직 없음") + " · " + esc(sRv.value) + '</span></summary><ul class="th-steps">' + SP.map(function (x) {
      return '<li class="th-step th-step-' + x.id + (x.ok ? " ok" : "") + (x.warn ? " warn" : "") + '"><b>' + esc(x.label) + "</b> " + esc(x.value) + ' <span class="small muted">· ' + esc(x.src) + "</span></li>";
    }).join("") + "</ul></details>");
    /* 도움말 — 접힘. 실제 진행이 아니라 쓰는 법 · 참고 */
    var Vd = TGUIDE.videos(K.id), F = TGUIDE.fills(K), a = K.review && K.review.app ? appByKey(K.review.app) : null;
    row2.push('<details class="th-help"><summary>❓ <span class="th-lw">어떻게 진행하나요</span><span class="th-ln">도움말</span> <span class="small muted">· 영상</span></summary><p class="small muted th-hnote">도움말이에요 — 「📍 진행」과 달리 이 일의 기록이 아니에요.</p><ol class="th-fl">' +
      "<li><b>쓰기</b> " + esc(K.in || "이 일에 쓸 자료") + (K.how ? ' <span class="small muted">— ' + esc(K.how) + "</span>" : "") + "</li>" +
      "<li><b>스킬</b> " + (K.skills.length ? K.skills.map(function (x) { return "<code>" + esc(x) + "</code>"; }).join(" → ") : "정해진 스킬 없음") + "</li>" +
      "<li><b>결과</b> " + esc(K.out || "—") + "</li>" +
      "<li><b>검수 · 고치기</b> " + (rv && rv.href ? '<a href="' + esc(rv.href) + '">' + esc(rv.label) + "</a>" : a ? '<a href="' + esc(a.url) + '"' + (tabsOk() ? ' target="_blank" rel="noopener"' : "") + ">" + esc((K.review && K.review.label) || a.name) + "</a>" : esc(TGUIDE.reviewTx(K))) +
      ' <span class="small muted">— 고칠 점은 「🔧 이번 결과 수정」으로 이 대화에 · 앞으로의 기준 · 스킬은 「제안」으로 따로</span></li></ol>' +
      '<p class="th-hsub">🎬 영상으로 보기 <span class="small muted">· 다른 사람의 실제 화면 — Brainy 기능 아님 · 새 창</span></p><ul class="th-vids">' + Vd.map(function (v) {
        return '<li><a href="' + esc(v.href) + '" target="_blank" rel="noopener">' + esc(v.at + " " + v.label) + "</a>" + (v.fit ? ' <span class="pill accent">이 방</span>' : "") + "</li>";
      }).join("") + TGUIDE.PAGES.map(function (p) { return '<li><a href="' + esc(p.href) + '" target="_blank" rel="noopener">' + esc(p.label) + "</a></li>"; }).join("") + "</ul>" +
      '<p class="th-hsub">🧪 연습 한 건</p><p class="small">' + esc(F.practice) + '</p><div class="row"><button type="button" class="btn quiet" data-act="thfill" data-v="practice">연습 글 대화 칸에 넣기</button></div></details>');
    return h + '<div class="th-grow2">' + row2.join("") + "</div></section>";
  }
  function thFill(v) {
    var msg = document.getElementById("th-msg"), say = function (x) { if (msg) msg.textContent = x; };
    var room = document.getElementById("th-room"), ta = room && room.querySelector("#wt-in"), R = thIdx(thBuild())[S.thSel || ""];
    if (!R || typeof WT === "undefined" || typeof TGUIDE === "undefined") { say("이 일을 다시 골라 주세요."); return; }
    if (!ta || !WT.cur()) { say("대화 칸을 여는 중이에요 — 잠깐 뒤 다시 눌러 주세요(아무것도 안 넣었어요)."); return; }
    var work = thRelayWork(R), F = TGUIDE.fills(TALKHUB.kindInfo(work ? work.kindTo : TALKHUB.kindOf(R).id)), tx = F[v]; if (!tx) return;
    WT.fill(WT.cur(), tx, { append: true });
    say("넣었어요 — 쓰던 글 뒤에 붙였어요 · 보내기는 직접");
  }

  /* ---------- 오른쪽 — 고른 일의 원래 대화 / 전문방 안내 ---------- */
  function thFlowHtml(K, open) {
    var rv = K.review || {}, a = rv.app ? appByKey(rv.app) : null;
    return '<details class="th-flow"' + (open ? " open" : "") + '><summary><span class="th-fi">' + K.icon + " " + esc(K.label) + '</span><span class="small muted"> · 스킬 ' + esc(K.skills.join(" · ") || "정해진 스킬 없음") + "</span></summary>" +
      '<ol class="th-fl"><li><b>입력 재료</b> ' + esc(K.in || "—") + "</li><li><b>스킬</b> " + (K.skills.length ? K.skills.map(function (s) { return "<code>" + esc(s) + "</code>"; }).join(" ") : "없음") + "</li><li><b>결과</b> " + esc(K.out || "—") + "</li>" +
      "<li><b>사람이 검수</b> " + (a ? '<a href="' + esc(a.url) + '"' + (tabsOk() ? ' target="_blank" rel="noopener"' : "") + ">" + esc(rv.label || a.name) + "</a>" : esc(rv.label || "—")) + "</li></ol>" +
      (K.how ? '<p class="small">' + esc(K.how) + "</p>" : "") + (K.gate ? '<p class="small muted">지킬 선 · ' + esc(K.gate) + "</p>" : "") + "</details>";
  }
  function thSlackBtn(href, label, note, cls, level, single) {
    var nat = thSlIOS() && S.thSlack ? TSLACK.native(S.thSlack, href) : null;   /* 📱 아이폰 · 아이패드 — 아래 thSlackIOS. 바꿀 수 없는 주소면 예전 그대로 */
    if (nat) return thSlackIOS(nat, label, note, cls, level, single);
    return '<a class="btn th-slack' + (cls ? " " + cls : "") + '" href="' + esc(href) + '" target="_blank" rel="noopener"' + (level ? ' data-level="' + esc(level) + '"' : "") + ' title="' + esc((note ? note + " — " : "") + (level === "post" ? "이 일의 원글 — 번호 · 프로젝트 · 제목이 맞는 것만. " : level ? "이 일 원글이 아니라 방 링크예요. " : "") + "Slack 에서 열기만 해요(보내지 않아요)") + '">' + esc(label) + "</a>";
  }
  /* 📱 아이폰 · 아이패드(터치 맥 포함) Slack 단추 (2026-12-29 — 아이폰에서 누르면 방이 안 열림).
     새 창 · 비동기 · 타이머 없이 누르는 그 자리 앵커 하나로 연다:
     · 채널(방) — 큰 단추 = Slack 공식 앱 링크 slack://channel?team=&id= · 옆 「웹」 = 원래 app.slack.com 주소(앱이 없을 때 · 새 탭).
     · 이 일 원글 — 큰 단추 = 검증된 원글 주소(https://회사.slack.com/archives/…/p…) 그대로, 새 창 없이(전역 새 탭 처리가 붙인 target 을 뗌) ·
       옆 「앱 채널」 = 그 원글이 있는 채널을 앱에서 · 「주소 복사」 = 원글 주소만.
     어떤 주소도 지어내지 않는다 — TSLACK.native 가 설정에 등록된 팀 · 채널 · 원글로 확인한 것만. 맥 · 웹은 손대지 않음. */
  function thSlIOS() { try { return typeof TSLACK !== "undefined" && !!TSLACK.isIOS && TSLACK.isIOS(window.navigator); } catch (e) { return false; } }
  function thSlackIOS(n, label, note, cls, level, single) {
    var post = n.kind === "post", lv = level ? ' data-level="' + esc(level) + '"' : "";
    var tip = (note ? note + " — " : "") + (post ? "이 일의 원글 — 번호 · 프로젝트 · 제목이 맞는 것만. 이 창에서 원글 주소로 가요(Slack 앱이 있으면 앱으로). " : "Slack 앱에서 이 방을 바로 열어요. " + (level && level !== "post" ? "이 일 원글이 아니라 방 링크예요. " : "")) + "열기만 해요(보내지 않아요)";
    var main = '<a class="btn th-slack' + (cls ? " " + cls : "") + '" href="' + esc(post ? n.web : n.app) + '"' + (post ? " data-thsl-same" : "") + ' data-thsl="' + (post ? "post" : "app") + '"' + lv + ' title="' + esc(tip) + '">' + esc(label) + "</a>";
    if (single) return main;
    var alt = post
      ? '<a class="btn quiet th-slk-alt" href="' + esc(n.app) + '" data-thsl="app" title="Slack 앱에서 이 원글이 있는 채널을 열어요(글 하나는 원글 단추로)">앱 채널</a>' +
        '<button type="button" class="btn quiet th-slk-alt" data-thsl-copy="' + esc(n.web) + '" title="원글 주소만 복사해요 — 제목 · 대화는 안 실어요">주소 복사</button>'
      : '<a class="btn quiet th-slk-alt" href="' + esc(n.web) + '" target="_blank" rel="noopener" data-thsl="web" aria-label="' + esc(label + " 웹으로 열기") + '" title="Slack 앱이 없거나 안 열리면 웹으로 열어요">웹</a>';
    return '<span class="th-slk" data-kind="' + n.kind + '">' + main + alt + '<span class="small th-slk-msg" role="status"></span></span>';
  }
  /* 원글 주소 복사 — 다시 확인한 원글 주소만. 못 하면 주소를 보여 길게 눌러 복사 */
  function thSlCopy(b) {
    var u = b.getAttribute("data-thsl-copy") || "", n = S.thSlack && typeof TSLACK !== "undefined" ? TSLACK.native(S.thSlack, u) : null, m = b.parentNode && b.parentNode.querySelector(".th-slk-msg");
    var request = {};
    if (m) m.copyRequest = request;
    var say = function (ok) {
      if (!m || m.copyRequest !== request) return;
      m.textContent = ok === null ? "복사 중이에요. 늦어지면 아래 주소를 길게 누르세요." : ok ? "원글 주소를 복사했어요 — 주소만(제목 · 대화 없음)." : n ? "복사하지 못했어요 — 아래 주소를 길게 눌러 복사해요: " : "확인된 원글 주소가 아니라 복사하지 않았어요.";
      if (!ok && n) { var c = document.createElement("code"); c.textContent = n.web; m.appendChild(c); }
    };
    if (!n || n.kind !== "post") { n = null; say(false); return; }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { say(null); navigator.clipboard.writeText(n.web).then(function () { say(true); }, function () { say(false); }); return; } } catch (e) {}
    say(false);
  }
  /* 전역 새 탭 처리(home-tabs.js — 바깥 https 에 target=_blank)가 원글 링크에 붙인 새 창을 누름 직후 뗀다(기본 동작은 전달이 끝난 뒤라 뗀 값으로 열림) */
  (function () {
    if (typeof document === "undefined") return;
    var same = function (ev) { var a = ev.target && ev.target.closest && ev.target.closest("a[data-thsl-same]"); if (a) a.removeAttribute("target"); };
    document.addEventListener("click", same, true); window.addEventListener("click", same, false);
    document.addEventListener("click", function (ev) { var b = ev.target && ev.target.closest && ev.target.closest("[data-thsl-copy]"); if (!b) return; ev.preventDefault(); thSlCopy(b); });
  })();
  /* 링크 이름 — 원글(이 일)과 방(프로젝트 · 전문방 · 입구)을 섞어 부르지 않는다 */
  function thSlackLabel(x, K) {
    var kl = K ? K.label : "";
    if (x.level === "space") return "💬 Slack 소속 방 「" + ((x.space && x.space.label) || x.label || "") + "」";   /* 옛 threads(번호만) — 프로젝트 · 제목을 대조하지 않은 연결이라 「원글」이라 부르지 않는다 */
    return x.level === "post" ? (x.thread ? "💬 Slack 원글(이 일)" : "💬 Slack 원글 채널(이 일)") : x.level === "projRoom" ? "💬 Slack 프로젝트 「" + kl + "」 방" : x.level === "proj" ? "💬 Slack 프로젝트 방" : x.level === "room" ? "💬 Slack 「" + kl + "」 전문방" : "💬 Slack 업무 입구";
  }
  /* 다른 길(태스크 세부 · 결재 카드 · 업무 자세히 …)의 대화 칸에도 같은 Slack 링크 — 그 태스크 줄이 하나로 정해질 때만(같은 제목 · 다른 프로젝트면 안 붙임) */
  function thSlackHtml(name) {
    if (typeof TSLACK === "undefined" || !name) return "";
    thSlackLoad(); if (!S.thSlack) return "";
    var T = thRows().filter(function (x) { return x.src === "task"; }), r = T.filter(function (x) { return x.key === name; })[0];
    if (!r) { var nk = nfKey(name), L = T.filter(function (x) { return nfKey(x.title) === nk; }); r = L.length === 1 ? L[0] : null; }
    if (!r) return "";
    var K = TALKHUB.kindInfo(TALKHUB.kindOf(r).id), x = TSLACK.resolve(S.thSlack, { wk: r.wk, project: r.proj, title: r.title, kind: K.id }); if (!x) return "";
    var mid = "tt-sl-" + tid(r.wk);
    return '<div class="row tt-sl">' + thSlackBtn(x.href, thSlackLabel(x, K), x.note, "quiet", x.level) + '<a class="btn quiet" href="' + esc(thIdHref(r.wk)) + '" title="업무 대화에서 이 일 — 같은 원래 대화">💬 업무 대화에서</a>' +
      '<button type="button" class="btn quiet" data-act="thcopy" data-wk="' + esc(r.wk) + '" data-msg="' + mid + '" title="같은 일 번호와 이 일로 바로 오는 홈 주소만 — 제목 · 대화는 안 실어요">📋 번호 · 주소 복사</button><span class="small" id="' + mid + '" role="status"></span></div>';
  }
  /* 이 프로젝트의 지난 Brainy 프로젝트 대화(일 · 업무 대화 아님) — 가장 최근 하나. 이름은 NFC 로 맞추되 여는 이름은 그 대화에 적힌 그대로(openChat 이 같은 대화를 잇게) */
  function thProjThread(name) {
    var k = TALKHUB.nfc(name);
    return (S.threads || []).filter(function (x) { return x && x.project && TALKHUB.nfc(x.project) === k && !x.task && !x.ops && !x.team && (x.turns || []).length; })[0] || null;
  }
  function thRoomHome(kind) {
    var B = thBuild(), K = TALKHUB.kindInfo(kind), V = TALKHUB.view(B, "open", ""), RM = TALKHUB.rooms(V, B).filter(function (x) { return x.id === kind; })[0] || { projects: [], n: 0, all: 0 };
    var sl = S.thSlack && TSLACK.place(S.thSlack, "", kind), h = '<section class="th-main th-rhome" id="th-room" aria-label="' + esc(K.label) + ' 전문방">';
    h += '<div class="th-mh"><button type="button" class="btn quiet th-tolist" data-act="thpane" data-v="list">← 내 일</button><span class="th-crumb">전문방 바로가기 · 모든 프로젝트</span>' + "</div>";
    h += '<h2 class="th-tt">' + K.icon + " " + esc(K.label) + "</h2>" + thFlowHtml(K, true);
    if (sl) h += '<div class="row th-go">' + thSlackBtn(sl.href, sl.level === "room" ? "💬 Slack 「" + K.label + "」 전문방 열기" : "💬 Slack 업무 입구 열기", sl.note, "", sl.level) + "</div>";
    h += '<h3 class="th-h3">이 방의 열린 일 · ' + RM.n + (RM.all > RM.n ? ' <span class="small muted">(보류 · 끝 ' + (RM.all - RM.n) + "개는 왼쪽 칩에서)</span>" : "") + "</h3>";
    h += RM.n ? '<div class="th-rlist">' + RM.projects.map(function (P) { return '<p class="th-pn"><a href="' + esc(thHref(P.name, kind)) + '" title="이 프로젝트 안의 ' + esc(K.label) + ' 방">' + (thIsSolo(P.name) ? "📎 " : "📁 ") + esc(thIsSolo(P.name) && typeof grpLabel === "function" ? grpLabel(P.name) : P.name) + "</a></p>" + P.rows.map(function (r) { return thRowBtn(r, false, "th-row th-big"); }).join(""); }).join("") + "</div>"
      : '<p class="notice" role="status">아직 이 방에 열린 일이 없어요. 아래에서 새 일을 /log 제안으로 시작해요.</p>';
    var d = S.thRLog && S.thRLog.k === kind ? S.thRLog.text : TALKHUB.logDraft({ text: "(무엇을 할지 한 줄로)", kindLabel: K.label, skills: K.skills, from: "Brainy 홈 업무 대화 · " + K.label + " 방" });
    h += '<details class="th-new th-rnew"' + (RM.n ? "" : " open") + '><summary>✍ 이 방에서 새 일 시작 — /log 제안</summary><p class="small muted">태스크는 여기서 만들지 않아요. 고친 뒤 복사해 Brainy 대화나 Claude에 붙이면 /log 관문이 묻고 넣어요.</p>' +
      '<textarea id="th-rlog" data-ime="1" data-k="' + esc(kind) + '" rows="7" aria-label="이 방 새 일 /log 제안 글">' + esc(d) + '</textarea><div class="row end"><button type="button" class="btn" data-act="throomlog">📋 /log 제안 복사</button></div><p class="small" id="th-rlog-msg" role="status"></p></details>';
    return h + "</section>";
  }
  /* ---------- 프로젝트 방 — #work/talk/<프로젝트>(/<방 id>) ----------
     프로젝트 대화(전략 · 새 일) — 지난 Brainy 프로젝트 대화가 있으면 그것을 이어 열고(chatproj → openChat 이 가장 최근 것을 잇는다),
     없으면 Slack 프로젝트 기본방이 실제 대화 입구(정했을 때). 열기만으로는 아무 문서도 만들지 않는다(보내야 남음).
     그 아래 이 프로젝트 안의 전문방 · 열린 일(보류 · 끝은 접어서) · 새 일 /log 제안. 방 id 가 붙으면 그 방 일만 + 방 흐름. */
  /* 📍 소속 방(Slack spaces) · ↗ 관련 일 — 프로젝트 방 안. 줄은 routes 와 프로젝트 · 제목이 그대로 맞는 일만(아니면 안 보임 · 섞지 않음).
     관련 일은 다른 프로젝트의 같은 일 한 건 — 누르면 그 일의 원래 대화(새 대화 · 원글 없음) */
  function thSpacesHtml(B, name) {
    var c = S.thSlack, SP = TSLACK.spaces(c, name), M = TSLACK.routed(c, name), idx = thIdx(B), ok = function (wk) { var r = idx[wk]; return r && r.src === "task" && TSLACK.routeOf(c, wk, r.proj, r.title).r ? r : null; };
    var mainW = Object.keys(M.main).filter(ok), relW = Object.keys(M.rel).filter(ok);
    if (!SP.length && !mainW.length && !relW.length) return "";
    var rowsOf = function (key) { return mainW.filter(function (w) { return M.main[w] === key; }).map(function (w) { return thRowBtn(idx[w], false, "th-row th-big"); }).join(""); };
    var base = TSLACK.spaceOf(c, name, ""), h = '<div class="th-sps"><h3 class="th-h3">📍 소속 방 · ' + SP.length + '</h3><p class="small muted">채널 · 사업별 방이에요. 일은 한 건 · 원글 하나 — 여러 방에 걸친 일은 주 소속 방에만 있고 다른 방엔 ↗ 바로가기만 있어요.</p>';
    h += SP.map(function (x) {
      return '<div class="th-sp1" data-space="' + esc(x.key) + '"><div class="row th-go">' + thSlackBtn(x.href, "💬 " + x.label, "", "quiet", "space") + "</div>" + rowsOf(x.key) + "</div>";
    }).join("");
    var b0 = rowsOf("");
    if (b0 && base) h += '<div class="th-sp1" data-space=""><div class="row th-go">' + thSlackBtn(base.href, "💬 기본방", "", "quiet", "proj") + "</div>" + b0 + "</div>";
    if (relW.length) h += '<h3 class="th-h3">↗ 관련 일 · ' + relW.length + '</h3><p class="small muted">다른 프로젝트의 일이 이 프로젝트에도 해당해요 — 누르면 그 일의 원래 대화(같은 대화 · 같은 원글)로 가요.</p>' +
      relW.map(function (w) { var x = M.rel[w]; return '<div class="th-rel1"><span class="small muted">' + esc(x.from) + " 소속 · 여기 " + esc(x.spaces.map(function (k) { var y = TSLACK.spaceOf(c, name, k); return y ? y.label : k; }).join(" · ")) + "</span>" + thRowBtn(idx[w], false, "th-row th-big") + "</div>"; }).join("");
    return h + "</div>";
  }
  function thProjHome(proj, kind) {
    var B = thBuild(), Pn = thProjFind(B, proj), key = TALKHUB.nfc(proj), Pb = B.projects.filter(function (P) { return TALKHUB.nfc(P.name) === key; })[0];
    var name = Pn ? Pn.name : proj, label = Pn ? thPLabel(Pn) : proj, icon = Pn ? thPIcon(Pn) : "📁 ", outside = !!(Pn && (Pn.solo || Pn.misc)), K = kind ? TALKHUB.kindInfo(kind) : null, st = Pn ? thPState(Pn) : "";
    var h = '<section class="th-main th-phome" id="th-room" data-proj="' + esc(name) + '"' + (K ? ' data-kind="' + esc(K.id) + '"' : "") + ' aria-label="' + esc(label + (K ? " · " + K.label : "")) + '">';
    h += '<div class="th-mh"><button type="button" class="btn quiet th-tolist" data-act="thpane" data-v="list">← 내 일</button>' +
      (K ? '<a class="th-crumb" href="' + esc(thHref(name)) + '">' + icon + esc(label) + '</a><span class="th-crumb muted">› 전문방</span>' : '<span class="th-crumb">' + (outside ? "프로젝트 밖 묶음" : "프로젝트") + "</span>") + "</div>";
    h += '<div class="th-th"><h2 class="th-tt">' + (K ? K.icon + " " + esc(K.label) : icon + esc(label)) + "</h2>" + (st ? '<span class="th-st">' + esc(st) + "</span>" : "") + "</div>";
    var sl = S.thSlack ? TSLACK.place(S.thSlack, outside ? "" : name, kind || "") : null;
    if (K) {
      h += '<p class="small muted th-pnote">「' + esc(label) + "」 안의 " + esc(K.label) + ' 방 — 이 프로젝트 일만 보여요. <a href="' + esc(thSkillHref(K.id)) + '">모든 프로젝트의 ' + esc(K.label) + " →</a></p>" + thFlowHtml(K, false);
      if (sl) h += '<div class="row th-go">' + thSlackBtn(sl.href, thSlackLabel(sl, K), sl.note, "", sl.level) + "</div>";
    } else if (outside) {
      h += '<p class="notice th-pc">프로젝트 밖 묶음이에요 — 프로젝트 대화는 없고, 일마다 원래 대화로 이어 가요.</p>';
    } else {
      var th = thProjThread(name), slP = !!(sl && sl.level === "proj"), go = [];
      if (th) go.push('<button type="button" class="btn primary th-pchat" data-act="chatproj" data-name="' + esc(th.project) + '" aria-haspopup="dialog">💬 프로젝트 대화 이어 가기</button>');
      if (slP) go.push(thSlackBtn(sl.href, th ? "💬 Slack 프로젝트 방" : "💬 Slack 프로젝트 방 — 여기서 대화", sl.note, th ? "" : "primary", sl.level));
      if (!th) go.push('<button type="button" class="btn ' + (slP ? "quiet" : "primary") + ' th-pchat" data-act="chatproj" data-name="' + esc(name) + '" aria-haspopup="dialog">' + (slP ? "Brainy 에서 새 프로젝트 대화" : "💬 프로젝트 대화 — 전략 · 새 일") + "</button>");
      if (sl && !slP) go.push(thSlackBtn(sl.href, thSlackLabel(sl), sl.note, "quiet", sl.level));
      var says = th ? "지난 프로젝트 대화를 이어 열어요" + (th.updatedAt ? " · 마지막 " + kstText(th.updatedAt) : "") + " — 새 대화를 만들지 않아요."
        : slP ? "아직 Brainy 프로젝트 대화가 없어요 — Slack 프로젝트 방이 실제 대화 입구예요. Brainy 쪽은 열기만으로는 기록이 생기지 않아요(보내야 남음)."
        : "아직 프로젝트 대화가 없어요 — 열기만으로는 기록이 생기지 않고, 말을 보내야 남아요.";
      h += '<div class="th-pc"><h3 class="th-h3">💬 프로젝트 대화 · 전략 · 새 일</h3><p class="small muted">' + esc(says) + '</p><div class="row th-go">' + go.join("") + "</div></div>";
    }
    if (!K && !outside && S.thSlack) h += thSpacesHtml(B, name);
    /* 이 프로젝트(의 이 방) 일 — 열린 일은 방마다, 보류 · 끝은 접어서 */
    var kinds = (Pb ? Pb.kinds : []).filter(function (k) { return !K || k.id === K.id; }), openN = 0, rest = [];
    var blocks = kinds.map(function (k) {
      var O = k.rows.filter(function (r) { return TH_RANK[r.state.main] != null; }), A = K ? k.also.filter(function (r) { return TH_RANK[r.state.main] != null; }) : [];
      k.rows.forEach(function (r) { if (TH_RANK[r.state.main] == null) rest.push(r); });
      openN += O.length;
      if (!O.length && !A.length) return "";
      return '<div class="th-pkind">' + (K ? "" : '<a class="th-pkn" href="' + esc(thHref(name, k.id)) + '">' + k.icon + " " + esc(k.label) + ' <span class="muted">· 열린 ' + O.length + " / 모두 " + k.rows.length + " →</span></a>") +
        O.map(function (r) { return thRowBtn(r, false, "th-row th-big"); }).join("") + A.map(function (r) { return thRowBtn(r, true, "th-row th-big"); }).join("") + "</div>";
    }).join("");
    h += '<h3 class="th-h3">' + (K ? "이 방의 열린 일 · " : "열린 일 · ") + openN + "</h3>";
    h += openN || blocks ? '<div class="th-rlist">' + blocks + "</div>" : '<p class="notice" role="status">' + (K ? "이 프로젝트의 이 방에 열린 일이 없어요." : "이 프로젝트에 열린 일이 없어요.") + " 아래에서 새 일을 /log 제안으로 시작해요.</p>";
    if (rest.length) h += '<details class="th-prest2"><summary>보류 · 끝 · ' + rest.length + '</summary><div class="th-rlist">' + rest.map(function (r) { return thRowBtn(r, false, "th-row th-big"); }).join("") + "</div></details>";
    if (!K && !outside) {   /* 이 프로젝트에 아직 없는 전문방 — 그 방에서 시작 */
      var have = {}; kinds.forEach(function (k) { have[k.id] = 1; });
      var others = (TALKHUB.table().order || []).filter(function (id) { return !have[id]; });
      if (others.length) h += '<p class="th-sec">이 프로젝트에 아직 없는 전문방</p><div class="th-empties">' + others.map(function (id) { var k = TALKHUB.kindInfo(id); return '<a class="th-ek" href="' + esc(thHref(name, id)) + '">' + k.icon + " " + esc(k.label) + "</a>"; }).join("") + "</div>";
    }
    var lk = name + "\u0001" + (kind || ""), d = S.thPLog && S.thPLog.k === lk ? S.thPLog.text : TALKHUB.logDraft({ text: "(무엇을 할지 한 줄로)", proj: outside ? "" : name, kindLabel: K ? K.label : "", skills: K ? K.skills : [], from: "Brainy 홈 업무 대화 · " + label + (K ? " › " + K.label : "") + " 방" });
    var SPx = !outside && S.thSlack ? TSLACK.spaces(S.thSlack, name) : [];   /* 새 일의 소속 방 고르기 — 글에 한 줄만(정하는 건 /log 확인 뒤) */
    if (SPx.length && !/^- 소속 방: /m.test(d)) d += "\n- 소속 방: 기본방 (한 일은 한 건 — 여러 방에 걸치면 주 소속 하나 + 관련 방)";
    var selected = SPx.find(function (x) { return d.split("\n").some(function (l) { return l.indexOf("- 소속 방: " + x.label + " (" + x.key + ")") === 0; }); });
    var spSel = SPx.length ? '<label class="th-psl">소속 방 <select id="th-pspace" aria-label="새 일의 소속 방"><option value="">기본방</option>' + SPx.map(function (x) { return '<option value="' + esc(x.key) + '"' + (x === selected ? ' selected' : '') + '>' + esc(x.label) + "</option>"; }).join("") + "</select></label>" : "";
    if (!outside && S.thSlack) {
      var choices = [];
      Object.keys(S.thSlack.projects).forEach(function (project) {
        TSLACK.spaces(S.thSlack, project).forEach(function (x) {
          var ownKey = project === TSLACK.norm(name) ? x.key : "", line = "- 관련 방: " + project + " › " + x.label + " (" + x.key + ")";
          choices.push('<label class="th-psl"><input type="checkbox" class="th-related" data-own="' + esc(ownKey) + '" value="' + esc(line) + '"' +
            (ownKey && selected && ownKey === selected.key ? ' disabled' : d.split("\n").indexOf(line) >= 0 ? ' checked' : '') + '>' + esc(project + " › " + x.label) + '</label>');
        });
      });
      if (choices.length) spSel += '<details class="th-joint"><summary>함께 볼 방 선택</summary><p class="small muted">관련 방은 제안에만 적어요. 일과 원글은 한 건으로 유지해요.</p>' + choices.join("") + "</details>";
    }
    h += '<details class="th-new th-rnew"' + (openN ? "" : " open") + '><summary>✍ ' + (K ? "이 방에서" : "이 프로젝트에서") + ' 새 일 시작 — /log 제안</summary><p class="small muted">태스크는 여기서 만들지 않아요. 고친 뒤 복사해 Brainy 대화나 Claude에 붙이면 /log 관문이 묻고 넣어요.</p>' +
      spSel + '<textarea id="th-plog" data-ime="1" data-k="' + esc(lk) + '" rows="7" aria-label="새 일 /log 제안 글">' + esc(d) + '</textarea><div class="row end"><button type="button" class="btn" data-act="thplog">📋 /log 제안 복사</button></div><p class="small" id="th-plog-msg" role="status"></p></details>';
    return h + "</section>";
  }
  function thRelayWork(r) {
    if (!r || r.src !== "task" || r.arch) return null;
    var c = dpCtx0(r.key);
    if (c.wk !== r.wk || c.lk.twin || !c.lk.linked) return null;
    var sel = DEPT.effective(dpSel(c), c.lk), kind = sel ? dpScopedKind(sel) : TALKHUB.kindInfo(r.kindId), rv = thReview(r, c.t);
    return { wk: r.wk, project: r.proj, title: noT(r.title), kind: kind.label, skills: kind.skills,
      kindFrom: c.from, kindFromLabel: TALKHUB.kindInfo(c.from).label, kindTo: kind.id, kindLabel: kind.label, rec: dpRecommend(c, kind),
      skill: sel && sel.skill, goal: sel && sel.what, level: sel && DEPT.LEVEL[sel.level], mode: sel && DEPT.MODE[sel.mode],
      next: noT(r.next || ""), check: sel && sel.check || rv && rv.label || "", status: r.state.main, team: sel && sel.team ? (dpTeam(c, sel).team || {}).label || "" : "" };
  }
  RELAY.bind(document, function () {
    return { work: thRelayWork(thIdx(thBuild())[S.thSel]), cfg: S.thDuet };
  });
  /* 소속팀 — 분류표 team 경로가 「부서/<팀>/…」일 때만 그 폴더 이름. 없으면 빈 칸(짐작하지 않음) */
  function thTeam(K) { var m = /(?:^|\/)부서\/([^/]+)\//.exec(String((K && K.team) || "")); return m ? m[1] : ""; }
  function thChatId(r) {
    if (!r || r.src !== "task") return "";
    var p = pwByName(r.key);
    return p && TTR.adId(p.ad) || "";
  }
  /* 🧭 누르기 전 목적지 — 「프로젝트 › 전문방 › 실제 열릴 대화」를 글로.
     · 대화는 있는 자료로만 가른다: 광고 실습 과와 이어진 일(thChatId — 작업실 자료 ad)은 「광고 실습 <과> 대화」, 작업실 방(pwByName)이 있으면 「작업실 개별 대화」(제목과 한 쌍),
       태스크와 안 이어진 업무판 줄은 「업무판 · 업무 자세히」. 작업실 자료를 아직 못 읽었으면 「확인 중」 — 이름으로 짐작하지 않는다(Slack · T3 · 다른 방 이름도 안 붙임).
     · 담당 전환(home-department 고른 값 · thRelayWork 검증 통과)이 있으면 「지금 담당」과 「원래 방」을 따로 적는다. 대화 문서는 전환해도 원래 방 그 하나. */
  function thDest(r) {
    if (!r) return null;
    var g = r.group || r.proj || "단독 태스크", K = TALKHUB.kindInfo(r.kindId), d = { proj: thIsSolo(g) && typeof grpLabel === "function" ? grpLabel(g) : g, solo: thIsSolo(g), room: K, now: null, c: "none", tx: "" };
    if (r.src === "task") {
      var sw = null; try { if (typeof dpGet === "function" && typeof DP_LS === "string" && dpGet(DP_LS + r.wk, null)) sw = thRelayWork(r); } catch (e) { sw = null; }
      if (sw && sw.kindTo && sw.kindTo !== K.id) d.now = TALKHUB.kindInfo(sw.kindTo);
      var p = S.pw ? pwByName(r.key) : null, a = thChatId(r);
      if (a) { d.c = "ad"; d.tx = "광고 실습 " + a + " 대화"; }
      else if (p && p.key) { d.c = "pw"; d.tx = "작업실 개별 대화"; }
      else if (!S.pw && !S.pwErr) { d.c = "wait"; d.tx = "대화 확인 중"; }
      else if (r.opsId) { d.c = "ops"; d.tx = "업무판 · 업무 자세히"; }
      else { d.c = "none"; d.tx = "원래 대화 없음"; }
    } else if (r.arch) { d.c = "none"; d.tx = "보관한 허브 · 대화 없음"; }
    else if (r.opsId) { d.c = "ops"; d.tx = "업무판 · 업무 자세히"; }
    else d.tx = "원래 대화 없음";
    return d;
  }
  var TH_DICON = { ad: "🎓", pw: "💬", ops: "🛰", wait: "⏳", none: "·" };
  /* 글 한 줄 — 상태 · 제목 · 검수 단추와 섞이지 않게 「→ 열리는 곳」 머리를 붙인 별도 줄(th-dest). short: 프로젝트 빼고(이미 프로젝트 아래 목록) */
  function thDestText(d, short) {
    if (!d) return "";
    var room = d.now ? "지금 담당 " + d.now.label + " (원래 방 " + d.room.label + ")" : d.room.label;
    return (short ? "" : d.proj + " › ") + room + " › " + d.tx;
  }
  function thDestHtml(r, o) {
    o = o || {}; var d = thDest(r); if (!d) return "";
    var room = d.now ? '<span class="th-dnow">지금 담당 ' + d.now.icon + " " + esc(d.now.label) + '</span> <span class="th-dorig">(원래 방 ' + esc(d.room.label) + ")</span>" : d.room.icon + " " + esc(d.room.label);
    return "<" + (o.tag || "span") + ' class="th-dest th-dest-' + d.c + (o.cls ? " " + o.cls : "") + '" title="' + esc("누르면 열리는 곳 — " + thDestText(d)) + '"><span class="th-dlb">' + esc(o.lb || "→ 열리는 곳") + "</span> " +
      (o.short ? "" : '<span class="th-dp">' + (d.solo ? "📎 " : "📁 ") + esc(d.proj) + "</span> › ") + room + ' › <b class="th-dc">' + (TH_DICON[d.c] || "") + " " + esc(d.tx) + "</b></" + (o.tag || "span") + ">";
  }
  function thDestOfWk(wk) { try { return TH_WK.test(wk || "") ? thIdx(thBuild())[wk] || null : null; } catch (e) { return null; } }
  function thDestOfName(name) {   /* 태스크 이름(또는 열쇠) → 그 태스크 줄. 한 줄로 정해질 때만 */
    try { var k = nfKey(name), L = thRows().filter(function (x) { return x.src === "task" && (x.key === name || nfKey(x.key) === k || nfKey(x.title) === k); }); return L.length === 1 ? thIdx(thBuild())[L[0].wk] || L[0] : null; } catch (e) { return null; }
  }
  function thWhoHtml(g, K, relay, lesson, dest) {
    var sw = relay && relay.kindTo && relay.kindTo !== K.id, N = sw ? TALKHUB.kindInfo(relay.kindTo) : K, tm = thTeam(N);
    var room = '<a class="th-crumb th-wr" href="' + esc(thHref(g, K.id)) + '" title="이 프로젝트 안의 ' + esc(K.label) + ' 방 — 이 대화가 사는 원래 방">' + (sw ? "원래 방 " : "") + K.icon + " " + esc(K.label) + "</a>";
    return '<div class="th-who"><span class="th-lb">담당</span>' + (sw ? '<b class="th-wn">지금 ' + N.icon + " " + esc(N.label) + "</b>" : room) +
      (tm && tm !== "공통" ? '<span class="th-team">· ' + esc(tm) + "</span>" : "") + (sw ? room : "") + (lesson ? '<span class="th-same" title="이 칸은 광고 실습 앱의 그 과와 같은 대화예요">🎓 광고 실습 ' + esc(lesson) + ' 대화</span>' : dest && dest.c === "pw" ? '<span class="th-same" title="작업실 그 태스크 방과 같은 대화 — 이 일 하나에만 쓰여요">💬 작업실 개별 대화</span>' : dest && dest.tx ? '<span class="th-same th-same-' + dest.c + '">' + (TH_DICON[dest.c] || "") + " " + esc(dest.tx) + "</span>" : "") + "</div>";
  }
  /* 검수 링크와 대화 문서의 연결은 따로 확인한다. */
  function thRvCode(rv) { var m = rv && rv.href && /#book\/([A-Za-z]{1,3}\d{1,3})(?:\/|$)/.exec(rv.href); return m ? m[1] : ""; }
  function thRvTitle(rv) { var c = thRvCode(rv); return (c ? "광고 실습 " + c + " 검수 화면 열기. " : "") + "보기만 — 승인은 그 앱의 승인 칸이나 업무 결재에서"; }
  /* ---------- 🎯 이 일의 맥락 — 태스크 대화 위
     예전 태스크 한눈에(home-map.js taskBrief)와 같은 값 · 같은 함수(projGoal · purposeOf · nextOf · critLive · critCount · twLive · pwLast)를 읽기만 한다.
     처음부터: 목적 요약 + 「📖 맥락 보기」가 한 단추(summary). 컴퓨터는 그 아래 ▶ 바로 할 일 · 진척 한 줄씩(펼치면 숨김 — 펼친 칸에 전체가 있음).
     폰은 목적 요약 단추 하나만 — 쓰는 칸 · 보내기가 첫 화면 아래 탭 위에 보이게(talkslack-ios 7). 바로 할 일 · 진척은 펼친 칸 안에.
     「맥락 보기」 한 번에: 프로젝트 목표 · 이 일의 목적 전체 · 바로 할 일 전체 · 진척 · 남은 완료 기준 전체 · 끝낸 칸 · 최근 진행 · 열 곳 · 원본 상세로.
     체크 · 상태 바꾸기 · 보내기는 없다(체크는 태스크 자세히 · 작업실 한 곳에서 — 같은 칸을 두 곳에서 바꾸지 않게). 태스크는 r.key 그대로(같은 이름 다른 프로젝트와 섞지 않음) */
  /* 원자료가 「목표: … 왜: …」처럼 이름표째 온 목적 — 이름표마다 나눠 읽기 쉽게. 이름표가 없으면 한 덩이 그대로 */
  var TH_WHYK = { "목표": "목표", "목적": "목적", "왜": "왜", "이유": "왜" };
  function thWhyParts(s) {
    s = String(s || "").replace(/\r/g, "").trim();
    var re = /(^|[\n·|;,.]\s*|\s)[-*>\s]*\**(목표|목적|왜|이유)\**\s*[:：]\s*/g, at = [], m;
    while ((m = re.exec(s))) at.push({ k: TH_WHYK[m[2]], i: m.index + m[1].length, j: re.lastIndex });
    if (!at.length) return [{ k: "", v: s }];
    var out = [], head = s.slice(0, at[0].i).replace(/^[\s#*>-]+|[\s·|;,]+$/g, "");
    if (head) out.push({ k: "", v: head });
    at.forEach(function (a, n) { var v = s.slice(a.j, n + 1 < at.length ? at[n + 1].i : s.length).replace(/^[\s*]+|[\s·|;,*]+$/g, ""); if (v) out.push({ k: a.k, v: v }); });
    return out.length ? out : [{ k: "", v: s }];
  }
  /* 요약 단추 안 글 — 링크는 이름만 글로(단추 안에 또 누를 곳을 두지 않음) */
  function thBare(s) { return noT(String(s || "")).replace(/\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]+)\)/g, "$1").replace(/`([^`\n]{1,200})`/g, "$1").replace(/https?:\/\/[^\s<>()「」"']+/g, function (u) { return typeof urlHost === "function" ? urlHost(u) : "링크"; }).replace(/\s+/g, " ").trim(); }
  /* 맥락 내용 한 벌 — 태스크 대화 위(thBriefHtml)와 제안 줄의 접기(taskCtxFold)가 같이 쓴다 */
  function thBriefParts(r, t) {
    var x = pwOf(t), w = twLive(t), st = stLive(t), C = critLive(t), cc = critCount(t), nx = st !== "done" ? nextOf(t) : null, pg = projGoal(t), pu = purposeOf(t);
    var wait = !x && (S.pwBusy || !S.pwAt) && !S.pwErr, ld = wait ? "작업실 기록을 읽는 중…" : S.pwErr ? String(S.pwErr) : "";
    var row = function (k, v, cls) { return '<div class="th-br' + (cls ? " " + cls : "") + '"><b class="th-bk">' + k + '</b><div class="th-bv">' + v + "</div></div>"; };
    var PU = pu ? thWhyParts(pu) : [];
    /* 요약 — 이름표가 있으면 「첫 내용」, 없으면 글 그대로. 비었으면 짧게(긴 안내 대신) */
    var whyS = PU.length ? esc(clip(thBare(PU[0].v), 160)) : muted(esc(ld ? clip(ld, 40) : "아직 안 적혔어요"));
    var whyF = PU.length ? PU.map(function (p) { return '<span class="th-bwl">' + (p.k ? '<span class="th-bwk">' + esc(p.k) + "</span> " : "") + richTx(p.v) + "</span>"; }).join("")
      : muted(esc(ld || "아직 안 적혔어요 — 태스크 노트 「왜」에 한두 줄 쓰면 보여요"));
    if (!nx && st !== "done" && r.next && !nextStale(r.next, C)) nx = { tx: r.next };
    var nxtTx = function (n) { return nx && nx.all ? "완료 기준을 모두 체크했어요 — 결과를 확인하고 작업실에서 상태를 바꿔요"
      : nx ? richTx(nx.tx, n) + (nx.src ? " " + muted("(" + esc(nx.src) + ")") : "") : st === "done" ? muted("끝난 일이에요") : muted(esc(ld || "정해진 다음 걸음이 없어요")); };
    var prog = '<b>' + esc(ST_KO[st] || st) + "</b>" + (w && w.st ? ' <span class="pill">볼트 반영 대기</span>' : "");
    if (cc.N) prog += ' · 완료 기준 <span class="num">' + cc.n + "/" + cc.N + '</span> <span class="meter th-bm" role="img" aria-label="완료 기준 ' + cc.N + "개 중 " + cc.n + '개"><i style="width:' + Math.round(cc.n / cc.N * 100) + '%"></i></span>' + (cc.left > 0 ? " · 남은 " + cc.left + "개" : "");
    else prog += " · " + muted(esc(ld || "완료 기준 없음"));
    var lg = w && w.log.length ? w.log[w.log.length - 1] : null, pl = pwLast(t);
    var last = lg ? muted(esc(String(lg.at || "").slice(5, 10).replace("-", "/"))) + " " + richTx(lg.tx, 400) + (w && w.st ? "" : " " + muted("(반영 대기)"))
      : pl && pl.tx ? (pl.d ? muted(esc(md(pl.d))) + " " : "") + (pl.kind ? "<b>" + esc(pl.kind) + "</b> " : "") + richTx(pl.tx, 400) : "";
    /* 맥락 보기 — 한 번 펼치면 전부(길면 이 칸 안에서 스크롤). 읽기 전용 */
    var open = C.filter(function (c) { return !c.done; }), dn = C.filter(function (c) { return c.done; });
    var li = function (c) { return '<li class="' + (c.done ? "done" : "") + (c.sub ? " sub" : "") + '"><span class="th-bno num">' + (C.indexOf(c) + 1) + ".</span> " + (c.done ? "☑ " : "☐ ") + richTx(c.t) + (c.pend ? ' <span class="pill">반영 대기</span>' : "") + "</li>"; };
    var d = "";
    d += row("프로젝트 목표", pg ? "<b>「" + esc(pg.name) + "」</b>" + (pg.parent ? " " + muted("(" + esc(pg.parent) + " 아래)") : "") + " " + (pg.goal ? richTx(pg.goal) : muted("목표(결과물)가 아직 안 적혔어요")) : t.solo ? muted("프로젝트 없이 따로 관리하는 일이에요") : muted("이 일의 프로젝트가 정해지지 않았어요"));
    d += row("이 일의 목적", whyF, "th-bwhy");
    d += row("▶ 바로 할 일", nxtTx(0), "th-bnx") + row("📊 진척", prog, "th-bpg");
    d += row("남은 완료 기준", open.length ? '<ol class="th-bcl">' + open.map(li).join("") + "</ol>" : cc.N && cc.left > 0 ? muted("칸 목록이 작업실 기록에 아직 없어요 — 수는 밤 점검 기준") : cc.N ? muted("남은 칸 없음") : muted(esc(ld || "완료 기준이 없어요 — 태스크 노트 「완료 기준」에 체크 칸을 쓰면 여기 보여요")));
    if (dn.length) d += row("끝낸 칸 " + dn.length + "개", '<ol class="th-bcl">' + dn.map(li).join("") + "</ol>", "th-bdn");
    d += row("최근 진행", last || muted(esc(ld || "아직 기록이 없어요")));
    if (st !== "done") { var ta = taskApp(t); if (ta) d += row("열 곳", esc(goWhy(t, ta))); }
    d += '<p class="small muted th-bnote">완료 기준을 체크하거나 상태를 바꾸려면 태스크 상세를 열어 주세요.</p>' +
      '<div class="row th-bgo"><a class="btn quiet" href="#work/tasks/' + esc(encodeURIComponent(t.title)) + '">📋 태스크 상세</a>' +
      (x ? '<a class="btn quiet" href="' + esc(pwHref(t)) + '" title="작업실 그 태스크 — 노트 · 로그 원문">🛠 작업실 원문</a>' : "") + "</div>";
    return { body: d, why: whyS, left: cc.N ? cc.left : 0, quick: row("▶ 바로 할 일", nxtTx(140), "th-bnx") + row("📊 진척", prog, "th-bpg") };
  }
  /* 📖 제안 줄마다 그 태스크의 맥락을 접어서 (2027-01-01 동욱 「제안에서 담을때 태스크의 맥락이 안보이는데 ? 펼치고 접기로 보이게 해줘」)
     아침 제안 · 결산 답하기(ansBox) · 아침 제안 고르기(moPkItem) · 제안 첫 화면(wtSugCard)이 같이 쓴다. 이름이 정확히 같은 태스크만 잇고, 못 찾으면 빈 글 — 비슷한 일로 짐작하지 않는다. 읽기 전용.
     scope 는 줄마다 달라야 한다(줄 번호까지) — 같은 태스크가 여러 줄이면 다시 그릴 때 함께 열린다 */
  function taskCtxFold(scope, t) {
    if (!t) return "";
    if (!S.pw && !S.pwErr) pwLoad();
    var cc = critCount(t), st = stLive(t), bits = [t.proj || (t.solo ? "단독 태스크" : ""), "상태 " + (ST_KO[st] || st), cc.N ? "완료 기준 " + cc.n + "/" + cc.N : ""].filter(Boolean);
    return foldHtml("ctx:" + scope + ":" + t.key, '📖 맥락 <span class="tcx-s">' + esc(bits.join(" · ")) + "</span>", '<div class="tcx" role="group" aria-label="' + esc(noT(t.title)) + ' — 이 일의 맥락">' + thBriefParts({}, t).body + "</div>", { flat: true, cls: "tcx-f" });
  }
  /* 제안 글 「태스크 이름 — 까닭 → 날짜」의 태스크 */
  function taskOfLine(s) { s = String(s || "").replace(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g, "$1").replace(/\*\*/g, "").trim(); var i = s.indexOf(" — "); return taskByKey(s) || (i > 0 ? taskByKey(s.slice(0, i)) : null); }
  function thBriefHtml(r, t) {
    var B = thBriefParts(r, t);
    var h = '<section class="th-brief" aria-label="' + esc(noT(t.title)) + ' — 이 일의 맥락">';
    h += '<details class="th-bmore"' + (S.thBrief === r.wk ? " open" : "") + ' data-wk="' + esc(r.wk) + '"><summary title="프로젝트 목표 · 목적 · 바로 할 일 · 진척 · 남은 기준 ' + B.left + '개 · 최근 진행 · 원본을 한 번에 펼쳐요">' +
      '<span class="th-bsum"><b class="th-bk">🎯 목적</b><span class="th-bv">' + B.why + "</span></span>" +
      '<span class="th-bcue">📖 맥락 보기</span></summary>' +
      '<div class="th-bbody">' + B.body + "</div></details>";
    h += '<div class="th-bq">' + B.quick + "</div>";   /* 컴퓨터 — 접혔을 때만(폰은 숨김 · 펼친 칸에 전체) */
    return h + "</section>";
  }
  function thRoomHtml(P) {
    var h = '<section class="th-main" id="th-room" aria-label="대화">';
    var bar = '<div class="th-mh"><button type="button" class="btn quiet th-tolist" data-act="thpane" data-v="list">← 내 일</button>';
    if (P.miss) return h + bar + "</div>" + '<p class="notice" role="status">이 번호의 일을 찾지 못했어요 — 끝났거나 지워서 목록에서 빠졌을 수 있어요(지운 태스크는 프로젝트 탭 「모든 태스크」의 「🗑 지운 태스크」에서 되돌려요). 왼쪽 목록에서 골라 주세요.</p></section>';
    if (P.pending) return h + bar + "</div>" + '<p class="notice" role="status">가장 최근 대화가 있는 일을 찾는 중이에요…</p></section>';
    if (P.none) return h + bar + "</div>" + '<p class="notice" role="status">열린 일이 없어요. 왼쪽 프로젝트 방이나 전문방에서 새 일을 /log 제안으로 시작해요.</p></section>';
    if (P.pmiss) return h + bar + "</div>" + '<p class="notice" role="status">「' + esc(P.pmiss) + '」 프로젝트를 찾지 못했어요 — 이름이 바뀌었거나 주소가 틀렸어요. 비슷한 이름으로 고르지 않아요. 왼쪽 목록에서 골라 주세요.</p></section>';
    var r = P.r, t = r.src === "task" ? taskByKey(r.key) : null, K = TALKHUB.kindInfo(r.kindId), bits = [], go = [], more = [], stb = "";   /* go: 보기 · 결재 · 업무 자세히 / more(⋯ 더보기): Slack · T3 · 작업실 · 주소 복사 */
    var g = r.group || "단독 태스크", gl = thIsSolo(g) && typeof grpLabel === "function" ? grpLabel(g) : g;
    var relay = thRelayWork(r);
    /* 어디서 진행되나 — 프로젝트 · 대화(태스크 이름) · 담당(전문방 · 소속팀)을 이름표와 함께 한 번씩만.
       담당은 지금 담당(home-department 의 고른 값)이 먼저, 바꿨으면 원래 방은 링크로 따로. 팀은 분류표 team 경로(부서/<팀>/…)에 있을 때만 */
    h += bar + '<a class="th-crumb th-wp" href="' + esc(thHref(g)) + '" title="프로젝트 방 열기"><span class="th-lb">프로젝트</span><span class="th-wv">' + (thIsSolo(g) ? "📎 " : "📁 ") + esc(gl) + "</span></a>" + "</div>";
    var from = S.thFrom && S.thFrom.wk === r.wk ? S.thFrom.h : "";
    if (from) h = h.replace(/<\/div>$/, '<a class="btn quiet th-back" href="' + esc(from) + '">↩ ' + esc(/^#today\/ops/.test(from) ? "맡긴 업무로" : "오늘 할 일로") + "</a></div>");   /* 다른 칸에서 💬 로 왔으면 한 번에 돌아가기 */
    if (!t) h += thFlowHtml(K, false);
    h += '<div class="th-th"><div class="th-ttw"><span class="th-lb">대화</span><h2 class="th-tt">' + esc(thDisp(r)) + "</h2></div>" + thPill(r) + '<code class="th-wk" title="같은 일 번호 — Slack · T3 에서 이 일을 찾는 열쇠">' + esc(r.wk) + "</code>" + (P.why ? '<span class="small muted th-why">' + esc(TH_WHY[P.why] || "") + "</span>" : "") + thWhoHtml(g, K, relay, thChatId(r), thDest(r)) + "<!--th-go--></div>";   /* 버금 단추 줄(T3 · 작업실 · 복사 · Slack)은 제목 줄 오른쪽에 — 아래에서 채움 */
    if (r.also && r.also.length) bits.push('<span class="pill">다른 방에도 · ' + esc(r.also.map(function (a) { return TALKHUB.kindInfo(a).label; }).join(" · ")) + " — 같은 대화</span>");
    var mine = (r.ops || []).filter(function (o) { return o.lane === "decide"; });
    if (r.state.mine && !t) go.push('<a class="pill warn th-ok" href="' + esc(opsHref(mine[0].id)) + '">✋ 내 확인 ' + r.state.mine + " · 결재 한 장 열기 →</a>");
    if (r.state.direct && r.state.main !== "direct") bits.push('<span class="pill">🙋 직접 몫</span>');
    if (r.arch) bits.push('<span class="pill">🗄 보관한 허브</span>');
    var sl = S.thSlack && TSLACK.resolve(S.thSlack, { wk: r.wk, project: r.proj, title: r.title, kind: K.id });
    var conv = "", brief = t ? thBriefHtml(r, t) : "";   /* 🎯 이 일의 맥락 — 목적 · 바로 할 일 · 진척(있으면 아래 「▶ 다음」 · 「최근 기록」 줄은 되풀이하지 않음) */
    if (t) {
      var sent = ((S.prio && S.prio.sent) || {})[t.key], last = pwLast(t), hk = r.wk, run = thRunOf(t, hk), room = roomOf(t), rv = thReview(r, t);
      var Mg = typeof TGUIDE !== "undefined" ? TGUIDE.main({ mine: r.state.mine, done: r.state.main === "done", reviewHref: rv && rv.href, hasRun: !!run }) : { id: "" };
      if (r.state.mine && typeof TGUIDE === "undefined") go.push('<a class="pill warn th-ok" href="' + esc(opsHref(mine[0].id)) + '">✋ 내 확인 ' + r.state.mine + " · 결재 한 장 열기 →</a>");
      if (rv && rv.href && rv.href !== room && Mg.id !== "review" && Mg.id !== "see") go.push('<a class="btn th-rv" href="' + esc(rv.href) + '" title="' + esc(thRvTitle(rv)) + '">👀 ' + esc(rv.label) + " 보기</a>");
      if (sent) bits.push('<span class="pill accent" title="T3 초안 열기를 누른 시각 — 보낸 것 · 실행된 것이 아님">🧵 T3 초안 열기 요청 ' + esc(kstText(sent)) + (run ? "" : " · 결과 미확인") + "</span>");
      if (run) bits.push('<span class="small th-run" title="작업실 로그 중 이 일의 같은 일 번호가 적힌 줄"><b>🧵 T3 기록 · ' + esc(hk) + "</b> " + (run.d ? esc(md(run.d)) + " " : "") + esc(clip(noT(run.tx), 90)) + "</span>");
      else if (last && last.tx && !brief) bits.push('<span class="small muted th-last">최근 기록 ' + (last.d ? esc(md(last.d)) + " " : "") + esc(clip(noT(last.tx), 90)) + "</span>");
      if (typeof T3R === "object") {
        var origin = (pwOf(t) || {}).t3, resume = T3R.view(origin, { wk: hk, sent: sent, touch: t3Touch() });
        if (T3CHAT.link(origin, resume)) {
          resume.chat = T3CHAT.link(origin, resume);
          more.push(T3CHAT.links(resume));
          bits.push('<span class="small muted th-t3r">' + esc(resume.label + " · 맥 확인 " + kstText(resume.at)) + '</span>');
        } else T3R.put(more, bits, resume, esc, kstText);
      }   /* 🧵 원래 T3 대화 이어 열기 — 실행 상태는 맥이 그 실행을 확인했을 때만(t3-resume.js) */
      more.push('<button type="button" class="btn quiet" data-act="t3open" data-k="' + esc(t.key) + '" aria-expanded="' + (S.t3Open === t.key) + '">🧵 T3</button>');
      if (room) more.push('<a class="btn quiet th-full" href="' + esc(room) + '" title="작업실 그 태스크 화면 — 노트 · 진행 칸까지">🛠 작업실 화면</a>');
      var stL = stLive(t);   /* 보류 · 끝 — 바꾸는 곳은 작업실 그 태스크(여기서는 안내만) */
      if (stL === "hold") { var HW = TGUIDE.holdTx(typeof holdWhy === "function" ? holdWhy(t) : null); stb = '<div class="notice th-stb th-stb-hold"><b>⏸ 보류</b> · 사유: ' + esc(clip(noT(HW.why), 120)) + (HW.src ? ' <span class="small muted">(' + esc(HW.src) + ")</span>" : "") + '<br><span class="small">다시 시작 조건 — ' + esc(HW.resume) + "</span>" + (room ? ' <a class="btn quiet" href="' + esc(room) + '">🛠 작업실에서 다시 열기</a>' : "") + "</div>"; }
      else if (stL === "done") stb = '<div class="notice th-stb th-stb-done"><b>✓ 끝</b> · 다시 열기는 작업실 그 태스크에서 상태를 바꿔요' + (room ? ' <a class="btn quiet" href="' + esc(room) + '">🛠 작업실 화면</a>' : "") + "</div>";
      S.ttKey = "th|" + tkey(t.key);   /* 이 칸이 늘 펼쳐진 대화 — 접기 단추는 숨김(home-talkhub.css) */
      conv = typeof ttBox === "function" ? ttBox(t.key, "th", true) : "";
      if (!conv) conv = !S.pw && !S.pwErr ? '<p class="notice" role="status">작업실 자료를 읽는 중이에요 — 다 읽으면 이 자리에 그 일의 원래 대화가 열려요.</p>'
        : '<p class="notice">이 일은 작업실 목록에 없어 원래 대화 방이 없어요.</p><div class="row"><button type="button" class="btn primary" data-act="taskchat" data-k="' + esc(t.key) + '" aria-haspopup="dialog">💬 이 일 AI와 대화</button>' + (rv && rv.href ? '<a class="btn" href="' + esc(rv.href) + '">👀 ' + esc(rv.label) + "</a>" : "") + "</div>";
    } else if (r.opsId) {
      go.push('<a class="btn" href="' + esc(opsHref(r.opsId)) + '">🛰 업무 자세히 →</a>');
      conv = '<p class="notice">작업실 태스크와 이어지지 않은 업무예요 — 대화는 업무 자세히의 「묻기 · 정하기」에서 해요.</p>';
    }
    if (sl) {
      more.push(thSlackBtn(sl.href, thSlackLabel(sl, K), sl.note, "", sl.level));
      var pl = sl.level === "post" && (sl.space ? Object.assign({}, sl.space, { level: sl.space.level === "space" ? "space" : "proj" }) : TSLACK.place(S.thSlack, r.proj, K.id));   /* 원글이 있으면 소속 방 · 방 링크는 따로 · 조용히 */
      if (pl && pl.ch !== sl.ch) more.push(thSlackBtn(pl.href, pl.level === "space" ? "💬 Slack 소속 방 「" + pl.label + "」" : thSlackLabel(pl, K), pl.note || "", "quiet", pl.level));
      if (sl.space) bits.push('<span class="pill th-sp" title="이 일의 소속 방 — 대화 · 원글은 이 일 하나">📍 소속 · ' + esc(sl.space.project) + " › " + esc(sl.space.label) + "</span>");
      (sl.related || []).forEach(function (x) {   /* 관련 방 — 바로가기만(이 일의 대화 · 원글은 여기 하나) */
        more.push(thSlackBtn(x.href, "↗ 관련 · " + x.project + " · " + x.label, "관련 방 바로가기만 — 이 일의 대화 · 원글은 여기 하나예요", "quiet th-rel", "related"));
      });
    }
    more.push('<button type="button" class="btn quiet" data-act="thcopy" data-wk="' + esc(r.wk) + '" title="같은 일 번호와 이 일로 바로 오는 홈 주소만 복사해요 — 제목 · 대화는 안 실어요">📋 번호 · 주소 복사</button>');
    if (r.next && r.state.main !== "done" && (!brief || !nextStale(r.next, critLive(t)))) bits.unshift('<span class="small th-nx' + (brief ? " th-nx-phone" : "") + '">▶ ' + esc(clip(noT(r.next), 120)) + "</span>");
    var panel = t && S.t3Open === t.key && typeof t3Panel === "function" ? t3Panel(t3ItTask(t)) : "";
    var chosen = relay ? relay.skills : K.skills;
    var fbDoc = t && window.TTR && pwByName(t.key) ? TTR.doc(pwByName(t.key)) : "";   /* 📌 다음에도 적용할 기준 — 이 일 원래 대화 아래 접힌 한 줄(home-feedback-view.js) */
    var fb = fbDoc && typeof FBV === "object" ? FBV.slot({ doc: fbDoc, wk: r.wk, proj: r.proj, title: noT(r.title), kind: relay ? relay.kindTo : K.id, kindLabel: relay && relay.kind || K.label, skills: chosen }) : "";
    var guide = t ? thGuideHtml(r, t, relay ? TALKHUB.kindInfo(relay.kindTo) : K, { rv: thReview(r, t), run: thRunOf(t, r.wk), mineId: mine[0] && mine[0].id, sent: ((S.prio && S.prio.sent) || {})[t.key] }) : "";
    /* ⋯ 더보기 — Slack · T3 · 작업실 · 주소 복사 + Slack 글 연결(검증 요청 초안만) */
    var slk = '<div class="th-linkreq"><p class="th-hsub">🔗 Slack 글 연결 <span class="pill">연결 검증 전</span></p><p class="small muted">설정한 팀 · 채널의 원글이나 댓글 주소를 붙이면 검증 요청 초안만 만들어요 — 홈은 Slack 글을 자동으로 읽거나, 연결을 저장하거나, 보내지 않아요. 지금 원글 연결은 그대로예요.</p>' +
      '<div class="row"><input id="th-slu" type="url" inputmode="url" autocomplete="off" placeholder="https://…slack.com/…" aria-label="Slack 원글 · 댓글 주소"><button type="button" class="btn quiet" data-act="thslk" data-wk="' + esc(r.wk) + '">검증 요청 초안</button></div><div id="th-slo"></div></div>';
    var moreH = '<details class="th-more"' + (S.thMore === r.wk ? " open" : "") + ' data-wk="' + esc(r.wk) + '"><summary>⋯ 더보기<span class="th-ln"> · 협업</span> <span class="small muted th-lw">· 음성 · Slack · 듀엣 · 닷 · T3</span></summary><div class="row th-go th-go2">' + more.join("") + "</div>" +
      (t && r.state.main !== "done" ? TIDY.box(t.key) : "") + (t ? '<p class="small muted">보류 · 완료 · 다시 열기는 작업실 그 태스크에서 · 검수는 결재 한 장에서 — 여기서는 열기만 해요.</p>' : "") + (relay ? RELAY.html(relay, { skills: chosen, sync: RELAY.syncOf(S.tw, relay) }) : "") + slk + "</details>";
    h = h.replace("<!--th-go-->", (go.length ? '<div class="row th-go">' + go.join("") + "</div>" : "") + moreH);
    /* 🚪 이어갈 곳 · 🏢 맡을 부서 · 팀 — 한 줄(펼치면 고르기 · home-talkopen.js). 컴퓨터는 대화 위 · 폰은 대화 바로 아래(쓰는 칸 · 보내기가 첫 화면에) */
    h += guide + '<div class="th-col">' + thOpenHtml(r, t) + brief + stb + (bits.length ? '<div class="th-bits">' + bits.join("") + "</div>" : "") + panel + '<p class="small th-msg" id="th-msg" role="status"></p>';
    return h + '<div class="th-conv">' + conv + "</div>" + fb + "</div></section>";
  }
  function viewTalkHub() {
    var R = thRoute() || {}, B = thBuild(), c = TALKHUB.counts(thFiltered(B, R), S.thQ), P = thPick(B, R);
    if (thPaneFor !== location.hash) { thPaneFor = location.hash; S.thPane = R.wk || R.proj || R.skill || R.team || R.bad ? "room" : "list"; }   /* 폰 첫 화면은 「내 일」 — 주소가 일 · 프로젝트 · 방을 가리킬 때만 대화 쪽 */
    if (P.r && P.why === "id" && thRemembered !== P.r.wk) { thRemembered = P.r.wk; thRemember(P.r.wk); }
    var main = R.team || (R.bad && R.team === "") ? thTeamHome(R.team || "") : P.room ? thRoomHome(P.room) : P.proj ? thProjHome(P.proj, P.kind) : thRoomHtml(P);
    var bar = typeof secBar === "function" ? secBar(secCur()) : "";   /* 「업무」 탭 윗줄 — 대화 · 한눈에 · 맡긴 업무 · 오늘 할 일 · 제안 담기 · 말로 추가(home-nav.js) */
    return '<div class="th-app th-card' + (bar ? " th-hasbar" : "") + '" data-pane="' + esc(S.thPane) + '">' + bar + thSideHtml(B, c) + main + "</div>";   /* 윗줄은 컴퓨터에선 왼쪽 목록 위 · 폰은 맨 위(home-talkhub.css) — 대화 칸이 첫 화면에 보이게 */
  }
  var thPaneFor = null, thRemembered = "";
  /* 다 그린 뒤 — 넓은 화면 표시 · Slack 설정 한 번 · 목록 스크롤 · 프로젝트 주소면 그 방으로 · 쓰던 글 되살리기 */
  var thJumped = "";
  function thAfter() {
    var R = thRoute(), on = !!R && S.tab === "work" && !S.taskOpen;
    document.body.setAttribute("data-wv", on ? "talk" : "");
    thFitWatch();
    if (!on) { thJumped = ""; return; }
    thSlackLoad();
    var sc = document.getElementById("th-scroll"); if (sc && S.thScY) sc.scrollTop = S.thScY;
    var hs = location.hash;
    if (thJumped !== hs) {
      thJumped = hs;
      setTimeout(function () {
        var el = R.proj ? document.getElementById("th-p-" + tid(TALKHUB.nfc(R.proj))) : document.querySelector("#th-list .th-row.on") || (R.skill ? document.getElementById("th-k-" + tid(R.kind || "")) : null);
        var box = document.getElementById("th-scroll");
        if (el && box && box.scrollHeight > box.clientHeight + 4) { var y = el.getBoundingClientRect().top - box.getBoundingClientRect().top; if (y < 0 || y > box.clientHeight - 40) box.scrollTop += y - 60; S.thScY = box.scrollTop; }
      }, 60);
    }
    setTimeout(thDraftRestore, 0);
    setTimeout(function () { if (typeof FBV === "object") FBV.sync(); }, 0);   /* 📌 대화 칸이 자리에 붙은 뒤 후보 찾기 */
  }
  /* 컴퓨터 업무 대화방 — 대화 칸(.wt-body) 높이를 실제 자리로 잰다(home-talkhub.css ④ --th-fit): 쓰는 칸 · 보내기 아래 끝이 아래 탭 위 8px.
     2026-12-30 검수 회귀 — 짐작 수(100dvh − 690)가 소속 · 담당 줄 · 목적 카드 높이와 안 맞아 860 화면에서 메시지 30px · 쓰는 칸이 아래 탭 밑이었다.
     위 칸(카드 펼침 · 담당 줄 · 글 길이)이 바뀌면 다시 잰다(ResizeObserver · 창 크기). 폰 · 다른 화면은 값을 지워 예전 그대로.
     너무 낮은 창은 대화 칸 180 아래로 줄이지 않는다(그때는 화면을 내려 쓴다) */
  var thFitRO = null, thFitQ = 0, thFitOn = false;
  function thFit() {
    thFitQ = 0;
    var root = document.documentElement, wt = window.innerWidth >= 900 ? document.querySelector(".th-app.th-hasbar .th-col > .th-conv #wt.tt-wt") : null;
    var b = wt && wt.querySelector(".wt-body");
    if (!b || !b.getClientRects().length) { if (root.style.getPropertyValue("--th-fit")) root.style.removeProperty("--th-fit"); return; }
    var tabs = document.querySelector(".tabs"), t = tabs && tabs.getClientRects().length ? tabs.getBoundingClientRect().top : 0;
    var lim = t > window.innerHeight / 2 ? t : window.innerHeight;   /* 아래 탭(화면 아래 붙음) 윗선 — 없으면 화면 아래 */
    var v = Math.max(180, Math.floor(lim - 8 - (b.getBoundingClientRect().top + (window.scrollY || 0)))) + "px";   /* 맨 위로 올린 화면 기준 */
    if (root.style.getPropertyValue("--th-fit") !== v) root.style.setProperty("--th-fit", v);
  }
  function thFitSoon() { if (!thFitQ) thFitQ = requestAnimationFrame(thFit); }
  function thFitWatch() {
    if (!thFitOn) { thFitOn = true; window.addEventListener("resize", thFitSoon); }
    if (thFitRO) thFitRO.disconnect();
    var rm = document.getElementById("th-room"), col = rm && rm.querySelector(".th-col");
    if (rm && window.ResizeObserver) {
      thFitRO = thFitRO || new ResizeObserver(thFitSoon);
      [].forEach.call(rm.children, function (c) { thFitRO.observe(c); });
      if (col) [].forEach.call(col.children, function (c) { thFitRO.observe(c); });
    }
    thFit();
  }
  /* ⋯ 더보기 — 다시 그려도 연 채로(같은 일일 때만) */
  document.addEventListener("toggle", function (e) { var d = e.target; if (d && d.classList && d.classList.contains("th-more")) S.thMore = d.open ? d.getAttribute("data-wk") : ""; if (d && d.classList && d.classList.contains("th-bmore")) S.thBrief = d.open ? d.getAttribute("data-wk") : ""; }, true);
  /* 목록 칸 스크롤 — 다시 그려도 그 자리 */
  document.addEventListener("scroll", function (e) { if (e.target && e.target.id === "th-scroll") S.thScY = e.target.scrollTop; }, true);
  /* ---------- 쓰던 글 — 칸(대화 문서)마다 이 기기에. 보내면 지운다. 다른 방 글과 섞지 않는다 ---------- */
  var TH_DRAFT = "brainy-th-draft";
  function thDraftPut(doc, v) {
    var o = thLsGet(TH_DRAFT, {}) || {}; if (typeof o !== "object") o = {};
    if (v && v.trim()) o[doc] = { t: String(v).slice(0, 8000), at: Date.now() }; else delete o[doc];
    var ks = Object.keys(o).sort(function (a, b) { return o[b].at - o[a].at; }); ks.slice(30).forEach(function (k) { delete o[k]; });
    thLsPut(TH_DRAFT, Object.keys(o).length ? o : null);
  }
  function thDraftRestore() {
    if (typeof WT === "undefined" || !document.querySelector("#th-room #wt-in")) return;
    var doc = WT.cur(), ta = document.getElementById("wt-in"), o = thLsGet(TH_DRAFT, {}) || {};
    if (!doc || !ta || ta.value || !o[doc] || !o[doc].t || document.activeElement === ta) return;
    ta.value = o[doc].t; ta.dispatchEvent(new Event("input"));
  }
  document.addEventListener("input", function (e) {
    var el = e.target; if (!el || el.id !== "wt-in" || !el.closest || !el.closest("#th-room, .tt") || typeof WT === "undefined") return;
    var doc = WT.cur(); if (!doc) return;
    /* 다른 화면의 같은 태스크 대화에서도 기존 초안을 고치거나 보냈으면 함께 반영한다. */
    if (!el.closest("#th-room") && !(thLsGet(TH_DRAFT, {}) || {})[doc]) return;
    if (e.isTrusted || el.value) { thDraftPut(doc, el.value); return; }
    /* 앱이 칸을 비움 — 막 보냈을 때(마지막 내 말이 방금)나 /명령이면 지우고, 칸을 열며 비운 것은 남긴다 */
    var T = WT.turns() || [], me = T.filter(function (x) { return x.role === "user"; }).pop(), o = thLsGet(TH_DRAFT, {}) || {};
    if ((me && Date.now() - (Date.parse(me.at) || 0) < 5000) || (o[doc] && /^\//.test(o[doc].t))) thDraftPut(doc, "");
  }, true);   /* 잡기 단계 — WT 가 칸을 비울 때 쏘는 input 은 거품이 안 올라온다 */
  /* 찾기 — 조합 중엔 두고, 목록 칸만 바꾼다 */
  function thTyped(el) {
    S.thQ = el.value; S.thLog = null;
    var L = document.getElementById("th-list"), N = document.getElementById("th-new"), C = document.querySelector(".th-chips"), X = document.getElementById("th-box"), b = document.querySelector(".th-boxb .num");
    if (S.thBox) { if (X) X.innerHTML = thBoxHtml(); }
    else { if (L) L.innerHTML = thListHtml(); if (N) N.innerHTML = thNewHtml(); }
    if (C) C.outerHTML = thChips(TALKHUB.counts(thFiltered(thBuild(), thRoute() || {}), S.thQ));
    if (b) b.textContent = TALKHUB.inbox(thBuild(), S.thQ).length;
  }
  document.addEventListener("input", function (e) {
    var el = e.target; if (!el) return;
    if (el.id === "th-q" && !e.isComposing) thTyped(el);
    if (el.id === "th-log") S.thLog = { q: String(S.thQ || "").trim(), text: el.value };
    if (el.id === "th-nd") S.thND = el.value;
    if (el.id === "th-nq" && !e.isComposing) thNewTyped(el);
    if (el.id === "th-rlog") S.thRLog = { k: el.getAttribute("data-k"), text: el.value };
    if (el.id === "th-plog") S.thPLog = { k: el.getAttribute("data-k"), text: el.value };
  });
  document.addEventListener("compositionend", function (e) { var el = e.target; if (el && el.id === "th-q") thTyped(el); if (el && el.id === "th-nq") thNewTyped(el); });
  /* ＋ 새 일 — 쓰는 동안 비슷한 일 · 제안 글만 바꾼다(손으로 고친 제안 글은 그대로) */
  function thNewTyped(el) {
    S.thNQ = el.value;
    var sim = document.getElementById("th-nsim"), nd = document.getElementById("th-nd");
    if (sim) sim.innerHTML = thNewSim(S.thNQ);
    if (nd && S.thND == null) nd.value = thNewDraft(S.thNQ);
  }
  /* 주 소속과 함께 볼 방은 제안 글에서만 바꾼다. */
  document.addEventListener("change", function (e) {
    var el = e.target; if (!el || (el.id !== "th-pspace" && !(el.matches && el.matches(".th-related")))) return;
    var ta = document.getElementById("th-plog"); if (!ta) return;
    if (el.id === "th-pspace") {
      var lb = el.options[el.selectedIndex] ? el.options[el.selectedIndex].textContent : "기본방", line = "- 소속 방: " + lb + (el.value ? " (" + el.value + ")" : "");
      ta.value = /^- 소속 방: .*$/m.test(ta.value) ? ta.value.replace(/^- 소속 방: .*$/m, function () { return line; }) : ta.value + "\n" + line;
    }
    var primary = document.getElementById("th-pspace");
    document.querySelectorAll(".th-joint .th-related").forEach(function (box) {
      box.disabled = !!(primary && primary.value && box.dataset.own === primary.value);
      if (box.disabled) box.checked = false;
      if (box !== el && !box.disabled) return;
      var lines = ta.value.split("\n").filter(function (l) { return l !== box.value; });
      if (box.checked) lines.push(box.value);
      ta.value = lines.join("\n");
    });
    S.thPLog = { k: ta.getAttribute("data-k"), text: ta.value };
  });
  function thCopy(tx, msgId, okMsg) {
    var msg = document.getElementById(msgId), done = function (ok) { if (msg) msg.textContent = ok ? okMsg : "복사하지 못했어요 — 글을 길게 눌러 직접 복사해 주세요."; };
    if (!tx) { done(false); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tx).then(function () { done(true); }, function () { done(false); });
    else done(false);
  }
  function thAct(act, t) {
    if (/^th(way|team|duetcopy$|skmnew$)/.test(act)) return thOpenAct(act, t);   /* home-talkopen.js */
    if (act === "thorg") { thOrgOpen(t); return true; }
    if (act === "thf") { S.thF = t.getAttribute("data-f") || "open"; if (t.hasAttribute("data-clear")) S.thQ = ""; render(); return true; }
    if (act === "thintake") {
      if (!INTAKE._valid(S.thIntake)) return true;
      var req = INTAKE._items(S.thIntake).find(function (x) { return x.ts === t.getAttribute("data-ts"); });
      if (!req) return true;
      if ((S.thNQ || S.thND) && S.thNQ !== req.title) {
        if (!window.confirm("작성 중인 새 일 제안을 이 요청으로 바꿀까요?")) return true;
      }
      if (S.thNQ !== req.title) { S.thNQ = req.title; S.thND = null; }
      S.thNewOpen = true; S.thPane = "list"; render();
      var nq = document.getElementById("th-nq"); if (nq) nq.focus();
      return true;
    }
    if (act === "thnew") { S.thNewOpen = !S.thNewOpen; S.thPane = "list"; render(); if (S.thNewOpen) setTimeout(function () { var q = document.getElementById("th-nq"); if (q) q.focus(); }, 0); return true; }
    if (act === "thncopy") { var nd = document.getElementById("th-nd"); thCopy(nd ? nd.value : "", "th-nd-msg", "복사했어요 — 붙여 넣으면 /log 가 확인을 물어요(아직 아무것도 만들지 않았어요 · 지금 대화에 쓰지 않았어요)."); return true; }
    if (act === "thslk") {
      var su = document.getElementById("th-slu"), so = document.getElementById("th-slo"), X = TGUIDE.slackLink(su ? su.value : "", S.thSlack);
      if (!so) return true;
      so.innerHTML = X.ok ? '<p class="small">설정 안의 방(' + esc(X.place) + ")의 " + (X.reply ? "댓글" : "원글") + ' 주소예요 — <b>아직 연결 아님</b> · 검증 요청 초안만 만들었어요.</p><textarea id="th-sld" rows="6" aria-label="Slack 글 연결 검증 요청 초안">' + esc(TGUIDE.slackDraft(X, { wk: t.getAttribute("data-wk") || "" })) + '</textarea><div class="row end"><button type="button" class="btn" data-act="thslcopy">📋 검증 요청 복사</button></div><p class="small" id="th-sld-msg" role="status"></p>'
        : '<p class="small warn" role="status">' + esc(X.why) + " — 아무것도 만들지 않았어요.</p>";
      return true;
    }
    if (act === "thslcopy") { var sd = document.getElementById("th-sld"); thCopy(sd ? sd.value : "", "th-sld-msg", "복사했어요 — 맥에서 확인한 뒤에만 연결돼요(홈은 읽거나 저장하거나 보내지 않았어요)."); return true; }
    if (act === "thfill") { thFill(t.getAttribute("data-v") || "material"); return true; }
    if (act === "thfrom") { var fw = /#work\/talk\/id\/(wk-[0-9a-f]{8})$/.exec(t.getAttribute("href") || ""); if (fw) { S.thFrom = { wk: fw[1], h: t.getAttribute("data-from") || "#today/run" }; S.thSel = fw[1]; S.thWhy = "sel"; S.thPane = "room"; thRemember(fw[1]); } return true; }   /* 링크는 그대로 따라감(주소 바뀜) */
    if (act === "thbox") { S.thBox = !S.thBox; S.thPane = "list"; render(); return true; }
    if (act === "thpane") {
      var v = t.getAttribute("data-v") === "list" ? "list" : "room";
      if (v === "list") S.thRoomY = window.scrollY; S.thPane = v;
      var A = document.querySelector(".th-app"); if (A) A.setAttribute("data-pane", v); else render();
      window.scrollTo(0, v === "list" ? S.thListY || 0 : 0); return true;
    }
    if (act === "thsel") {
      var wk = t.getAttribute("data-wk") || ""; if (!TH_WK.test(wk)) return true;
      S.thListY = window.scrollY; S.thSel = wk; S.thWhy = "sel"; S.thPane = "room"; S.thNewOpen = false; S.thBox = S.thBox && !!t.closest("#th-box") ? S.thBox : false; thRemember(wk); thRemembered = wk;
      var to = thIdHref(wk);
      if (location.hash !== to) location.hash = to; else render();
      thPaneFor = to; setTimeout(function () { window.scrollTo(0, 0); }, 0);
      return true;
    }
    if (act === "thcopy") { var w = t.getAttribute("data-wk") || ""; thCopy(TSLACK.copyText(location.href, w), t.getAttribute("data-msg") || "th-msg", "복사했어요 — 번호와 이 일로 바로 오는 주소만 실었어요(제목 · 대화 없음). Slack 에는 직접 붙여 넣어요."); return true; }
    if (act === "thplog") { var tp = document.getElementById("th-plog"); thCopy(tp ? tp.value : "", "th-plog-msg", "복사했어요 — 붙여 넣으면 /log 가 확인을 물어요(아직 아무것도 만들지 않았어요)."); return true; }
    if (act === "thlogcopy") { var ta = document.getElementById("th-log"); thCopy(ta ? ta.value : "", "th-log-msg", "복사했어요 — 붙여 넣으면 /log 가 확인을 물어요(아직 아무것도 만들지 않았어요)."); return true; }
    if (act === "throomlog") { var tr = document.getElementById("th-rlog"); thCopy(tr ? tr.value : "", "th-rlog-msg", "복사했어요 — 붙여 넣으면 /log 가 확인을 물어요(아직 아무것도 만들지 않았어요)."); return true; }
    if (act === "thboxlog") {
      var r = thIdx(thBuild())[t.getAttribute("data-wk") || ""]; if (!r) return true;
      var tx = TALKHUB.logDraft({ text: noT(r.title) + " — 실습에서 나온 일 이어서", proj: r.proj, kindLabel: TALKHUB.kindInfo(r.kindId).label, skills: TALKHUB.kindInfo(r.kindId).skills, from: "Brainy 홈 업무 대화 · 승인 · 막힘 · " + r.wk });
      var m = document.querySelector(".th-boxh"); if (m) m.id = "th-box-msg";
      thCopy(tx, "th-box-msg", "/log 제안을 복사했어요 — 붙여 넣으면 /log 가 확인을 물어요(만들거나 완료로 적지 않았어요).");
      return true;
    }
    return false;
  }
