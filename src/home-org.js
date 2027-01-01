  /* ---------- 🗂 세부 조직도 — 화면 맨 위 고정 줄의 「조직도」 단추(#hm-org · data-act="thorg")로 바로 여는 창 (2026-12-29)
     · 한곳에서: 프로젝트 › 실제 전문방(부서) › 업무 대화. 지금 대화가 있는 프로젝트 · 방은 펼치고 나머지는 접는다. 찾기 칸 하나.
     · (같은 날 더함) Slack 소속 방이 있는 프로젝트는 프로젝트 › 채널 · 사업 › 검수 단계 › 업무 대화 — 맨 위 바로 찾기 칩, 콘텐츠는 관문 네 단계(관제 편 상태 그대로),
       광고 · 일반은 상태 줄. 공통 · 미분류 · 보류 · 끝 · ↗ 관련 바로가기 칸. 전문방 묶음은 그 안 「전문방별로 보기」. 계산은 org-flow.js.
     · 맨 위 「지금 여기」: 프로젝트 · 원래 방 · 지금 보는 방(다르면 둘 다) · 담당 · 검수 자리 · 일 번호(wk) · 업무 번호.
     · 맨 아래 「공통 전문방 15곳 · 스킬」 하나 — 방마다 #work/talk/skill/<id>.
     · 하는 일은 열기 · 이동 · 닫기뿐. 승인 · 발송 · 상태 변경 없음. 이동은 thAct("thsel") 그대로(쓰던 글은 칸마다 남음).
       지금 대화와 같은 일을 누르면 닫기만. 답변 중에도 열린다(대화 칸 · 쓰는 칸을 건드리지 않음).
     · 폰 · 컴퓨터 모두 화면 위쪽 여백을 두고 겹쳐 뜨는 창 — 둘 다 <dialog> showModal(포커스 가둠 · Esc 닫기 · 닫으면 누른 단추로 포커스).
     home-talkhub.js의 thAct에서 연다. ---------- */
  var thOrgS = { dlg: null, from: null, wk: "", q: "", comp: false, tm: 0 };
  function thOrgTask(r) { try { return r && r.src === "task" && typeof taskByKey === "function" ? taskByKey(r.key) : null; } catch (e) { return null; } }
  function thOrgCur(wk) {
    var B = thBuild(), idx = thIdx(B), R = thRoute() || {};
    if (!wk && !R.proj && !R.skill && thRoute()) wk = S.thSel || "";
    if (!wk && !thRoute()) {
      var pm = /^#work\/p\/([^/]+)$/.exec(location.hash), tt = document.querySelector("#app .tt.on[data-ttn]");
      if (pm) try { R.proj = decodeURIComponent(pm[1]); } catch (e) {}
      var row = tt && thDestOfName(tt.getAttribute("data-ttn"));
      if (row && (!R.proj || R.proj === row.group)) wk = row.wk;
    }
    var r = wk ? idx[wk] || null : null;
    return { B: B, r: r, wk: r ? r.wk : "", R: R };
  }
  function thOrgKindLabel(id) { var k = TALKHUB.kindInfo(id); return k.icon + " " + k.label; }
  function thOrgHere(C) {
    var r = C.r, R = C.R, h = [];
    if (!r) {
      var where = R.skill ? "공통 전문방 · " + thOrgKindLabel(R.kind) : R.proj ? "📁 " + thOrgProject(R.proj) + (R.kind && TALKHUB.isKind(R.kind) ? " › " + thOrgKindLabel(R.kind) : " · 프로젝트 방") : "고른 업무 대화 없음";
      return '<section class="tho-here" aria-label="지금 여기"><h3 class="tho-h">지금 여기</h3><p class="tho-path"><b>' + esc(where) + '</b></p><p class="small">아래 목록에서 업무 대화를 고르면 그 일의 원래 방으로 가요.</p></section>';
    }
    var orig = TALKHUB.kindInfo(r.kindId), t = thOrgTask(r), pn = r.group || r.proj || "단독 태스크";
    var active = thRelayWork(r), K = active ? TALKHUB.kindInfo(active.kindTo) : orig;
    var rv = t ? thReview(r, t) : null, check = active && active.check !== (rv && rv.label) && active.check || K.gate;
    h.push('<section class="tho-here" aria-label="현재 대화"><h3 class="tho-h">현재 대화</h3>');
    h.push('<p class="tho-path"><span class="tho-crumb">' + esc(thOrgProject(pn)) + '</span> › <span class="tho-crumb">' + esc(orig.label) + '</span>' + ' › <b>' + esc(thOrgConvo(r)) + '</b>' + '</p><strong class="tho-title">' + esc(noT(r.title)) + '</strong>');
    h.push('<dl class="tho-dl"><dt>현재 담당</dt><dd>' + esc(thOrgRoomName(K)) + (K.id !== orig.id ? " (전환)" : "") + '</dd>');
    if (rv && rv.href) h.push('<dt>검수</dt><dd><a href="' + esc(rv.href) + '" data-tho="nav">' + esc(rv.label) + ' ↗</a></dd>');
    var at = thOrgSpaceOf(C, r);   /* 📺 채널 · 사업 — 근거가 있을 때만. 단계는 관제 편 상태 그대로 */
    if (at) {
      var sx = at.s ? (at.pl.content ? "📺 " : "🏷 ") + at.s.label + " · " + (THO_WHY[at.item.why] || "") : at.how === "set" ? "🧩 공통 · 기본방 (Slack 지정)" : "❔ 미분류 — 채널 · 사업 근거 없음";
      h.push('<dt>' + (at.pl.content ? "채널" : "사업") + '</dt><dd>' + (at.s ? '<button type="button" class="tho-lk" data-tho="jump" data-oid="' + thOrgOid("sp:" + at.pl.name, at.s.key) + '">' + esc(sx) + "</button>" : esc(sx)) + "</dd>");
      if (at.pl.content && at.s) {
        var it = at.item, g = it.gate, hg = it.w ? thOrgCwHref(it.b, it.w, g && g.n) : "";
        h.push('<dt>검수 단계</dt><dd>' + (g ? thOrgGateChip(g) + (hg ? ' <a href="' + esc(hg) + '" data-tho="nav">관제 편 「' + esc(it.w.title) + '」 ↗</a>' : "") : '<span class="muted">단계 미확인 — 이어진 관제 편이 없어요</span>') + "</dd>");
      }
    }
    h.push('</dl><details class="tho-extra"><summary>스킬·검수 기준과 일 번호</summary>');
    h.push('<p>' + thPill(r) + ' · <code>' + esc(r.wk) + '</code></p>');
    if (active && active.goal) h.push('<p>개선 목표 · ' + esc(active.goal) + '</p>');
    if (K.skills.length || (active && active.skill)) h.push('<p>스킬 후보 · ' + esc(active && active.skill || K.skills.join(" · ")) + '</p>');
    if (K.how) h.push('<p>' + esc(K.how) + '</p>');
    if (check) h.push('<p>검수 기준 · ' + esc(check) + '</p>');
    h.push('</details></section>');
    return h.join("");
  }
  /* 이 줄을 누르면 열리는 실제 대화 이름 — home-talkhub.js thDest(광고 실습 과 · 이 일의 전용 대화 · 업무판)와 같은 판정. 담당 전환이면 「지금 담당」도 */
  function thOrgConvo(r) {
    var d = typeof thDest === "function" ? thDest(r) : null; if (!d) return "";
    return (d.now ? "지금 담당 " + d.now.label + " · " : "") + d.tx;
  }
  function thOrgProject(g) { return thIsSolo(g) && typeof grpLabel === "function" ? grpLabel(g) : g; }
  function thOrgRoomName(K) {
    var tm = thTeam(K);
    return (tm && tm !== "공통" ? tm + " · " : "") + K.label;
  }
  function thOrgMatch(r, q) {
    if (!q) return true;
    var k = TALKHUB.kindInfo(r.kindId), names = [thOrgConvo(r), noT(r.title), r.wk, r.proj, thOrgProject(r.group || r.proj || "단독 태스크"), thOrgRoomName(k), k.skills.join(" ")];
    (r.ops || []).forEach(function (o) { names.push(o.id); });
    if (r.src === "task" && dpGet(DP_LS + r.wk, null)) {
      var active = thRelayWork(r);
      if (active) names.push(thOrgRoomName(TALKHUB.kindInfo(active.kindTo)), active.skills.join(" "), active.skill);
    }
    var key = TALKHUB.nfc(names.join(" ")).toLowerCase();
    return q.split(/\s+/).every(function (w) { return key.indexOf(w) >= 0; });
  }
  /* ---------- 📺 채널 · 사업별 (2026-12-29 동욱 「왜 조직도에 하부 내 채널별들로 태스크들이 없는거야? 내 워크플로우 검수단계에 절차대로 되는 느낌으로 조직을 다시짜」)
     Slack 소속 방(spaces)이 있는 프로젝트는 프로젝트 › 채널 · 사업 › 검수 단계 › 업무 대화. 계산은 org-flow.js(ORGFLOW.place) — 여기는 재료 모으기와 그리기만.
     재료: Slack 설정(S.thSlack — routes · spaces) · 허브 본문(S.proj[].body 의 「채널 점검표」) · 관제 편(S.cw — 관문 상태) · 태스크 노트 본문(S.proj[].tasks[].body 의 관제 편 링크)
     · 허브 채널 기록(맥 snapshot l3.hubs[허브].orgChannels — hubOf) · 대본 확인 대기(첫 화면과 같은 셈 HFIRST.scripts + 기획 앱 설정 S.hfSets).
     Slack 방이 없어도 허브 채널 기록이 있으면 그 프로젝트를 채널별로(프로젝트 줄이 없는 허브도 칸을 만든다).
     승인 · 단계 · 상태는 바꾸지 않는다 — 보기와 이동만. */
  var thOrgPM = { sig: null, out: {} };
  function thOrgHub(name) {
    var k = TALKHUB.nfc(name), b = "";
    Object.keys(S.proj || {}).forEach(function (id) { var P = S.proj[id] || {}; if (!b && TALKHUB.nfc(P.name) === k) b = String(P.body || ""); });
    return b;
  }
  function thOrgTaskBody(key) {
    var b = "";
    Object.keys(S.proj || {}).forEach(function (id) { ((S.proj[id] || {}).tasks || []).forEach(function (t) { if (!b && t && tkey(t.title) === key) b = String(t.body || ""); }); });
    return b;
  }
  /* 이 일과 이어진 관제 편 — 태스크 노트 링크에 편 열쇠가 그대로 있거나, 태스크 제목에 편 제목이 있을 때만(cwMatch 의 편 판정). 채널 이름만 맞는 것은 잇지 않는다 */
  function thOrgCwOf(r) {
    if (!r || r.src !== "task" || !S.cw || !S.cw.length) return null;
    var m = ORGFLOW.workOfBody(thOrgTaskBody(r.key), S.cw);
    if (m) return { b: m.b, w: m.w, why: "태스크 노트의 관제 편 링크" };
    var t = thOrgTask(r), x = t && typeof cwMatch === "function" ? cwMatch(t) : null;
    return x && x.w ? { b: x.b, w: x.w, why: "태스크 제목에 편 제목" } : null;
  }
  /* 허브 채널 기록 — 맥이 올린 l3.hubs[허브].orgChannels. 없거나 꼴이 틀리면 null(짐작하지 않음) */
  function thOrgHubCh(name) {
    var h = null; try { h = typeof hubOf === "function" ? hubOf(name) : null; } catch (e) { h = null; }
    var L = h && Array.isArray(h.orgChannels) ? h.orgChannels.filter(function (c) { return c && typeof c.label === "string" && Array.isArray(c.tasks); }) : [];
    return L.length ? L : null;
  }
  /* 관제 · 기획 앱 자료 상태 — ok · load(아직 안 옴) · err(못 읽음). 0 · 없음과 구별해 안내 · 다시 시도 */
  function thOrgCwSt() { return S.cwErr || (S.cwAt && !S.cw) ? "err" : !S.cw ? "load" : "ok"; }
  function thOrgScrSt(k) {
    var st = thOrgCwSt(); if (st !== "ok") return st;
    var b = S.cw.filter(function (x) { return x.id === k; })[0]; if (!b || !b.scr || !b.scr.length) return "ok";
    var x = (S.hfSetSt || {})[k]; return x === "err" ? "err" : x === "ok" ? "ok" : "load";
  }
  /* 대본 확인 대기 — 첫 화면 「이번에 찍을 대본」과 같은 셈(비활성 · 보관 · 이미 컨펌 · 제작 들어간 대본은 뺌) */
  function thOrgScripts() {
    var by = {}; if (!S.cw || typeof HFIRST === "undefined") return by;
    HFIRST.scripts(S.cw, S.hfSets || {}).forEach(function (x) { (by[x.bid] = by[x.bid] || []).push({ key: x.key, title: x.title, week: x.week, href: typeof hfHref === "function" ? hfHref(x) : "" }); });
    return by;
  }
  function thOrgOff(k) { var b = (S.cw || []).filter(function (x) { return x.id === k; })[0]; return !!(b && typeof HFIRST !== "undefined" && HFIRST.off(b, (S.hfSets || {})[k])); }
  function thOrgPlaces(B) {
    if (typeof ORGFLOW === "undefined") return {};
    var c = typeof TSLACK !== "undefined" ? S.thSlack || null : null, d = typeof l3D === "function" ? l3D() : null;
    var sig = [B, c, S.cw, S.proj, d, S.hfV, S.cwErr];
    if (thOrgPM.sig && sig.every(function (v, i) { return v === thOrgPM.sig[i]; })) return thOrgPM.out;
    var all = thAllRows(B), idx = thIdx(B), out = {}, scr = thOrgScripts(), used = [];
    var okRoute = function (r) { return c && r && r.src === "task" ? TSLACK.routeOf(c, r.wk, r.proj, r.title).r : null; };
    var one = function (name, virt) {
      var SP = c ? TSLACK.spaces(c, name) : [], hub = thOrgHubCh(name); if (!SP.length && !hub) return;
      var key = TALKHUB.nfc(name), rows = all.filter(function (r) { return TALKHUB.nfc(r.group || r.proj) === key; });
      var others = all.filter(function (r) { return r.src === "task" && TALKHUB.nfc(r.group || r.proj) !== key; });
      var M = c ? TSLACK.routed(c, name) : { rel: {} }, relIn = Object.keys(M.rel).map(function (wk) { var r = idx[wk]; return okRoute(r) ? { r: r, from: M.rel[wk].from, spaces: M.rel[wk].spaces } : null; }).filter(Boolean);
      var ck = ORGFLOW.checklist(thOrgHub(name)), cp = (c && c.projects[TSLACK.norm(name)]) || {};
      var content = ORGFLOW.isContent(ck, Object.keys(cp.rooms || {})) || !!(hub && hub.some(function (h) { return ORGFLOW.brandOfLabel(h.label, S.cw || []); }));
      out[key] = ORGFLOW.place({ project: name, spaces: SP, content: content, rows: rows, others: others, relIn: relIn, check: ck, brands: S.cw || [], hub: hub,
        route: c ? function (r) { var x = okRoute(r); return x ? { space: x.space, related: x.related } : null; } : null, cwOf: thOrgCwOf,
        off: thOrgOff, scripts: scr, scrState: thOrgScrSt });
      out[key].name = name; out[key].virt = !!virt;
    };
    B.projects.forEach(function (P) {
      if (P.solo || !P.proj) return;
      try { var h = typeof hubOf === "function" ? hubOf(P.name) : null; if (h) used.push(h); } catch (e) {}
      one(P.name);
    });
    /* 업무 대화 줄이 하나도 없는 허브도 채널 기록이 있으면 — 프로젝트 칸을 만든다(보관 기록 · 예전 프로젝트 대화 바로가기) */
    if (d) Object.keys(d.hubs).forEach(function (k) { var h = d.hubs[k]; if (h && Array.isArray(h.orgChannels) && h.orgChannels.length && used.indexOf(h) < 0 && !out[TALKHUB.nfc(k)]) one(k, true); });
    thOrgPM = { sig: sig, out: out };
    return out;
  }
  /* 이 일의 소속 칸 — { pl, s, item, how } | null */
  function thOrgSpaceOf(C, r) {
    if (!r) return null;
    var pl = thOrgPlaces(C.B)[TALKHUB.nfc(r.group || r.proj)]; if (!pl) return null;
    for (var i = 0; i < pl.spaces.length; i++) {
      var s = pl.spaces[i], it = s.open.concat(s.closed).filter(function (x) { return x.r && x.r.wk === r.wk; })[0];
      if (it) return { pl: pl, s: s, item: it };
    }
    if (pl.common.set.some(function (x) { return x.wk === r.wk; })) return { pl: pl, s: null, how: "set" };
    if (pl.common.none.some(function (x) { return x.wk === r.wk; })) return { pl: pl, s: null, how: "none" };
    return null;
  }
  var THO_WHY = { slack: "Slack 소속 방 지정", check: "허브 채널 점검표 · 채널 기록", cw: "관제 편과 이어짐", hub: "허브 채널 기록" };
  function thOrgCwHref(b, w, n) {
    var a = typeof appByKey === "function" ? appByKey("cw") : null; if (!a || !b) return "";
    return a.url + (w ? "#w/" + encodeURIComponent(b.id) + "/" + encodeURIComponent(w.key) + (n && n <= 4 ? "/" + n : "") : "#b/" + encodeURIComponent(b.id));
  }
  function thOrgGateChip(g) {
    if (!g) return "";
    if (g.blocked) return '<span class="tho-g tho-g-me">📮 게시 막힘 ' + esc(g.blocked) + '곳</span>';
    if (g.legacy) return '<span class="tho-g tho-g-unk">옛 틀 편 · 단계 미확인</span>';
    return '<span class="tho-g tho-g-' + esc(g.s) + '">' + esc(g.name + " · " + g.sub) + (g.paused ? " · ⏸ 멈춤" : "") + "</span>";
  }
  function thOrgOid(a, b) { return esc(a + "\u0001" + (b || "")); }
  function thOrgItem(x, C, opt) {
    opt = opt || {};
    if (x.kind === "work") {
      var hw = thOrgCwHref(x.b, x.w, x.gate && x.gate.n);
      return '<li class="tho-it">' + (hw ? '<a class="tho-row tho-ep" href="' + esc(hw) + '" data-tho="nav">' : '<span class="tho-row tho-ep">') + '<span class="tho-t">🎬 편 「' + esc(x.w.title) + "」</span>" + thOrgGateChip(x.gate) +
        '<span class="tho-to">관제 편 — 이어진 업무 대화 없음' + (x.w.next ? " · 다음: " + esc(x.w.next) : "") + (hw ? " · 관제에서 열기 ↗" : "") + "</span>" + (hw ? "</a>" : "</span>") + "</li>";
    }
    var r = x.r, me = !opt.rel && !x.old && C.r && r.wk === C.r.wk, t = thOrgTask(r), rv = t ? thReview(r, t) : null, active = r.src === "task" ? thRelayWork(r) : null;
    var K = active ? TALKHUB.kindInfo(active.kindTo) : TALKHUB.kindInfo(r.kindId), next = r.next || (x.w && x.w.next) || "";
    var acts = [];
    if (x.w) { var hc = thOrgCwHref(x.b, x.w, x.gate && x.gate.n); if (hc) acts.push('<a class="tho-act" href="' + esc(hc) + '" data-tho="nav">🎬 관제 ' + esc(x.gate && !x.gate.legacy ? x.gate.name : "편") + " ↗</a>"); }
    if (rv && rv.href) acts.push('<a class="tho-act" href="' + esc(rv.href) + '" data-tho="nav">🔍 검수 · ' + esc(rv.label) + " ↗</a>");
    var why = opt.rel ? "↗ 관련 · " + (x.from ? esc(thOrgProject(x.from)) + " 소속" : "같은 프로젝트 공통 일") + " · 셈에 안 넣음" : x.why ? "근거 · " + esc(THO_WHY[x.why] || x.why) : "";
    if (x.old) why += " · 원래 대화는 예전 프로젝트 「" + esc(thOrgProject(x.old.from || "단독 태스크")) + "」" + (x.old.status ? " · 허브 상태 " + esc(x.old.status) : "");
    return '<li class="tho-it' + (me ? " on" : "") + '"><button type="button" class="tho-row' + (me ? " on" : "") + '" data-tho="go" data-wk="' + esc(r.wk) + '"' + (me ? ' aria-current="true"' : "") + '>' +
      '<span class="tho-t">' + (me ? "👉 " : "") + esc(noT(r.title)) + "</span>" + thPill(r) + (x.gate ? thOrgGateChip(x.gate) : "") +
      '<span class="tho-to">→ ' + esc(thOrgConvo(r)) + "</span></button>" +
      '<p class="tho-meta">담당 ' + esc(thOrgRoomName(K)) + " · 다음 할 일 " + (next ? esc(next) : '<span class="muted">적힌 것 없음</span>') + (why ? ' · <span class="muted">' + why + "</span>" : "") + "</p>" +
      (acts.length ? '<p class="tho-acts">' + acts.join("") + "</p>" : "") + "</li>";
  }
  /* 채널 칸 · 바로 찾기 칩의 수 — 건(일) 수와 따로: ✋ 확인 대기 · 🛠 고칠 곳 · 🔍 검수 중 · 📮 게시 차례(게시 남음 · 막힘) · 📝 대본 확인 대기 */
  function thOrgBadges(s, pl, chip) {
    var W = s.wait, bd = function (cls, ic, name, n) { return '<span class="tho-bd' + (cls ? " " + cls : "") + '"' + (chip ? ' aria-label="' + name + " " + n + '"' : "") + ">" + ic + (chip ? "" : " " + name + " ") + n + "</span>"; };
    var h = (W.me ? bd("tho-bd-me", "✋", "확인 대기", W.me) : "") + (W.fix ? bd("tho-bd-fix", "🛠", "고칠 곳", W.fix) : "") + (!chip && W.review ? bd("", "🔍", "검수 중", W.review) : "") + (W.turn ? bd("tho-bd-turn", "📮", "게시 차례", W.turn) : "");
    if (pl.content && !s.off) {
      if (s.scrSt === "load") h += '<span class="tho-bd tho-bd-wait" aria-label="대본 확인 대기 불러오는 중">📝' + (chip ? "" : " 대본 ") + "…</span>";
      else if (s.scrSt === "err") h += '<span class="tho-bd tho-bd-err" aria-label="대본 자료 못 읽음">📝' + (chip ? "" : " 대본 ") + "못 읽음</span>";
      else if (s.scripts.length) h += bd("tho-bd-scr", "📝", "대본 확인 대기", s.scripts.length);
    }
    if (s.off) h += '<span class="tho-bd tho-bd-off"' + (chip ? ' aria-label="비활성 채널"' : "") + ">⏸" + (chip ? "" : " 비활성") + "</span>";
    return h;
  }
  /* 📝 대본 확인 대기 — 채널 펼친 첫 자리, ② 촬영 전 앞. 하나면 바로, 여럿이면 접어서. 기획 앱 그 대본으로 */
  function thOrgScrHtml(pl, s, scr, q) {
    if (s.off) return "";
    var head = '<h5 class="tho-ln">📝 대본 확인 대기 <span class="muted">· ② 촬영 전 앞 — 기획 앱에서 컨펌하면 촬영 준비로</span>';
    if (s.scrSt === "load") return '<div class="tho-scr">' + head + '<b class="num">…</b></h5><p class="tho-empty" role="status">기획 앱 대본 자료를 불러오는 중이에요…</p></div>';
    if (s.scrSt === "err") return '<div class="tho-scr">' + head + '<b class="num">?</b></h5><p class="tho-empty tho-warn">대본 자료를 못 읽었어요 — 0편이 아니에요. <button type="button" class="tho-act" data-tho="retry">다시 읽기</button></p></div>';
    if (!scr.length) return "";
    var li = function (x) { return '<li class="tho-it"><a class="tho-row tho-scrrow" href="' + esc(x.href) + '" data-tho="nav"><span class="tho-t">📝 「' + esc(x.title || "제목 없음") + "」</span>" + '<span class="tho-to">' + (x.week ? esc(x.week) + " · " : "") + "기획 앱 대본 열기 ↗</span></a></li>"; };
    var body = scr.length === 1 ? "<ul>" + li(scr[0]) + "</ul>" : '<details class="tho-scrl" data-oid="' + thOrgOid("sc:" + pl.name, s.key) + '"' + (q ? " open" : "") + '><summary>대본 ' + scr.length + "편 보기 <span class=\"muted\">· " + esc(scr[0].title) + " 외</span></summary><ul>" + scr.map(li).join("") + "</ul></details>";
    return '<div class="tho-scr">' + head + '<b class="num">' + scr.length + "</b></h5>" + body + "</div>";
  }
  function thOrgSpaceHtml(pl, s, C, q, isCurP) {
    var brand = pl.content && (S.cw || []).find(function (b) { return b.id === s.key; });
    var names = [s.label, s.hub && s.hub.label, brand && brand.name, brand && brand.alias].filter(Boolean);
    var lab = TALKHUB.nfc(names.join(" ")).toLowerCase(), all = !q || q.split(/\s+/).every(function (w) { return lab.indexOf(w) >= 0; });
    var keep = function (x) { return all || (x.kind === "work" ? TALKHUB.nfc(x.w.title).toLowerCase().indexOf(q) >= 0 : thOrgMatch(x.r, q)); };
    var lanes = s.lanes.map(function (L) { return { L: L, items: L.items.filter(keep) }; }), closed = s.closed.filter(keep), rel = s.rel.filter(keep);
    var arch = s.arch.filter(function (x) { return all || TALKHUB.nfc(x.title + " " + x.status + " 보관 기록").toLowerCase().indexOf(q) >= 0; });
    var scr = s.scripts.filter(function (x) { return all || TALKHUB.nfc(x.title).toLowerCase().indexOf(q) >= 0; });
    var hit = lanes.reduce(function (a, x) { return a + x.items.length; }, 0) + closed.length + rel.length + arch.length + (q ? scr.length : 0);
    if (q && !hit && !all) return { html: "", n: 0 };
    var cur = !!(C.r && s.rows.some(function (r) { return r.wk === C.r.wk; })), icon = pl.content ? "📺 " : "🏷 ";
    var h = '<details class="tho-sp' + (cur ? " tho-cur" : "") + '" data-oid="' + thOrgOid("sp:" + pl.name, s.key) + '"' + (cur || q ? " open" : "") + '><summary><span class="tho-pn">' + icon + esc(s.label) + '</span><b class="num">' + s.n + "건</b>" +
      (s.works.length ? '<span class="tho-sk0">편 ' + s.works.length + "</span>" : "") + thOrgBadges(s, pl, false) + (cur ? '<span class="tho-tag">지금</span>' : "") + "</summary>";
    var links = [];
    if (s.href) links.push('<a class="tho-act" href="' + esc(s.href) + '" target="_blank" rel="noopener" data-tho="ext">💬 Slack 채널 ↗</a>');
    if (pl.content) { var hb = brand && thOrgCwHref(brand, null); if (hb) links.push('<a class="tho-act" href="' + esc(hb) + '" data-tho="nav">🎬 관제 채널 ↗</a>'); }
    if (links.length) h += '<p class="tho-acts">' + links.join("") + "</p>";
    if (brand && brand.name && brand.name !== s.label) h += '<p class="small muted">관제 이름 · ' + esc(brand.name) + '</p>';
    if (s.off) h += '<p class="small muted tho-note2">⏸ 비활성 채널 — 확인 대기 · 대본 대기 수에서 뺐어요(기획 앱 설정). 편 · 일은 아래에 그대로 있어요.</p>';
    if (s.hub) h += '<p class="small tho-hubsum">🔗 허브 채널 기록 ' + s.hub.n + "건" + (s.hub.done ? " · 완료 " + s.hub.done : "") + (s.hub.hold ? " · 보류 " + s.hub.hold : "") + "</p>";
    var cwSt = pl.content ? thOrgCwSt() : "ok";
    /* 관제 자료가 아직 안 왔거나 못 읽었으면 칸마다 한 번만 알린다 — 관문 · 대본 수가 0 · 없음으로 보이지 않게 */
    if (cwSt === "load") h += '<p class="tho-empty" role="status">관제 편 · 기획 앱 대본 자료를 불러오는 중이에요…</p>';
    else if (cwSt === "err") h += '<p class="tho-empty tho-warn">관제 편 · 대본 자료를 못 읽었어요 — 편 · 대본이 없는 게 아니에요. <button type="button" class="tho-act" data-tho="retry">다시 읽기</button></p>';
    else if (pl.content) h += thOrgScrHtml(pl, s, scr, q);
    lanes.forEach(function (x) {
      var L = x.L;
      if (!pl.content && !x.items.length) return;
      if (L.id === "unknown" && !x.items.length) return;
      h += '<div class="tho-lane tho-lane-' + esc(L.id) + '"><h5 class="tho-ln">' + esc(L.name) + (L.what ? ' <span class="muted">· ' + esc(L.what) + "</span>" : "") + '<b class="num">' + (cwSt === "ok" || x.items.length ? x.items.length : "…") + "</b></h5>";
      if (pl.content && x.items.length && L.n >= 1 && L.n <= 4) h += '<p class="tho-flow" aria-label="이 단계 절차">🤖 만들기 → 🔍 에이전트 검수 → ✋ 내 확인 <span class="muted">(고칠 곳이면 수정 → 재검수)</span></p>';
      if (x.items.length) h += "<ul>" + x.items.map(function (it) { return thOrgItem(it, C); }).join("") + "</ul>";
      else if (cwSt !== "ok") h += '<p class="tho-empty">' + (cwSt === "load" ? "불러오는 중…" : "못 읽음 — 위에서 다시 읽기") + "</p>";
      else if (L.n === 2 && s.scripts.length) h += '<p class="tho-empty">' + "편은 아직 없음 · 위 📝 대본 확인 대기 " + s.scripts.length + "편이 이 단계로 이어져요" + "</p>";
      h += "</div>";
    });
    if (closed.length) h += '<details class="tho-closed" data-oid="' + thOrgOid("cl:" + pl.name, s.key) + '"' + (q || (C.r && closed.some(function (x) { return x.r.wk === C.r.wk; })) ? " open" : "") + '><summary>⏸ 보류 · ✓ 끝 <b class="num">' + closed.length + "</b></summary><ul>" + closed.map(function (it) { return thOrgItem(it, C); }).join("") + "</ul></details>";
    if (arch.length) h += '<details class="tho-closed tho-arch" data-oid="' + thOrgOid("ar:" + pl.name, s.key) + '"' + (q ? " open" : "") + '><summary>🗄 보관 기록 <span class="muted">· 앱에 대화 없음 — 제목 · 상태만</span> <b class="num">' + arch.length + "</b></summary><ul>" + arch.map(function (x) {
      return '<li class="tho-it tho-rec"><span class="tho-t">' + esc(x.title) + '</span><span class="tho-st">' + esc(x.status || "상태 없음") + (x.archived ? " · 보관함" : "") + "</span>" + (x.many > 1 ? '<span class="small muted">같은 이름 대화가 ' + x.many + "곳이라 잇지 않았어요</span>" : "") + "</li>";
    }).join("") + "</ul></details>";
    if (rel.length) h += '<div class="tho-lane tho-rel"><h5 class="tho-ln">↗ 관련 바로가기 <span class="muted">· 주 소속은 다른 곳 — 같은 일 · 같은 대화</span><b class="num">' + rel.length + "</b></h5><ul>" + rel.map(function (it) { return thOrgItem(it, C, { rel: true }); }).join("") + "</ul></div>";
    return { html: h + "</details>", n: hit };
  }
  function thOrgCommonHtml(pl, C, q, label, rows, how) {
    var list = rows.filter(function (r) { return thOrgMatch(r, q); }); if (!list.length) return { html: "", n: 0 };
    var cur = !!(C.r && list.some(function (r) { return r.wk === C.r.wk; }));
    var open = list.filter(function (r) { return r.state.main !== "hold" && r.state.main !== "done"; }), closed = list.filter(function (r) { return open.indexOf(r) < 0; });
    var item = function (r) { return thOrgItem({ kind: "task", r: r }, C); };
    var h = '<details class="tho-sp tho-common' + (cur ? " tho-cur" : "") + '" data-oid="' + thOrgOid("cm:" + pl.name, how) + '"' + (cur || q ? " open" : "") + '><summary><span class="tho-pn">' + esc(label) + '</span><b class="num">' + list.length + "건</b>" + (cur ? '<span class="tho-tag">지금</span>' : "") + "</summary>";
    h += '<p class="small muted">' + (how === "set" ? "Slack 에서 기본방(여러 채널 · 사업 공통)으로 지정한 일 — 함께 볼 방은 각 칸에 ↗ 바로가기로 있어요." : "채널 · 사업을 정한 근거(Slack 지정 · 허브 점검표 · 관제 편)가 없는 일 — 짐작해 넣지 않았어요.") + "</p>";
    if (open.length) h += "<ul>" + open.map(item).join("") + "</ul>";
    if (closed.length) h += '<details class="tho-closed"' + (q ? " open" : "") + '><summary>⏸ 보류 · ✓ 끝 <b class="num">' + closed.length + "</b></summary><ul>" + closed.map(item).join("") + "</ul></details>";
    return { html: h + "</details>", n: list.length };
  }
  function thOrgPlaceHtml(pl, C, q) {
    var shown = 0, h = '<p class="tho-intro">' + (pl.content ? "채널마다 관문 네 단계 — 매 단계 🔍 에이전트 검수 뒤 ✋ 내 확인, 고칠 곳이면 수정 → 재검수. 단계는 콘텐츠 관제의 편 상태 그대로예요." : "사업마다 상태 순(✋ 내 확인 › 직접 › 진행 › 다음) — 검수는 일마다 적힌 검수처에서.") + "</p>", n = 0;
    pl.spaces.forEach(function (s) { var x = thOrgSpaceHtml(pl, s, C, q); h += x.html; n += x.n; if (x.html) shown++; });
    var a = thOrgCommonHtml(pl, C, q, "🧩 공통 · 기본방", pl.common.set, "set"), b = thOrgCommonHtml(pl, C, q, "❔ 미분류", pl.common.none, "none");
    return { html: h + a.html + b.html, n: n + a.n + b.n, shown: shown };
  }
  /* 맨 위 바로 찾기 — 채널 · 사업 칸으로 내려가 펼친다 */
  function thOrgJump(C) {
    var PL = thOrgPlaces(C.B), ks = Object.keys(PL);
    if (!ks.length) return S.thSlack === null || S.thSlack === undefined || !S.main ? '<p class="small muted" role="status">채널 · 사업 칸을 불러오는 중이에요…</p>' : "";
    ks.sort(function (a, b) { return Number(PL[b].content) - Number(PL[a].content); });
    return '<nav class="tho-jump" aria-label="채널 · 사업 바로 찾기">' + ks.map(function (k) {
      var pl = PL[k];
      return '<div class="tho-jg"><span class="tho-jh">' + (pl.content ? "📺 " : "🏷 ") + esc(thOrgProject(pl.name)) + "</span>" + pl.spaces.map(function (s) {
        var w = s.wait, desc = [s.label, "태스크 " + s.n + "건"];
        if (w.me) desc.push("확인 대기 " + w.me);
        if (w.fix) desc.push("고칠 곳 " + w.fix);
        if (w.turn) desc.push("게시 차례 " + w.turn);
        if (s.off) desc.push("비활성");
        else if (pl.content) desc.push(s.scrSt === "ok" ? "대본 확인 대기 " + s.scripts.length + "편" : s.scrSt === "load" ? "대본 읽는 중" : "대본 읽기 실패");
        return '<button type="button" class="tho-chip" aria-label="' + esc(desc.join(", ")) + '" data-tho="jump" data-oid="' + thOrgOid("sp:" + pl.name, s.key) + '"><span>' + esc(s.label) + '</span><b class="num" aria-label="' + s.n + '건">' + s.n + "</b>" + thOrgBadges(s, pl, true) + "</button>";
      }).join("") + "</div>";
    }).join("") + "</nav>";
  }
  function thOrgTree(C, q) {
    q = TALKHUB.nfc(String(q || "").trim()).toLowerCase();
    var curP = C.r ? TALKHUB.nfc(C.r.group || C.r.proj || "단독 태스크") : C.R.proj ? TALKHUB.nfc(C.R.proj) : "", hits = 0, h = [], PL = thOrgPlaces(C.B);
    var rank = function (P) { var k = TALKHUB.nfc(P.name); return k === curP ? 0 : PL[k] ? (PL[k].content ? 1 : 2) : 3; };
    var virt = Object.keys(PL).filter(function (k) { return PL[k].virt; }).map(function (k) { return { name: PL[k].name, kinds: [], virt: true }; });
    C.B.projects.concat(virt).sort(function (a, b) { return rank(a) - rank(b); }).forEach(function (P) {
      var pk = TALKHUB.nfc(P.name), pl = PL[pk], isCur = pk === curP;
      var ks = P.kinds.map(function (K) { return { K: K, rows: K.rows.filter(function (r) { return thOrgMatch(r, q); }) }; }).filter(function (x) { return x.rows.length; });
      var sp = pl ? thOrgPlaceHtml(pl, C, q) : null;
      if (!ks.length && !(sp && (sp.n || sp.shown))) return;
      var n = sp ? (q ? sp.n : pl.n) : ks.reduce(function (a, x) { return a + x.rows.length; }, 0); hits += n;
      h.push('<details class="tho-p' + (isCur ? " tho-cur" : "") + (pl ? " tho-has-sp" : "") + '" data-oid="' + thOrgOid("p:" + P.name) + '"' + (isCur || q || pl ? " open" : "") + '><summary><span class="tho-pn">' + (P.arch ? "🗄 " : P.solo ? "📎 " : "📁 ") + esc(thOrgProject(P.name)) + '</span><b class="num">' + n + "</b>" + (pl ? '<span class="tho-sk0">' + (pl.content ? "채널 " : "사업 ") + pl.spaces.length + "</span>" : "") + (isCur ? '<span class="tho-tag">지금</span>' : "") + "</summary>");
      if (sp) h.push(sp.html);
      if (sp && q) ks = [];   /* 찾을 때는 한 번만 — 채널 · 사업 칸(공통 · 미분류 포함)이 이 프로젝트의 모든 일을 이미 보인다 */
      if (isCur && C.r) ks.sort(function(a,b) { return Number(b.K.id === C.r.kindId) - Number(a.K.id === C.r.kindId); });
      if (sp && ks.length) h.push('<details class="tho-bykind" data-oid="' + thOrgOid("bk:" + P.name) + '"' + (q ? " open" : "") + '><summary>🧰 전문방별로 보기 <span class="muted">· 같은 일을 담당 방으로 묶어서</span></summary>');
      ks.forEach(function (x) {
        var K = x.K, kCur = isCur && C.r && C.r.kindId === K.id;
        h.push('<details class="tho-k" data-oid="' + thOrgOid("k:" + P.name, K.id) + '"' + ((kCur && !pl) || q || (isCur && !C.r && !pl) ? " open" : "") + '><summary><span>' + esc(thOrgRoomName(K)) + '</span><b class="num">' + x.rows.length + "</b>" + (K.skills.length ? '<span class="tho-sk">' + esc(K.skills.join(" · ")) + "</span>" : "") + "</summary><ul>");
        x.rows.forEach(function (r) {
          var me = !pl && C.r && r.wk === C.r.wk;
          h.push('<li><button type="button" class="tho-row' + (me ? " on" : "") + '" data-tho="go" data-wk="' + esc(r.wk) + '"' + (me ? ' aria-current="true"' : "") + '><span class="tho-t">' + (me ? "👉 " : "") + esc(noT(r.title)) + "</span>" + thPill(r) + '<code class="tho-wk">' + esc(r.wk) + "</code>" + '<span class="tho-to">→ ' + esc(thOrgConvo(r)) + "</span></button></li>");
        });
        h.push("</ul></details>");
      });
      if (sp && ks.length) h.push("</details>");
      h.push("</details>");
    });
    if (!h.length) return '<p class="small" role="status">' + (q ? "「" + esc(q) + "」에 맞는 업무 대화가 없어요." : "아직 업무 대화가 없어요.") + "</p>";
    return (q ? '<p class="small" role="status">' + (hits ? hits + "개 찾음" : "일치하는 채널에 등록된 일이 없어요.") + "</p>" : "") + h.join("");
  }
  function thOrgRooms() {
    var ids = TALKHUB.table().order;
    if (!ids.length) try { ids = TALKHUB.rooms({ projects: [] }, null).map(function (x) { return x.id; }); } catch (e) { ids = []; }
    return '<details class="tho-rooms"><summary>공통 전문방 ' + ids.length + "곳 · 스킬 찾아가기</summary><ul>" + ids.map(function (id) {
      var K = TALKHUB.kindInfo(id);
      return '<li><a class="tho-room" href="' + esc(thSkillHref(id)) + '" data-tho="nav"><span>' + esc(thOrgRoomName(K)) + "</span>" + (K.skills.length ? '<span class="tho-sk">' + esc(K.skills.join(" · ")) + "</span>" : "") + "</a></li>";
    }).join("") + "</ul></details>";
  }
  /* 부서 자료가 있으면 — 지금 대화는 한 줄로 접고, 프로젝트 › 채널 › 검수 단계는 「자세히」로 접는다. 찾을 때는 펼친다 */
  function thOrgHereB(C) {
    var h = thOrgHere(C); if (!thOrgD()) return h;
    return C.r ? '<details class="tho-more tho-herew" data-oid="here"><summary>지금 대화 · ' + esc(noT(C.r.title)) + "</summary>" + h + "</details>" : "";
  }
  /* 조직을 고르는 동안에는 이동만 한다. 스킬 선택은 그 조직의 기존 대화와 공유한다. */
  function orgPicker() {
    var org = thOrgD();
    if (!org || typeof TOPEN === "undefined") return "";
    var q = thOrgS.q.trim().normalize("NFC").toLowerCase(), T = TOPEN.team(org, thOrgS.scope);
    var all = TOPEN.teams(org), list = all.filter(function (x) {
      if (!q) return x.parent === (T ? T.path : "");
      return [x.label].concat(x.projects, TOPEN.localSkills(org, x.path).map(function (s) {
        return s.id + " " + twSkName(s.id);
      })).some(function (v) { return v.normalize("NFC").toLowerCase().includes(q); });
    });
    if (q && !list.length) return "";
    var h = '<section class="op-tree" aria-label="조직별 스킬"><div class="op-head"><b>조직별 스킬</b><span class="small muted">' +
      (q ? "검색 결과 " + list.length + "곳" : T ? "대화에서 상위·다른 부서 스킬도 살펴요" : "부서부터 선택하세요") + '</span></div>';
    if (T && !q) {
      var trail = TOPEN.trail(org, T.path);
      h += '<nav aria-label="선택한 조직 경로"><button data-tho="scope" data-team="">전체</button>' + trail.map(function (x) {
        return '<span aria-hidden="true">›</span><button data-tho="scope" data-team="' + esc(x.path) + '"' +
          (x.path === T.path ? ' aria-current="page"' : '') + '>' + esc(x.uLabel || x.dLabel) + '</button>';
      }).join("") + '</nav>';
    }
    // 부서의 직접 지정 수와 하위 조직의 보유 여부를 섞지 않는다.
    function skillCount(x) {
      var count = TOPEN.localSkills(org, x.path).length;
      if (x.children.length) return '하위 ' + x.children.length + '곳' + (count ? ' · 공통 ' + count + '개' : '');
      if (count) return '스킬 ' + count + '개';
      return TOPEN.unavailable(org, x.path) ? '확인 대기' : '전용 미지정';
    }
    var group = "";
    if (list.length) group = '<div class="op-grid">' + list.map(function (x) {
      return '<button type="button" data-tho="scope" data-team="' + esc(x.path) + '"><span><b>' +
        esc(q ? x.label : x.uLabel || (x.icon + " " + x.dLabel)) + '</b><small>' +
        skillCount(x) + '</small></span><span aria-hidden="true">›</span></button>';
    }).join("") + '</div>';
    if (!T || q) return h + group + '</section>';
    var SK = TOPEN.localSkills(org, T.path), current = tmSel(T.path).skill;
    if (group && list.length <= 7) h += '<div class="op-sub"><b>하위 조직 ' + list.length + '곳</b>' + group + '</div>';
    h += '<div class="op-list"><b>' + esc(T.uLabel || T.dLabel) + ' · ' + (T.children.length ? '공통 ' : '') + '스킬' + (SK.length ? ' ' + SK.length + '개' : '') + '</b>';
    var options = '';
    if (SK.length) options = '<div class="op-choices">' + SK.map(function (x) {
      return '<button type="button" data-tho="scopesk" data-team="' + esc(T.path) + '" data-sk="' + esc(x.id) +
        '" aria-pressed="' + (current === x.id) + '"><b>' + (current === x.id ? '✓ ' : '') + esc(twSkName(x.id)) +
        '</b><small>' + (x.src === "project" ? "프로젝트 원본" : "조직 지정" + esc(twSkTag(x.id, T.path))) + '</small></button>';
    }).join("") + '</div>';
    else h += '<p class="small muted">' + (org.skillSt && org.skillSt.err ? '프로젝트 스킬을 읽지 못했어요.' :
      org.skillSt && org.skillSt.v === 1 ? '이 조직에 따로 지정된 스킬이 없어요.' : '프로젝트 스킬 확인을 기다리고 있어요.') +
      ' 대화에서 새 스킬을 제안할 수 있어요.</p>';
    if (SK.length <= 6) h += options;
    trail.slice(0, -1).reverse().forEach(function (parent) {
      var shared = TOPEN.localSkills(org, parent.path);
      if (shared.length) h += '<button class="op-parent" data-tho="scope" data-team="' + esc(parent.path) + '">↑ ' +
        esc(parent.uLabel || parent.dLabel) + ' 공통 스킬 ' + shared.length + '개 보기</button>';
    });
    h += '<p class="small" role="status">' + (current ? '선택한 스킬 · ' + esc(current) + ' — 바꿀 내용과 이유를 함께 검토해요.' :
      SK.length ? '스킬을 골라 개선 대화를 열어 보세요.' : '이 조직의 업무 방식부터 이야기할 수 있어요.') + '</p><div class="op-actions">' +
      thTeamLink(T.path, current ? "✦ 개선 대화 열기" : "✦ 조직 대화 열기") +
      (!current && !TOPEN.unavailable(org, T.path) ? '<button type="button" data-tho="assign" data-team="' + esc(T.path) + '">전용 스킬 지정안 쓰기</button>' : "") +
      '<a class="tho-act" href="' + esc(thTeamHref(T.path)) + '" data-tho="nav">다른 대화 방법 ›</a></div></div>';
    if (SK.length > 6) h += options;
    if (group && list.length > 7) h += '<div class="op-sub"><b>하위 조직 ' + list.length + '곳</b>' + group + '</div>';
    return h + '</section>';
  }
  function orgPickerAct(b, action) {
    var path = b.getAttribute("data-team"), org = thOrgD(), name = b.getAttribute("data-sk");
    if (path && !TOPEN.team(org, path)) return;
    if (action === "scopesk") {
      if (path !== thOrgS.scope || !TOPEN.scoped(org, path, name)) return;
      var sel = tmSel(path);
      tmPut(path, { skill: sel.skill === name ? "" : name, mode: sel.mode }, true);
    }
    thOrgS.scope = path;
    var input = document.getElementById("tho-q");
    if (input && thOrgS.q) { input.value = ""; thOrgFilter(""); }
    var el = document.getElementById("tho-scope");
    el.innerHTML = orgPicker();
    var btn = name ? Array.from(el.querySelectorAll("[data-sk]")).find(function (n) { return n.dataset.sk === name; }) : el.querySelector('[aria-current]') || el.querySelector('button');
    if (btn) btn.focus({preventScroll:true});
    if (!name || el.querySelectorAll("[data-sk]").length > 6) el.scrollIntoView({block:"start"});
  }
  function thOrgDeptB(C) { return thOrgS.q.trim() ? "" : thDeptHtml(C); }
  function thOrgBody(C) {
    return '<header class="tho-top"><h2 id="tho-title">🗂 조직도</h2><button type="button" class="btn quiet tho-x" data-tho="close" aria-label="조직도 닫기">✕</button></header>' +
      '<div class="tho-scroll"><div id="tho-hereb">' + thOrgHereB(C) + '</div>' +
      '<input type="search" id="tho-q" class="tho-q" placeholder="조직 · 스킬 · 담당 · 업무 찾기" aria-label="조직도에서 찾기" autocomplete="off" data-ime="1" value="' + esc(thOrgS.q) + '">' +
      '<div id="tho-scope">' + orgPicker() + '</div><div id="tho-keepb">' + thKeepHtml() + '</div><div id="tho-deptb">' + thOrgDeptB(C) + '</div>' +
      '<details class="tho-tree tho-more" id="tho-flowall" data-oid="flowall"' + (thOrgD() ? "" : " open") + '><summary>프로젝트 · 채널 · 검수 단계 자세히</summary>' +
      '<div id="tho-jumpb">' + thOrgJump(C) + '</div>' +
      '<div id="tho-list">' + thOrgTree(C, thOrgS.q) + "</div></details>" + thOrgRooms() +
      '<p class="small tho-note">맥에 보내는 것은 「네, 보내기」를 눌렀을 때뿐이에요. 나머지는 보기 · 이동만 해요.</p></div>';
  }
  function thOrgClose() {
    var d = thOrgS.dlg; clearInterval(thOrgS.tm); if (!d) return;
    if (d.open) { try { d.close(); } catch (e) { d.removeAttribute("open"); } }
  }
  function thOrgEnsure() {
    if (thOrgS.dlg && document.body.contains(thOrgS.dlg)) return thOrgS.dlg;
    var d = document.createElement("dialog");
    d.className = "tho-dlg"; d.setAttribute("aria-labelledby", "tho-title");
    d.addEventListener("close", function () {
      var f = thOrgS.from; thOrgS.from = null; document.documentElement.classList.remove("tho-lock");
      if (f && f.id && !document.body.contains(f)) f = document.getElementById(f.id);   /* 창이 열린 동안 윗줄이 다시 그려졌으면 새 단추로 */
      if (f && document.body.contains(f)) try { f.focus({ preventScroll: true }); } catch (e) {}
    });
    d.addEventListener("click", function (e) {
      if (e.target === d) { thOrgClose(); return; }   /* 바깥(배경) 누르면 닫기 */
      var b = e.target.closest && e.target.closest("[data-tho]"); if (!b || !d.contains(b)) return;
      var a = b.getAttribute("data-tho");
      e.stopPropagation();
      if (a === "close") { thOrgClose(); return; }
      if (a === "ext") return;   /* 새 창(Slack) — 조직도는 그대로 */
      if (a === "scope" || a === "scopesk") { e.preventDefault(); orgPickerAct(b, a); return; }
      if (a === "teamchat" || a === "assign") {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        var path = b.getAttribute("data-team");
        if (!teamChatOk(path)) { thOrgS.from = null; thOrgClose(); return; }
        e.preventDefault();
        thOrgS.from = null; thOrgClose();
        if (S.ttSheet) { ttSheetHold(); S.ttSheet = ""; }
        openTeamChat(path);
        if (a === "assign" && S.chat.team === path && !S.chat.busy) tcAsk(path, true);
        return;
      }
      if (a === "nav") { thOrgS.from = null; thOrgClose(); return; }
      if (a === "jump") { e.preventDefault(); thOrgGoTo(b.getAttribute("data-oid")); return; }
      if (a === "dept") { e.preventDefault(); var dp = d.querySelector('.tho-dp[data-dept="' + b.getAttribute("data-id") + '"]'); if (dp) { try { dp.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } catch (x) { dp.scrollIntoView(); } var h4 = dp.querySelector("h4"); h4.tabIndex = -1; h4.focus({ preventScroll: true }); } return; }
      if (/^keep/.test(a)) { e.preventDefault(); thKeepAct(a, b); return; }
      if (a === "retry") { e.preventDefault(); thOrgRetry(); return; }   /* 링크는 그대로 따라감 — 창만 닫기 */
      if (a === "go") {
        e.preventDefault();
        var wk = b.getAttribute("data-wk") || "", cur = thOrgCur(thOrgS.wk), R = cur.R;
        var same = wk && wk === S.thSel && !R.proj && !R.skill && location.hash === thIdHref(wk);
        thOrgS.from = same ? thOrgS.from : null; thOrgClose();
        if (!same && TH_WK.test(wk)) thAct("thsel", b);
      }
    });
    d.addEventListener("compositionstart", function () { thOrgS.comp = true; });
    d.addEventListener("compositionend", function (e) { thOrgS.comp = false; if (e.target && e.target.id === "tho-q") thOrgFilter(e.target.value); });
    d.addEventListener("input", function (e) { if (e.target && e.target.id === "tho-kn") thK.t = e.target.value; if (e.target && e.target.id === "tho-q" && !thOrgS.comp && !e.isComposing) thOrgFilter(e.target.value); });
    window.addEventListener("hashchange", thOrgClose);
    document.body.appendChild(d);
    return (thOrgS.dlg = d);
  }
  function thOrgFilter(v) {   /* 목록 칸만 다시 그림 — 찾기 칸(한글 조합 중)은 건드리지 않음 */
    thOrgS.q = String(v || "");
    var scope = document.getElementById("tho-scope"); if (scope) scope.innerHTML = orgPicker();
    var L = document.getElementById("tho-list"); if (L) { L.innerHTML = thOrgTree(thOrgCur(thOrgS.wk), thOrgS.q); thOrgDef(L); }
    var D = document.getElementById("tho-deptb"), F = document.getElementById("tho-flowall"), q = !!thOrgS.q.trim();
    if (D && (q || !D.innerHTML)) { D.innerHTML = thOrgDeptB(thOrgCur(thOrgS.wk)); thOrgDef(D); }
    if (F && q !== thOrgS.qon) F.open = q || !thOrgD();
    thOrgS.qon = q;
  }
  function thOrgOpen(t) {
    var wk = (t && t.getAttribute && t.getAttribute("data-wk")) || "";
    if (wk && !TH_WK.test(wk)) wk = "";
    var d = thOrgEnsure(), C = thOrgCur(wk);
    if (d.open && thOrgS.wk === C.wk) { thOrgClose(); return; }   /* 같은 단추 다시 누름 — 닫기만 */
    thOrgS.wk = C.wk; thOrgS.from = t && t.focus ? t : document.activeElement;
    thOrgS.q = ""; thOrgS.comp = false; thOrgS.qon = false; if (!thK.busy) { thK.msg = ""; if (!thK.t) { thK.id = ""; thK.v = ""; } }   /* 적던 글이 있으면 닫았다 열어도 그대로 */
    thOrgS.auto = !thOrgD(); thKeepOld();
    thSlackLoad(); thOrgLoad();   /* 채널 · 사업 재료 — 이미 있으면 다시 안 읽음(관제 · 기획 앱 설정은 10분에 한 번까지) */
    d.innerHTML = thOrgBody(C); thOrgDef(d);
    thOrgWatch();
    document.documentElement.classList.add("tho-lock");
    if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute("open", ""); } }

    setTimeout(function () {
      if (!d.open) return;
      var x = d.querySelector(".tho-x");
      if (x) x.focus({ preventScroll: true });
      d.querySelector(".tho-scroll").scrollTop = 0;
    }, 0);
  }

  /* 채널 · 사업 칸으로 — 감싼 칸을 모두 펼치고 그 칸 머리로 */
  function thOrgGoTo(oid) {
    var d = thOrgS.dlg; if (!d || !oid) return;
    if (thOrgS.q) { d.querySelector("#tho-q").value = ""; thOrgFilter(""); }
    var el = null; d.querySelectorAll("details[data-oid]").forEach(function (x) { if (!el && x.getAttribute("data-oid") === oid) el = x; });
    if (!el) return;
    for (var p = el; p && p !== d; p = p.parentNode) if (p.tagName === "DETAILS") p.open = true;
    var sm = el.querySelector("summary");
    try { el.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) { el.scrollIntoView(); }
    if (sm) try { sm.focus({ preventScroll: true }); } catch (e) {}
  }
  /* 재료(Slack 설정 · 관제 편 · 프로젝트 문서)가 창을 연 뒤에 오면 한 번 다시 그린다 — 찾기 칸(한글 조합)은 그대로, 펼친 칸 · 스크롤도 그대로 */
  function thOrgDef(d) { d.querySelectorAll("details[data-oid]").forEach(function (x) { x.setAttribute("data-def", x.open ? "1" : "0"); }); }
  function thOrgSig() { return [S.thSlack, S.cw, S.proj, S.ops, S.main, S.hfV, S.cwErr, S.cmds, S.okeep, S.okReady, JSON.stringify(S.retrying || {}) + (S.cmdMsg || "")]; }
  /* 관제 · 기획 앱 설정(대본 컨펌 · 비활성)을 첫 화면과 같은 길로 — 관제가 늦게 오면 그 뒤에 설정을 읽는다 */
  function thOrgLoad() {
    if (typeof hfLoad !== "function") { if (typeof cwLoad === "function") cwLoad(); return; }
    if (S.cw && S.cw.some(function (b) { return b.scr && b.scr.length && !(S.hfSetSt || {})[b.id]; })) S.hfSetAt = 0;   /* 아직 안 읽은 채널 설정이 있으면 관제는 그대로 두고 설정만 */
    hfLoad();
  }
  function thOrgRetry() {
    S.cwErr = ""; S.cwAt = 0; S.hfSetSt = {}; S.hfV = (S.hfV || 0) + 1;
    if (typeof hfLoad === "function") hfLoad(true); else if (typeof cwLoad === "function") cwLoad(true);
    thOrgRefresh();
  }
  function thOrgWatch() {
    clearInterval(thOrgS.tm);
    var sig = thOrgSig(), n = 0;
    thOrgS.tm = setInterval(function () {
      var d = thOrgS.dlg;
      if (!d || !d.open || ++n > 1800) { clearInterval(thOrgS.tm); return; }   /* 창이 열린 동안 15분까지 — 늦게 오는 재료 · 맥이 처리한 결과 */
      if (S.cw && !thOrgS.comp && S.cw.some(function (b) { return b.scr && b.scr.length && !(S.hfSetSt || {})[b.id]; })) thOrgLoad();
      if (n % 40 === 0) thKeepOld();
      var s2 = thOrgSig(); if (s2.every(function (v, i) { return v === sig[i]; }) || thOrgS.comp) return;
      sig = s2; thOrgRefresh();
    }, 500);
  }
  function thOrgRefresh() {
    var d = thOrgS.dlg; if (!d || !d.open) return;
    var keep = {}, sc = d.querySelector(".tho-scroll"), top = sc ? sc.scrollTop : 0;
    d.querySelectorAll("details[data-oid]").forEach(function (x) { if ((x.open ? "1" : "0") !== x.getAttribute("data-def")) keep[x.getAttribute("data-oid")] = x.open; });   /* 사람이 바꾼 칸만 — 처음 값은 새 재료로 다시 정한다 */
    var C = thOrgCur(thOrgS.wk), H = document.getElementById("tho-hereb"), J = document.getElementById("tho-jumpb"), L = document.getElementById("tho-list");
    var D = document.getElementById("tho-deptb"), F = document.getElementById("tho-flowall"), a = document.activeElement, fw = a && D && D.contains(a) && a.getAttribute("data-wk");
    if (H) H.innerHTML = thOrgHereB(C);
    thKeepOld(); thKeepDraw();
    var scope = document.getElementById("tho-scope"); if (scope && !scope.contains(a)) scope.innerHTML = orgPicker();
    if (D) D.innerHTML = thOrgDeptB(C);
    if (F && thOrgS.auto && thOrgD()) { thOrgS.auto = false; if (!thOrgS.q.trim()) { F.open = false; delete keep.flowall; } }   /* 부서 자료가 늦게 왔다 — 저절로 펼친 자세히를 한 번만 접는다 */
    if (J) J.innerHTML = thOrgJump(C);
    if (L) L.innerHTML = thOrgTree(C, thOrgS.q);
    thOrgDef(d);
    d.querySelectorAll("details[data-oid]").forEach(function (x) { var k = x.getAttribute("data-oid"); if (k in keep) x.open = keep[k]; });
    if (fw) { var fb = D.querySelector('[data-wk="' + fw + '"]'); if (fb) fb.focus({ preventScroll: true }); }
    if (sc) sc.scrollTop = top;
  }
