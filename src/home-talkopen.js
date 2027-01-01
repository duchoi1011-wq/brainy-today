  /* ---------- 🏢 맡을 부서 · 팀 · 🚪 이어갈 곳 — 업무 대화 화면 (2026-12-29 동욱 「추천대화창으로 진행 … 슬랙, t3 듀엣, 자체 브레이니 등으로 선택」
     · 「개발 자체의 개선은 개발부서 … 브랜드 채널에서 일하는 방식은 그 콘텐츠팀 대화창에서」 · 「내가 일을 함과동시에 어떤 스킬을 개선할지 정하는거지」)
     계산은 talk-open.js(TOPEN). 여기는 home-talkhub.js 의 방 머리 두 칸과 부서 · 팀 방(#work/talk/team/<부서(/팀)>)만.
     · 🏢 맡을 부서 · 팀 · 스킬 — 태스크 방 맨 위. 추천(조직도 규칙 · 앱 고치는 말이면 개발 부서)은 보이기만, 「이대로 정하기 · 바꾸기」로 고른 것만
       기존 담당 전환 기록(brainy-dept:<wk> · home-department.js)에 team · skill · mode 로 남긴다 → 다음 Brainy 요청 규칙(dpRules) · T3 초안 · 듀엣/팀 인계(RELAY) · 마무리(조직도 끝난 일)가 같은 값을 읽는다.
       원래 방 · 대화 문서 · 일 번호 · 프로젝트 · Slack/T3 연결은 그대로. 개발 부서를 고르면 담당 분류도 「앱 · 자동화 개발」로(같은 잠금 — 끝 · 보류 · 보관 · 답하는 중 · 승인 대기엔 안 바뀜).
     · 🚪 이어갈 곳 — Brainy · Slack · T3 · 듀엣. 기존 대화(맥이 확인한 T3 원래 대화 · Slack 원글 · 등록된 듀엣 방 · 원래 Brainy 대화) 먼저, 없으면 대체와 다음 행동.
       고르기는 이 기기에만(localStorage brainy-way) · 열기는 각 길의 기존 단추(T3 확인 칸 · Slack 열기 · 듀엣 인계 칸)를 그대로 쓴다 — 여기서 보내지 않는다.
     · 부서 · 팀 방 — 열린 태스크가 없어도 그 부서 · 팀의 일하는 방식을 다듬는 입구. 태스크를 만들거나 끝난 일을 다시 열지 않는다.
       Brainy 부서 · 팀 대화(S.chat.team — brainy-home.html openTeamChat) · Slack(설정의 프로젝트 소속 방) · T3 초안(범위 줄 포함 · 확인 뒤 열기) · 듀엣(목록 + 인계 글 복사). ---------- */
  S.thWay = S.thWay || {}; S.thTeamEd = S.thTeamEd || {}; S.thTeamPick = S.thTeamPick || {}; S.thTeamT3 = S.thTeamT3 || {};
  var TW_LS = "brainy-way", TM_LS = "brainy-team:";
  function thTeamHref(path) { return "#work/talk/team/" + encodeURIComponent(path || ""); }
  function toWaySaved(key) { var m = thLsGet(TW_LS, {}); return m && typeof m === "object" && typeof m[key] === "string" ? m[key] : ""; }
  function toWaySave(key, id) {
    var m = thLsGet(TW_LS, {}); if (!m || typeof m !== "object") m = {};
    delete m[key]; m[key] = id; var ks = Object.keys(m); if (ks.length > 300) ks.slice(0, ks.length - 300).forEach(function (k) { delete m[k]; });   /* 오래된 것부터 덜어 낸다 */
    thLsPut(TW_LS, m);
  }
  /* 팀 방에서 고른 스킬 — 이 기기에만 { skill, mode, at } */
  function tmSel(path) { var v = thLsGet(TM_LS + path, null); return v && typeof v === "object" ? { skill: TOPEN.scoped(twOrg(), path, v.skill) ? v.skill : "", mode: v.mode === "repeat" || v.mode === "once" ? v.mode : "" } : { skill: "", mode: "" }; }
  function tmPut(path, s, explicit) {
    var prior = thLsGet(TM_LS + path, null);
    if (!explicit && s && !s.skill && prior && prior.skill && TOPEN.unavailable(twOrg(), path)) s = Object.assign({}, s, { skill: prior.skill });
    thLsPut(TM_LS + path, s && (s.skill || s.mode) ? { skill: s.skill || "", mode: s.mode || "", at: new Date().toISOString() } : null); }
  function twOrg() { return typeof thOrgD === "function" ? thOrgD() : null; }

  /* ---------- 태스크 방 — 이어갈 곳 재료 ---------- */
  function twTask(r) {
    if (typeof thSlackLoad === "function") thSlackLoad();
    var t = r && r.src === "task" ? taskByKey(r.key) : null, K = TALKHUB.kindInfo(r.kindId), d = thDest(r) || {};
    var sl = S.thSlack && TSLACK.resolve(S.thSlack, { wk: r.wk, project: r.proj, title: r.title, kind: K.id });
    var sent = t ? ((S.prio && S.prio.sent) || {})[t.key] : "", touch = typeof t3Touch === "function" && t3Touch();
    var res = t && typeof T3R === "object" ? T3R.view((pwOf(t) || {}).t3, { wk: r.wk, sent: sent, touch: touch }) : null;
    if (res) res.chat = T3CHAT.link((pwOf(t) || {}).t3, res);
    var relay = thRelayWork(r), rm = relay && typeof RELAY === "object" ? RELAY.room(S.thDuet, relay) : null;
    var L = TOPEN.ways({ task: !!t, brainy: { c: d.c, tx: d.tx }, slackOn: !!S.thSlack, slack: sl ? { level: sl.level, label: thSlackLabel(sl, K).replace(/^💬\s*/, "") } : null,
      t3: { resume: res && res.chat ? Object.assign({}, res, {href: res.chat}) : res, touch: touch }, duet: rm });
    return { t: t, K: K, sl: sl, res: res, relay: relay, rm: rm, L: L, P: TOPEN.pick(L, toWaySaved(r.wk), { touch: touch && !(res && res.chat) }) };
  }
  /* 복사와 이동을 분리한다. 방 주소는 RELAY에서 확인한 값만 쓴다. */
  function twDuetActions(room, attrs) {
    var href = room && room.url || RELAY.DUET_LIST;
    return '<a class="btn primary" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' +
      (room && room.matched ? "듀엣 방 열기 ↗" : "듀엣 목록 열기 ↗") +
      '</a><button type="button" class="btn quiet" ' + attrs + '>인계 글 복사</button>';
  }
  function twTaskDuetActions(r, X) {
    return X.relay && X.rm ? twDuetActions(X.rm, 'data-act="thduetcopy" data-wk="' + esc(r.wk) + '"') : "";
  }
  /* 선택한 곳으로 바로 이동. 새 T3 요청의 내용 확인은 유지한다. */
  function twActs(r, X) {
    var A = {}, t = X.t, w = {}; X.L.forEach(function (x) { w[x.id] = x; });
    A.brainy = w.brainy.st === "linked" ? '<button type="button" class="btn primary" data-act="thwaygo" data-v="brainy">✦ 이 대화 칸에서 이어 쓰기</button>'
      : w.brainy.st === "alt" && t ? '<button type="button" class="btn primary" data-act="taskchat" data-k="' + esc(t.key) + '" aria-haspopup="dialog">✦ 이 일 AI와 대화 열기</button>'
      : w.brainy.st === "alt" && r.opsId ? '<a class="btn primary" href="' + esc(opsHref(r.opsId)) + '">🛰 업무 자세히 열기</a>' : "";
    A.slack = X.sl ? thSlackBtn(X.sl.href, thSlackLabel(X.sl, X.K) + " 열기", X.sl.note, "primary", X.sl.level, true) : "";
    if (w.t3.st === "linked" && X.res && X.res.chat) A.t3 = T3CHAT.links(X.res);
    else if (w.t3.st === "linked" && X.res && X.res.href) A.t3 = '<a class="btn primary" data-t3resume href="' + esc(X.res.href) + '">원래 T3 대화 열기</a>';
    else if (t && w.t3.st !== "off" && !(w.t3.st === "linked")) A.t3 = '<button type="button" class="btn primary" data-act="t3open" data-k="' + esc(t.key) + '" aria-expanded="' + (S.t3Open === t.key) + '">' + (S.t3Open === t.key ? "T3 초안 칸 닫기" : "🧵 T3 초안 확인하고 열기") + "</button>";
    else A.t3 = "";
    A.duet = twTaskDuetActions(r, X);
    return A;
  }
  /* 칸 그리기 — key: 일 번호 또는 team:<경로> */
  function twHtml(key, L, P, A, o) {
    o = o || {}; var sel = S.thWay[key] || P.id, W = L.filter(function (x) { return x.id === sel; })[0] || L[0], R = TOPEN.WAY[P.id];
    var h = '<section class="th-way" id="th-way" data-key="' + esc(key) + '" aria-label="이어갈 곳"><div class="th-wayh"><b>🚪 이어갈 곳</b> <span class="small muted">' + (P.saved ? "고른 곳 · " : "추천 · ") + esc(R.icon + " " + R.label) + " — " + esc(P.why) + "</span></div>";
    h += '<div class="th-ways" role="radiogroup" aria-label="이어갈 곳 고르기 — 고르기만, 보내지 않아요">' + L.map(function (w) {
      var on = w.id === W.id;
      return '<button type="button" role="radio" class="th-wy th-wy-' + w.st + (on ? " on" : "") + '" aria-checked="' + on + '" data-act="thway" data-key="' + esc(key) + '" data-v="' + w.id + '"' + (w.st === "off" ? ' aria-disabled="true"' : "") + ">" +
        '<span class="th-wyl">' + esc(w.icon + " " + w.label) + '</span><span class="th-wys">' + esc(w.stLabel) + "</span></button>";
    }).join("") + "</div>";
    h += '<div class="th-wayd"><p class="th-wyw">' + esc(W.where) + '</p><p class="small">다음 · ' + esc(key.indexOf("team:") === 0 ? W.next : (W.id === "duet" && A.duet ? "듀엣에서 붙여 넣고 직접 보내세요." : W.id === "slack" && A.slack ? "Slack에서 직접 작성하고 보내세요." : W.next)) + "</p>" + (A[W.id] ? '<div class="row th-wgo">' + A[W.id] + "</div>" : "") + (o.extra && o.extra[W.id] ? o.extra[W.id] : "") +
      '<p class="small muted th-wynote">고르기 · 열기는 대화를 여는 것까지예요 — 보내기 · 실행 · 승인 · 완료는 그 대화에서 직접 해요.</p><p class="small" id="th-way-msg" role="status"></p></div>';
    return h + "</section>";
  }
  /* 원래 대화 위 한 줄 — 지금 이어갈 곳 · 맡을 부서를 접힌 줄로 보이고, 펼치면 고르기(폰 첫 화면에 쓰는 칸이 그대로 보이게) */
  S.thOpenD = S.thOpenD || "";
  function thOpenHtml(r, t) {
    if (typeof TOPEN === "undefined") return "";
    var X = twTask(r), id = S.thWay[r.wk] || X.P.id, W = TOPEN.WAY[id], tm = t ? twTeamState(r) : null, TT = tm && (tm.cur || tm.recT);
    var inner = (t ? thTeamPickHtml(r) : "") + twHtml(r.wk, X.L, X.P, twActs(r, X));
    return '<details class="th-open" id="th-open" data-wk="' + esc(r.wk) + '"' + (S.thOpenD === r.wk ? " open" : "") + '><summary><span class="th-ops">🚪 <b>' + esc(W.icon + " " + W.label) + "</b>" + (S.thWay[r.wk] || X.P.saved ? "" : ' <span class="th-opr">추천</span>') + "</span>" +
      (TT ? '<span class="th-ops">🏢 <b>' + esc(TT.u ? TT.uLabel : TT.dLabel) + "</b>" + (tm.cur ? "" : ' <span class="th-opr">추천</span>') + (tm.cur && tm.s.skill ? " · " + esc(tm.s.skill) : "") + "</span>" : "") +
      '<span class="th-opx">고르기</span></summary>' + inner + "</details>";
  }
  document.addEventListener("toggle", function (e) { var d = e.target; if (d && d.id === "th-open") S.thOpenD = d.open ? d.getAttribute("data-wk") : (S.thOpenD === d.getAttribute("data-wk") ? "" : S.thOpenD); }, true);

  /* ---------- 태스크 방 — 🏢 맡을 부서 · 팀 · 스킬 ---------- */
  function twTeamState(r) {
    var org = twOrg(); if (!org || typeof TOPEN === "undefined" || r.src !== "task" || typeof dpCtx0 !== "function") return null;
    var c = dpCtx0(r.key); if (c.wk !== r.wk) return null;
    var s = dpSel(c), lk = DEPT.lock(c.lk), rv = c.t ? thReview(r, c.t) : null, sug = DEPT.suggest(dpSay(c), r.kindId);
    var rec = TOPEN.teamRec(org, r, { sug: sug, href: rv && rv.href }), cur = s && s.team ? TOPEN.team(org, s.team) : null, own = TOPEN.team(org, rec.own);
    return { org: org, c: c, s: s, lk: lk, rec: rec, recT: TOPEN.team(org, rec.path), cur: cur, own: own };
  }
  function twSkName(id) { return ORGDEPT.SKN[id] ? ORGDEPT.SKN[id] + " · " + id : id; }
  /* 칩 옆 설치 표시(skill-make.js) — 모를 땐 빈칸(칩마다 「모름」을 되풀이하지 않음) */
  function twSkTag(id, path) { var t = typeof skmTag === "function" ? skmTag(id, path) : ""; return t ? " · " + t : ""; }
  // 같은 방의 머리와 대화 아래쪽에서 같은 순서·출처로 그린다. 펼침은 화면 안에서만 기억한다.
  var twMore = new Set();
  document.addEventListener("toggle", function (e) {
    var key = e.target.dataset && e.target.dataset.twMore;
    if (!key) return;
    if (e.target.open) twMore.add(key); else twMore.delete(key);
  }, true);
  function twSkillGroups(SK, path, selected, wk, area) {
    var key = area + ":" + path;
    function button(x) {
      var id = x ? x.id : "";
      var attrs = wk ? 'data-act="thteamsk1" data-wk="' + esc(wk) + '" data-v="' + esc(id) :
        'data-act="thteamsk" data-v="' + esc(path) + '" data-sk="' + esc(id);
      var tag = x && (x.src === "team" ? "지정" : x.src === "project" ? "프로젝트" : x.label);
      return '<button type="button" class="chip" ' + attrs + '" aria-pressed="' + (selected === id) + '">' +
        (x ? esc(twSkName(id) + " · " + tag + twSkTag(id, path)) : "스킬 안 고름") + '</button>';
    }
    var h = ["이 방", "상위", "다른 부서"].map(function (layer) {
      var items = SK.filter(function (x) { return TOPEN.layers[x.src] === layer; });
      if (!items.length) return "";
      var chips = '<div class="th-tmsk" role="group" aria-label="' + layer + '">' + items.map(button).join("") + '</div>';
      return layer === "다른 부서" ? '<details data-tw-more="' + esc(key) + '"' + (twMore.has(key) ? ' open' : '') +
        '><summary>다른 부서 · ' + items.length + '</summary>' + chips + '</details>' : '<p class="th-hsub">' + layer + '</p>' + chips;
    }).join("");
    return h + '<div class="th-tmsk">' + button(null) + '</div>';
  }
  function twSkills(org, path) { return TOPEN.teamSkills(org, path); }
  function thTeamPickHtml(r) {
    var X = twTeamState(r); if (!X) return "";
    var wk = r.wk, T = X.cur || X.recT, sk = X.cur ? X.s.skill : "", SK = T ? twSkills(X.org, T.path) : [], dis = X.lk.hard || X.lk.soft;
    var carry = !X.cur && X.s && X.s.skill && SK.some(function (item) { return item.id === X.s.skill; });
    var h = '<section class="th-dpt" id="th-team" aria-label="맡을 부서 · 팀과 다듬을 스킬"><div class="th-tmh"><b>🏢 맡을 부서 · 팀</b> ';
    if (X.cur) h += '<span class="th-tmv"><b>' + esc(X.cur.label) + "</b>" + (X.own && X.own.path !== X.cur.path ? ' <span class="small muted">(원래 소속 ' + esc(X.own.label) + ")</span>" : "") + (sk ? ' · 스킬 「' + esc(twSkName(sk)) + "」" : ' · <span class="muted">스킬 안 고름</span>') + (X.s.mode ? " · " + esc(DEPT.MODE[X.s.mode]) : "") + "</span>";
    else h += '<span class="th-tmv"><span class="pill">추천</span> <b>' + esc(X.recT ? X.recT.label : "정하지 못함") + "</b>" + (carry ? ' · 지금 스킬 「' + esc(twSkName(X.s.skill)) + "」 그대로" : SK[0] ? ' · 스킬 「' + esc(twSkName(SK[0].id)) + "」" : "") + ' <span class="small muted">— ' + esc(X.rec.why) + "</span></span>";
    h += "</div>";
    if (X.lk.hard) h += '<p class="small muted">' + esc(X.lk.hard) + "</p>";
    else if (X.lk.soft) h += '<p class="small muted">' + esc(X.lk.soft) + "</p>";
    var acts = [];
    if (!X.lk.hard) {
      if (!X.cur && X.recT) acts.push('<button type="button" class="btn" data-act="thteamset" data-wk="' + esc(wk) + '" data-v="' + esc(X.recT.path) + '"' + (SK[0] ? ' data-sk="' + esc(carry ? X.s.skill : SK[0].id) + '"' : "") + (dis ? " disabled" : "") + ">이대로 정하기</button>");   /* 새 조직의 세 겹 후보 안에서 유지 */
      acts.push('<button type="button" class="btn quiet" data-act="thteamedit" data-wk="' + esc(wk) + '" aria-expanded="' + !!S.thTeamEd[wk] + '"' + (dis ? " disabled" : "") + ">" + (S.thTeamEd[wk] ? "바꾸기 닫기" : "바꾸기") + "</button>");
      if (X.cur) acts.push('<button type="button" class="btn quiet" data-act="thteamreset" data-wk="' + esc(wk) + '"' + (dis ? " disabled" : "") + ">원래대로</button>");
    }
    if (r.state && r.state.main === "done") acts.push('<button type="button" class="btn" data-act="thorg" data-wk="' + esc(wk) + '" aria-haspopup="dialog" title="조직도 「끝난 일」에서 업무 중 고른 부서 · 스킬 그대로 마무리 — 누르기 전엔 아무것도 보내지 않아요">🗂 끝난 일 · 고른 대로 마무리</button>');
    if (T) acts.push('<a class="btn quiet" href="' + esc(thTeamHref(T.path)) + '" title="이 일과 따로 — 그 부서 · 팀의 일하는 방식을 다듬는 대화">💬 ' + esc(T.u ? "팀" : "부서") + " 대화</a>");
    h += '<div class="row th-tmgo">' + acts.join("") + "</div>";
    if (S.thTeamEd[wk] && !dis) h += twEditHtml(r, X);
    h += '<p class="small muted th-tmnote">' + (X.cur ? "같은 대화 · 같은 일 번호 그대로 — 다음 Brainy 요청 · T3 초안 · 듀엣/팀 인계 · 마무리에 이 부서 · 스킬이 같이 가요." : "정하면 같은 대화 · 같은 일 번호 그대로, 다음 요청부터 이 부서 · 스킬로 진행해요.") +
      " 정하는 건 개선 방향까지 — 스킬 파일 변경은 「넣어」 한 뒤에만.</p>";
    return h + "</section>";
  }
  function twEditHtml(r, X) {
    var wk = r.wk, pk = S.thTeamPick[wk] || { path: (X.cur || X.recT || {}).path || "", skill: (X.s && X.s.skill) || "", mode: (X.s && X.s.mode) || "", sk1: false, md1: false };   /* sk1 · md1 — 사람이 직접 누른 것만 바꾼다 */
    S.thTeamPick[wk] = pk;
    var all = TOPEN.teams(X.org), SK = pk.path ? twSkills(X.org, pk.path) : [];
    var h = '<div class="th-tmed" role="group" aria-label="맡을 부서 · 팀 고르기"><p class="th-hsub">부서 · 팀</p><div class="th-tmlist">';
    var by = {}; all.forEach(function (T) { (by[T.d] = by[T.d] || []).push(T); });
    Object.keys(by).forEach(function (d) {
      h += '<div class="th-tmd">' + by[d].map(function (T) {
        var on = T.path === pk.path, tag = T.path === (X.recT && X.recT.path) ? " · 추천" : T.path === (X.own && X.own.path) ? " · 원래" : "";
        return '<button type="button" class="chip' + (T.u ? "" : " th-tmdc") + '" data-act="thteampk" data-wk="' + esc(wk) + '" data-v="' + esc(T.path) + '" aria-pressed="' + on + '">' + esc((T.u ? T.label.split(" › ").slice(1).join(" › ") : T.dLabel + " 전체") + tag) + "</button>";
      }).join("") + "</div>";
    });
    if (pk.skill && !TOPEN.scoped(X.org, pk.path, pk.skill)) { pk.skill = ""; pk.sk1 = true; }
    h += '</div><p class="th-hsub">다듬을 스킬</p>' + twSkillGroups(SK, pk.path, pk.skill, wk, wk) +
      (typeof skmBoxHtml === "function" ? '<button type="button" class="chip skm-new" data-act="thskmnew" data-wk="' + esc(wk) + '">＋ 새 스킬 만들기</button>' : "") + (typeof skmNote === "function" && SK.length ? skmNote() : "");
    h += '<div class="dept-seg" role="group" aria-label="이번 수정 · 반복 개선">' + ["once", "repeat"].map(function (v) { return '<button type="button" class="chip" data-act="thteammd" data-wk="' + esc(wk) + '" data-v="' + v + '" aria-pressed="' + (pk.mode === v) + '">' + DEPT.MODE[v] + "</button>"; }).join("") + "</div>";
    return h + '<div class="row end"><button type="button" class="btn primary" data-act="thteamsave" data-wk="' + esc(wk) + '"' + (pk.path ? "" : " disabled") + '>정하기 — 다음 요청부터</button><button type="button" class="btn quiet" data-act="thteamedit" data-wk="' + esc(wk) + '">취소</button></div></div>';
  }
  /* 고른 부서 · 스킬을 기존 담당 전환 기록에 — 개발 부서면 담당 분류도 「앱 · 자동화 개발」, 개발에서 다른 부서로 돌아오면 원래 분류로 */
  function twTeamSave(r, path, skill, mode, reset) {   /* skill · mode 가 undefined 면 그대로 — 명시적으로 바꾼 것만(TOPEN.teamApply) */
    var X = twTeamState(r); if (!X || X.lk.hard || X.lk.soft) return false;
    if (!reset && (!path || !TOPEN.team(X.org, path))) return false;
    if (!reset && skill && !TOPEN.scoped(X.org, path, skill)) return false;
    if (!reset && skill === undefined && X.s && !TOPEN.scoped(X.org, path, X.s.skill)) skill = "";
    dpSave(X.c, TOPEN.teamApply(X.s || DEPT.blank(X.c), { path: path, skill: skill, mode: mode, reset: !!reset, dev: !reset && TOPEN.isDev(X.org, path) && TALKHUB.isKind("dev") })); return true;
  }

  /* ---------- 부서 · 팀 방 #work/talk/team/<경로> ---------- */
  /* 같은 허브 방만 — 계산은 TOPEN.teamSlack(조직도 slackProject · space) */
  function twTeamSlack(T) { return S.thSlack && typeof TSLACK !== "undefined" ? TOPEN.teamSlack(S.thSlack, T, TSLACK) : null; }
  /* 부서 · 팀 듀엣 방 — 조직도 duetRoom 논리키 → 듀엣 설정 rooms(RELAY 의 엄격한 주소 검사). 미확인이면 목록 */
  function twTeamDuet(T) { return typeof RELAY === "object" ? TOPEN.teamDuet(S.thDuet, T, RELAY) : null; }
  function twTeamChatHas(path) { return (S.threads || []).some(function (x) { return x && x.team === path && (x.turns || []).length; }); }
  function twTeamT3Text(T, sel, open) {
    var L = ["Brainy 홈 조직도의 「" + (T.u ? "팀" : "부서") + " 대화」에서 넘긴 일이에요. 「확인」을 눌러 이 초안을 열었어요 — 보내기 전엔 아무것도 시작되지 않아요.", ""].concat(TOPEN.teamLines(T, sel));
    L.push("- 지금 이 부서 · 팀에 든 열린 일: " + (open.length ? open.length + "건 — " + open.slice(0, 8).map(function (r) { return noT(r.title) + "(" + r.wk + ")"; }).join(", ") : "없음 — 일 없이 방식만 다듬는다"));
    L.push("", "읽을 것", "1. 에이전트 볼트 `부서/공통/조직도.json` 에서 이 부서 · 팀 칸", "2. 고른 스킬이 있으면 그 스킬의 SKILL.md(실제로 있는지 먼저 확인 — 없으면 없다고 말하기)", "3. 이 부서 · 팀 프로젝트의 `PROJECT.md` → `메모리.md`");
    L.push("", "끝나면: 바꿀 줄 · 이유 · 검수 기준을 제안으로 보여 주고 멈춰요. 내가 「넣어」 한 것만 /log 로 남겨요.");
    return L.join("\n");
  }
  function thTeamHome(path) {
    var org = twOrg(), bar = '<div class="th-mh"><button type="button" class="btn quiet th-tolist" data-act="thpane" data-v="list">← 내 일</button><span class="th-crumb">부서 · 팀 대화</span></div>';
    var h = '<section class="th-main th-rhome th-teamh" id="th-room" aria-label="부서 · 팀 대화">' + bar;
    if (typeof TOPEN === "undefined") return h + "</section>";
    if (!org) return h + '<p class="notice" role="status">' + (S.main ? "맥에서 조직도 자료가 아직 안 왔어요." : "조직도를 불러오는 중이에요…") + "</p></section>";
    var T = TOPEN.team(org, path);
    if (!T) return h + '<p class="notice" role="status">이 부서 · 팀을 조직도에서 찾지 못했어요 — 이름이 바뀌었거나 주소가 틀렸어요. <button type="button" class="btn quiet" data-act="thorg">🗂 조직도 열기</button></p></section>';
    var B = thBuild(), rows = thAllRows(B), R = TOPEN.teamRows(org, path, rows), sel = tmSel(path), SK = TOPEN.teamSkills(org, path, rows, TALKHUB);
    h += '<h2 class="th-tt">🏢 ' + esc(T.label) + "</h2>";
    h += '<p class="small muted">이 ' + (T.u ? "팀" : "부서") + "의 일하는 방식을 다듬는 대화 입구예요 — 태스크를 만들거나 끝난 일을 다시 열지 않아요. 고른 스킬은 아래 어느 길로 열어도 같이 가요.</p>";
    var pj = (T.projects || []).map(function (n) { var P = thProjFind(B, n); return P ? '<a href="' + esc(thHref(P.name)) + '">📁 ' + esc(n) + "</a>" : "<span>" + esc(n) + "</span>"; });
    if (pj.length || T.app) h += '<p class="small th-tmpj">' + (pj.length ? "프로젝트 · " + pj.join(" · ") : "") + (T.app ? " " + specialistLink(T.app, T.uLabel) : "") + "</p>";
    if (T.parent || T.children.length) h += '<nav class="th-tmsub" aria-label="상위 조직과 하위 조직">' + TOPEN.trail(org, path).slice(0,-1).map(function (a) {
      return '<a class="chip" href="' + esc(thTeamHref(a.path)) + '">↑ ' + esc(a.uLabel || a.dLabel) + '</a>';
    }).join("") + T.children.map(function (id) {
      var child = TOPEN.team(org, id);
      return child ? '<a class="chip" href="' + esc(thTeamHref(id)) + '">' + esc(child.uLabel) + ' ›</a>' : "";
    }).join("") + '</nav>';
    var tasksStart = h.length;
    h += '<h3 class="th-h3">열린 일 · ' + R.open.length + (R.hold || R.done ? ' <span class="small muted">(보류 ' + R.hold + " · 끝 " + R.done + " — 다시 열지 않아요)</span>" : "") + "</h3>";
    h += R.open.length ? '<div class="th-rlist">' + R.open.slice(0, 6).map(function (r) { return thRowBtn(r, false, "th-row th-big"); }).join("") + (R.open.length > 6 ? '<p class="small muted">' + (R.open.length - 6) + "건 더 — 조직도에서</p>" : "") + "</div>"
      : '<p class="notice th-tm0" role="status">지금 열린 일이 없어요 — 일 없이도 아래에서 이 ' + (T.u ? "팀" : "부서") + "의 방식부터 다듬을 수 있어요.</p>";
    var tasks = h.slice(tasksStart); h = h.slice(0, tasksStart);
    h += '<section class="th-dpt" aria-label="다듬을 스킬"><div class="th-tmh"><b>🧰 다듬을 스킬</b> <span class="small muted">' + (sel.skill ? "고름 · 「" + esc(twSkName(sel.skill)) + "」" + (sel.mode ? " · " + esc(DEPT.MODE[sel.mode]) : "") : SK[0] ? "추천 · 「" + esc(twSkName(SK[0].id)) + "」" + " — " + TOPEN.layers[SK[0].src] : "후보 없음") + "</span></div>";
    h += twSkillGroups(SK, path, sel.skill, "", "room");
    if (!SK.length) h += '<p class="small muted">' + (TOPEN.unavailable(org, path) ? "프로젝트 스킬 확인 대기 중이에요. 저장한 선택은 유지해요." : "이 조직에 지정된 스킬이 없어요. 새 스킬을 제안하거나 상위 조직의 공통 스킬을 확인하세요.") + "</p>";
    h += '<div class="dept-seg" role="group" aria-label="이번 수정 · 반복 개선">' + ["once", "repeat"].map(function (v) { return '<button type="button" class="chip" data-act="thteammode" data-v="' + esc(path) + '" data-md="' + v + '" aria-pressed="' + (sel.mode === v) + '">' + DEPT.MODE[v] + "</button>"; }).join("") + "</div>";
    h += (typeof skmNote === "function" && SK.length ? skmNote() : "") + '<p class="small muted">고르는 건 개선 방향까지 — 실제 스킬 · 지침 변경은 제안을 보고 「넣어」 한 뒤에만.</p>';
    /* 🔗 합치기 추천(이 부서 · 팀 대화에서 고침 · 실패 신호가 있을 때만) · ＋ 새 스킬 만들기 — home-skillmake.js */
    if (typeof skmBoxHtml === "function") { var so = { where: T.label + " 부서 · 팀 대화", team: path, teamChat: path, skills: SK.map(function (x) { return x.id; }), check: "", kindLabel: "" }; h += skmMergeHtml("team:" + path, so) + skmBoxHtml("team:" + path, so); }
    h += "</section>";
    h += thWayTeamHtml(path, T, sel, R.open) + tasks;
    return h + "</section>";
  }
  function thWayTeamHtml(path, T, sel, open) {
    var key = "team:" + path, sl = twTeamSlack(T), dm = twTeamDuet(T), L = TOPEN.ways({ team: true, brainy: { has: twTeamChatHas(path) }, slackOn: !!S.thSlack, slack: sl, t3: {}, duet: dm });
    var P = TOPEN.pick(L, toWaySaved(key), { team: true }), A = {}, X = {}, touch = typeof t3Touch === "function" && t3Touch();
    A.brainy = '<button type="button" class="btn primary" data-act="thteamchat" data-v="' + esc(path) + '" aria-haspopup="dialog">✦ Brainy에서 이 ' + (T.u ? "팀" : "부서") + " 대화 열기</button>";
    A.slack = sl ? thSlackBtn(sl.href, "💬 " + sl.label + " 열기", "", "primary", sl.level) + '<button type="button" class="btn quiet" data-act="thteamcopy" data-v="' + esc(path) + '" data-to="slack">📋 인계 글 복사</button>' + (sl.note ? '<p class="small muted">' + esc(sl.note) + "</p>" : "") : "";
    A.t3 = '<button type="button" class="btn primary" data-act="thteamt3" data-v="' + esc(path) + '" aria-expanded="' + !!S.thTeamT3[path] + '">' + (S.thTeamT3[path] ? "T3 초안 칸 닫기" : "🧵 T3 초안 확인하고 열기") + "</button>";
    if (S.thTeamT3[path]) {
      var tx = twTeamT3Text(T, sel, open), big = tx.length > T3_MAX;
      X.t3 = '<div class="t3conf th-tmt3"><p class="small">이 글이 T3 「일진행」 초안으로 열려요 — 맞으면 아래 단추 한 번. 보내기(Send)는 T3에서 직접.</p><textarea readonly rows="8" aria-label="T3로 넘길 글">' + esc(tx) + "</textarea>" +
        (big ? '<p class="small warn">글이 길어 링크로 못 열어요 — 복사해 T3 새 대화에 붙여 넣어요.</p>' : '<div class="row"><a class="btn" href="' + esc(T3_APP + encodeURIComponent(tx)) + '">' + (touch ? "✓ 확인 — 폰 T3 앱에서 열기" : "✓ 확인 — 맥 T3 앱에서 열기") + "</a>") +
        (big ? '<div class="row">' : "") + '<button type="button" class="btn quiet" data-act="thteamcopy" data-v="' + esc(path) + '" data-to="t3">📋 글 복사</button></div></div>';
    }
    A.duet = twDuetActions(dm, 'data-act="thteamcopy" data-v="' + esc(path) + '" data-to="duet"');
    return twHtml(key, L, P, A, { extra: X });
  }

  /* ---------- 누름 ---------- */
  function twDraw() { var e = document.getElementById("th-way"); if (!e) { render(); return; } render(); }
  function thOpenAct(act, t) {
    var wk = t.getAttribute("data-wk") || "", v = t.getAttribute("data-v") || "";
    if (act === "thway") {
      var key = t.getAttribute("data-key") || ""; if (!key || t.getAttribute("aria-disabled") === "true") { var m0 = document.getElementById("th-way-msg"); if (m0) m0.textContent = "이 길은 지금 열 수 없어요 — 아래 설명을 봐 주세요."; return true; }
      if (!TOPEN.WAY[v]) return true;
      S.thWay[key] = v; toWaySave(key, v); twDraw();
      var nb = document.querySelector('#th-way [data-act="thway"][data-v="' + v + '"]'); if (nb) try { nb.focus({ preventScroll: true }); } catch (e) {}
      return true;
    }
    if (act === "thwaygo") {
      if (v === "brainy") { var cv = document.querySelector("#th-room .th-conv"), ta = cv && cv.querySelector("#wt-in"); if (cv) cv.scrollIntoView({ block: "start" }); if (ta) try { ta.focus({ preventScroll: true }); } catch (e) {} return true; }
      if (v === "slack" || v === "t3") {
        var r1 = thIdx(thBuild())[S.thSel || ""]; if (r1) S.thMore = r1.wk;
        var md1 = document.querySelector("#th-room details.th-more"); if (md1) md1.open = true;
        var tg = document.querySelector(v === "slack" ? "#th-room details.th-more a.th-slack" : "#th-room details.th-more [data-t3resume], #th-room [data-t3resume]");
        if (tg) { tg.scrollIntoView({ block: "center" }); try { tg.focus({ preventScroll: true }); } catch (e) {} tg.classList.add("th-hl"); setTimeout(function () { tg.classList.remove("th-hl"); }, 1600); }
        var m1 = document.getElementById("th-way-msg"); if (m1) m1.textContent = tg ? "⋯ 더보기의 그 단추예요 — 눌러서 열어요(홈은 보내지 않아요)." : "여는 단추를 찾지 못했어요 — ⋯ 더보기를 봐 주세요.";
        return true;
      }
      if (v === "duet") {
        var r0 = thIdx(thBuild())[S.thSel || ""]; if (r0) S.thMore = r0.wk;
        var md = document.querySelector("#th-room details.th-more"); if (md) md.open = true;
        var rd = document.querySelector("#th-room details.relay"); if (rd) { rd.open = true; rd.scrollIntoView({ block: "center" }); var rt = rd.querySelector("textarea.relay-t"); if (rt) try { rt.focus({ preventScroll: true }); } catch (e) {} }
        return true;
      }
      return true;
    }
    if (act === "thduetcopy") { twTaskDuet(wk); return true; }
    if (act === "thskmnew") {   /* 업무 중 🏢 바꾸기에서 — 같은 일의 「담당·목표 바꾸기」 칸 안 ＋ 새 스킬 만들기를 연다(같은 칸 하나만 둔다) */
      S.dpOpen[wk] = true; S.skm.open[wk] = true; S.skm.prev[wk] = false; render();
      setTimeout(function () { var n = document.querySelector('[data-skm-f="name"][data-skm-k="' + CSS.escape(wk) + '"]'), m = document.getElementById("th-msg"); if (n) { try { n.scrollIntoView({ block: "center" }); n.focus({ preventScroll: true }); } catch (e) {} } else if (m) m.textContent = "새 스킬 만들기는 이 일의 「담당·목표 바꾸기」 칸에 있어요 — 지금은 이 일이 잠겨 있어 열 수 없어요."; }, 40);
      return true;
    }
    if (act === "thteamedit") { S.thTeamEd[wk] = !S.thTeamEd[wk]; if (!S.thTeamEd[wk]) delete S.thTeamPick[wk]; render(); return true; }
    if (act === "thteampk") { var pk = S.thTeamPick[wk] || {}; if (pk.path !== v && !TOPEN.scoped(twOrg(), v, pk.skill)) { pk.skill = ""; pk.sk1 = true; } pk.path = v; S.thTeamPick[wk] = pk; render(); return true; }
    if (act === "thteamsk1") { var p1 = S.thTeamPick[wk] || {}; p1.skill = v; p1.sk1 = true; S.thTeamPick[wk] = p1; render(); return true; }
    if (act === "thteammd") { var p2 = S.thTeamPick[wk] || {}; p2.mode = p2.mode === v ? "" : v; p2.md1 = true; S.thTeamPick[wk] = p2; render(); return true; }
    if (act === "thteamset" || act === "thteamsave" || act === "thteamreset") {
      var r = thIdx(thBuild())[wk]; if (!r) return true;
      var p3 = act === "thteamsave" ? S.thTeamPick[wk] || {} : {}, ok = act === "thteamset" ? twTeamSave(r, v, t.hasAttribute("data-sk") ? t.getAttribute("data-sk") : undefined)
        : act === "thteamsave" ? twTeamSave(r, p3.path || "", p3.sk1 ? p3.skill || "" : undefined, p3.md1 ? p3.mode || "" : undefined) : twTeamSave(r, "", undefined, undefined, true);
      if (ok) { delete S.thTeamEd[wk]; delete S.thTeamPick[wk]; }
      render();
      var mm = document.getElementById("th-msg"); if (mm) mm.textContent = ok ? (act === "thteamreset" ? "팀을 고르기 전 담당 · 스킬 · 방식으로 돌렸어요 — 다음 요청부터 적용돼요." : "정했어요 — 같은 대화 그대로, 다음 요청부터 이 부서 · 스킬로 가요(보낸 건 없어요).") : "지금은 바꿀 수 없어요 — 위 안내를 봐 주세요.";
      return true;
    }
    if (act === "thteamsk") { if (t.getAttribute("data-sk") && !TOPEN.scoped(twOrg(), v, t.getAttribute("data-sk"))) return true; var s0 = tmSel(v); s0.skill = s0.skill === (t.getAttribute("data-sk") || "") ? "" : t.getAttribute("data-sk") || ""; tmPut(v, s0, true); render(); tcRedraw(t); return true; }
    if (act === "thteammode") { var s1 = tmSel(v), md2 = t.getAttribute("data-md") || ""; s1.mode = s1.mode === md2 ? "" : md2; tmPut(v, s1); render(); tcRedraw(t); return true; }
    if (act === "thteamcb") { S.tcOpen = S.tcOpen === v ? "" : v; S.tcMsg = ""; tcRedraw(t); return true; }
    if (act === "thteamask") { tcAsk(v); return true; }
    if (act === "thteamfin") { tcFinish(v); return true; }
    if (act === "thteamt3") { S.thTeamT3[v] = !S.thTeamT3[v]; render(); return true; }
    if (act === "thteammore") { closeChat(); location.hash = thTeamHref(v); return true; }
    if (act === "thteamchat") { if (typeof openTeamChat === "function") openTeamChat(v); return true; }
    if (act === "thteamcopy") {
      var org = twOrg(), T = org && TOPEN.team(org, v), to = t.getAttribute("data-to") || "", msg = document.getElementById("th-way-msg");
      if (!T) return true;
      var tx = to === "t3" ? twTeamT3Text(T, tmSel(v), TOPEN.teamRows(org, v, thAllRows(thBuild())).open) : TOPEN.teamHandoff(T, tmSel(v), "");
      if (to !== "t3" && typeof RELAY === "object" && RELAY.check(tx).length) { if (msg) msg.textContent = "주소 · 경로 · 비밀로 보이는 글이 있어 복사하지 않았어요."; return true; }
      if (to === "duet") { twDuetCopy(tx); return true; }
      thCopy(tx, "th-way-msg", to === "slack" ? "복사했어요 — Slack 방 새 글에 붙여 넣고 직접 보내요." : "복사했어요 — T3 새 대화에 붙여 넣어요.");
      return true;
    }
    return false;
  }

  /* 태스크 듀엣 — 복사만 한다. 등록된 방과 일치할 때만 한 줄 기록 절차를 붙인다. */
  function twTaskDuet(wk) {
    var r = thIdx(thBuild())[wk], msg = document.getElementById("th-way-msg"), work = r && thRelayWork(r);
    if (!work || typeof RELAY !== "object") { if (msg) msg.textContent = "이 일은 듀엣 인계를 쓸 수 없어요 — 작업실 연결이 확인된 열린 일만 돼요."; return; }
    var rm = RELAY.room(S.thDuet, work), tx = RELAY.duetText(work, { room: rm.matched && rm.key && S.thDuet && S.thDuet.syncVersion === RELAY.SYNC_VER ? rm.key : "" }, "");
    if (RELAY.check(tx).indexOf("secret") >= 0) { if (msg) msg.textContent = "비밀번호 · 키로 보이는 글이 있어 복사하지 않았어요."; return; }
    twDuetCopy(tx);
  }
  function twDuetCopy(tx) {
    thCopy(tx, "th-way-msg", "복사했어요. 듀엣 입력칸에 붙여 넣고 직접 보내세요.");
  }

  /* ---------- ✦ Brainy 부서 · 팀 대화 — brainy-home.html openTeamChat · chatRules 가 부른다 ---------- */
  function teamChatOk(path) { var org = twOrg(); return !!(org && typeof TOPEN !== "undefined" && TOPEN.team(org, path)); }
  function teamChatLabel(path) { var org = twOrg(), T = org && typeof TOPEN !== "undefined" ? TOPEN.team(org, path) : null; return T ? T.label : String(path || ""); }
  /* 보낼 때마다 지금 값으로 — 부서 · 팀 범위 · 고른 스킬 · 후보 · 열린 일 제목(이 팀에 든 것만) */
  function teamChatCtx(path) {
    var org = twOrg(), T = org && typeof TOPEN !== "undefined" ? TOPEN.team(org, path) : null;
    if (!T) return "## 부서 · 팀\n- " + String(path || "") + " — 조직도에서 지금 찾지 못했어요. 범위를 묻고 시작한다.";
    var rows = thAllRows(thBuild()), R = TOPEN.teamRows(org, path, rows), SK = TOPEN.teamSkills(org, path, rows, TALKHUB);
    var L = ["## 부서 · 팀 (이 대화의 범위)"].concat(TOPEN.teamLines(T, tmSel(path)));
    L.push("- 스킬 후보(겹 · 출처): " + (SK.length ? SK.map(function (x) { return x.id + "(" + TOPEN.layers[x.src] + " · " + x.label + ")"; }).join(", ") : "없음"));
    if ((T.projects || []).length) L.push("- 이 부서 · 팀 프로젝트: " + T.projects.join(", "));
    L.push("- 열린 일 " + R.open.length + "건" + (R.open.length ? ": " + R.open.slice(0, 12).map(function (r) { return noT(r.title) + "(" + r.wk + ")"; }).join(" · ") : " — 일 없이 방식만 다듬는다") + (R.hold || R.done ? " · 보류 " + R.hold + " · 끝 " + R.done + "(다시 열지 않는다)" : ""));
    return L.join("\n");
  }
  /* 부서 · 팀 대화의 규칙 — 그 부서 · 팀 맥락만. 개인 생활 · 오늘 기록 · 전체 데이터(chatContext) · 도구 안내는 싣지 않는다 */
  function teamChatRules(path) {
    return [
      "너는 'Brainy'다. 지금 대화는 동욱의 앱 'Brainy 홈' 안의 부서 · 팀 대화 — 이 방의 업무를 바탕으로 상위 절차와 다른 부서의 방법도 살핀다.",
      "할 일:",
      "1. 아래 「부서 · 팀」 칸과 이 대화에 나온 말만 근거로 답한다. 개인 생활 · 오늘 기록 · 건강 · 다른 부서 · 다른 프로젝트 자료는 이 대화에 없다 — 필요하면 없다고 말하고 지어내지 않는다.",
      "2. 이 대화에서 너는 앱 · 볼트에 쓰지 않고(도구 없음), 맥에 명령을 보내지 않는다. 바꿀 것은 「바꿀 줄 · 이유 · 검수 기준」으로 묶어 제안만 하고, 동욱이 「넣어」 하면 그대로 쓸 /log 글을 보여 준다 — 넣었다 · 고쳤다 · 보냈다고 말하지 않는다. 마무리는 대화창 아래 「📝 /log로 마무리」가 기록 탭 명령 칸에 초안을 넣고, 동욱이 읽고 보내야 맥이 /log 확인 절차로 이어 간다.",
      "3. 스킬 원본은 그 부서 · 팀 프로젝트의 .claude/skills와 스킬 폴더부터 대조한다 — 실제로 읽어 확인한 것만 있다고 말한다. 「이번 수정만」이면 스킬 파일 변경을 제안하지 않고 이 일의 기록 후보로만 묶는다.",
      "4. 범위는 아래 칸 그대로 — 다른 부서 · 다른 프로젝트 일과 섞지 않고, 태스크를 만들거나 끝난 일을 다시 열지 않는다. 열린 일이 없어도 방식 개선은 시작할 수 있다.",
      "5. 말투: 한국어. 친근하지만 현실적이고 직설적. 사실 → 이유 → 다음 행동. 보통 10줄 이내. 마크다운 기호(#, **, 표)는 쓰지 말고 줄바꿈과 '·', '1.'만 쓴다.",
      "",
      HOME_SKILL.rule,
      teamChatCtx(path)
    ].join("\n");
  }
  function teamChatHello(path) {
    var org = twOrg(), T = org && typeof TOPEN !== "undefined" ? TOPEN.team(org, path) : null, sel = tmSel(path);
    if (!T) return '<p class="small muted">이 부서 · 팀을 지금 조직도에서 찾지 못했어요 — 범위를 먼저 말해 주세요.</p>';
    var R = TOPEN.teamRows(org, path, thAllRows(thBuild()));
    return '<div class="tkc-ctx" role="note" aria-label="이 대화의 부서 · 팀 범위"><p class="small muted">이 대화의 범위 — 보낼 때마다 같이 가요</p><p><b>🏢 ' + esc(T.label) + "</b></p>" +
      '<p class="small">다듬을 스킬 · ' + (sel.skill ? "「" + esc(sel.skill) + "」" + (sel.mode ? " · " + esc(DEPT.MODE[sel.mode]) : "") : "아직 안 고름(부서 · 팀 방에서 골라요)") + "</p>" +
      '<p class="small">열린 일 ' + R.open.length + "건" + (R.open.length ? "" : " — 일 없이도 방식부터 다듬어요") + "</p>" +
      '<p class="small muted">이 대화는 방향을 정하는 데까지 — 앱 · 볼트에 쓰지 않아요. 실제 스킬 · 지침 변경은 제안을 보고 「넣어」 한 뒤 /log 로.</p>' +
      '<p class="small"><a href="' + esc(thTeamHref(path)) + '" data-act="chatclose">🏢 부서 · 팀 방에서 스킬 바꾸기</a></p></div>';
  }
  function teamChatStarters(path) {
    var sel = tmSel(path), sk = sel.skill ? "「" + sel.skill + "」" : "업무 스킬";
    return [sk + "에서 요즘 반복해서 막히는 단계가 뭔지 같이 찾아 줘", sk + " 개선안을 바꿀 줄 · 이유 · 검수 기준으로 제안해 줘", "열린 일이 없을 때 이 팀 방식부터 다듬는 순서를 짜 줘"];
  }
  /* ---------- 💬 부서 · 팀 대화 아래 늘 보이는 한 줄 — 대화가 쌓여도 스킬 바꾸기 · 마무리 (home-ops-chat.js opsChatBar 가 #chat-ops 에 부른다)
     · 바꾸기: 이 기기의 팀 선택(tmSel)만 바꾼다 — 대화 · 입력 칸의 쓰던 글은 그대로. 다음 보내기부터 새 스킬 · 방식이 같이 간다.
     · 개선안 요청: 입력 칸 쓰던 글 뒤에 한 줄 잇기만(보내기는 직접).
     · 마무리: 마지막 Brainy 답 + 범위 줄을 기록 탭 「명령」 칸 초안에 잇고 그 칸으로 데려간다 — 맥 /log 가 후보를 보여 주고 확인받는 기존 길. 여기서 보내지 않는다. ---------- */
  S.tcOpen = S.tcOpen || ""; S.tcMsg = S.tcMsg || "";
  function tcLastAi() { var L = ((S.chat && S.chat.turns) || []).filter(function (x) { return x.role === "assistant" && x.content && !x.pending && !x.err; }); return L.length ? L[L.length - 1].content : ""; }
  function teamChatBar(box) {
    var path = S.chat && S.chat.team, org = twOrg(), T = path && org && typeof TOPEN !== "undefined" ? TOPEN.team(org, path) : null;
    if (!T) { box.hidden = false; box.innerHTML = '<p class="small muted">이 부서 · 팀을 지금 조직도에서 찾지 못했어요 — 묻기만 돼요.</p>'; return; }
    var a = document.activeElement; if (a && box.contains(a) && (a.tagName === "TEXTAREA" || a.tagName === "INPUT")) { S.pendingRender = true; return; }
    var sel = tmSel(path), open = S.tcOpen === path, last = tcLastAi();
    var h = '<div class="tc-bar" role="group" aria-label="이 부서 · 팀 대화 — 스킬 바꾸기 · 마무리"><span class="tc-now small">🏢 <b>' + esc(T.label) + "</b> · " + (sel.skill ? "「" + esc(twSkName(sel.skill)) + "」" : '<span class="muted">스킬 안 고름</span>') + (sel.mode ? " · " + esc(DEPT.MODE[sel.mode]) : "") + "</span>" +
      '<button type="button" class="btn quiet tc-b" data-act="thteammore" data-v="' + esc(path) + '">다른 대화 방법</button>' +
      (T.app ? specialistLink(T.app, T.uLabel) : "") +
      '<button type="button" class="btn quiet tc-b" data-act="thteamcb" data-v="' + esc(path) + '" aria-expanded="' + open + '" aria-controls="tc-pick">' + (open ? "닫기" : "바꾸기") + "</button>" +
      '<button type="button" class="btn quiet tc-b" data-act="thteamask" data-v="' + esc(path) + '" title="입력 칸에 넣기만 — 보내기는 직접">✍ ' + (sel.mode === "once" ? "이번 수정 정리" : "스킬 제안 받기") + '</button>' +
      '<button type="button" class="btn tc-b" data-act="thteamfin" data-v="' + esc(path) + '"' + (last ? "" : ' disabled title="먼저 대화에서 개선안을 받아요"') + ">📝 /log로 마무리</button></div>";
    if (open) {
      var SK = TOPEN.teamSkills(org, path);
      h += '<div class="tc-pick" id="tc-pick">' + twSkillGroups(SK, path, sel.skill, "", "chat") +
        '<div class="chips" role="group" aria-label="이번 수정 · 반복 개선">' + ["once", "repeat"].map(function (m) { return '<button type="button" class="chip" data-act="thteammode" data-v="' + esc(path) + '" data-md="' + m + '" aria-pressed="' + (sel.mode === m) + '">' + DEPT.MODE[m] + "</button>"; }).join("") + "</div>" +
        '<p class="small muted">바꿔도 지난 대화 · 쓰던 글은 그대로예요 — 다음 보내기부터 새 스킬 · 방식이 같이 가요. 「이번 수정」은 스킬 파일을 고치지 않아요.</p></div>';
    }
    if (S.tcMsg) h += '<p class="small" role="status">' + esc(S.tcMsg) + "</p>";
    box.hidden = false; box.innerHTML = h;
  }
  function tcRedraw(t) {
    if (!S.chat || !S.chat.team || typeof opsChatBar !== "function") return;
    var box = document.getElementById("chat-ops"); if (!box || (t && !box.contains(t))) return;
    var ab = t && t.getAttribute("data-act"), av = t && (t.getAttribute("data-sk") || t.getAttribute("data-md") || "");
    opsChatBar();
    var n = ab && box.querySelector('[data-act="' + ab + '"]' + (ab === "thteamsk" ? '[data-sk="' + av + '"]' : ab === "thteammode" ? '[data-md="' + av + '"]' : "")); if (n) try { n.focus({ preventScroll: true }); } catch (e) {}
  }
  /* 개선안 요청 — 쓰던 글 뒤에 잇기만 */
  function tcAsk(path, assign) {
    var inp = document.getElementById("chat-input"); if (!inp || !S.chat || S.chat.team !== path) return;
    var sel = tmSel(path), q = (sel.skill ? "「" + sel.skill + "」" : "업무 스킬") + (sel.mode === "once" ? " — 이번 수정만(스킬 파일은 그대로): 이 일에서 바꿀 것과 남길 기록 후보를 정리해 줘" : " 개선안을 바꿀 줄 · 이유 · 검수 기준으로 정리해 줘. " + HOME_SKILL.draft(null));
    if (assign) {
      var T = TOPEN.team(twOrg(), path);
      if (!T) return;
      q = "「" + T.label + "」에서만 쓸 스킬 지정안을 만들어 줘. 이 조직에서 반복하는 일을 확인하고, 스킬 이름과 쓰는 상황, 절차, 검수 기준을 제안해 줘. 다른 조직과 공통 원본은 그대로 두고 내 확인 전에는 변경하지 마.";
    }
    var cur = inp.value.replace(/\s+$/, ""); inp.value = cur.endsWith(q) ? cur : cur ? cur + "\n" + q : q;
    try { inp.dispatchEvent(new Event("input", { bubbles: true })); inp.focus(); } catch (e) {}
    S.tcMsg = "입력 칸에 넣었어요 — 고쳐서 직접 보내요."; tcRedraw(null);
  }
  /* 마무리 — 기록 탭 「명령」 칸 초안에 잇고 그 칸으로. 보내기 · /log 반영 · 승인은 그 칸과 맥에서 사람이 */
  function tcFinish(path) {
    var org = twOrg(), T = org && TOPEN.team(org, path), last = tcLastAi();
    if (!T || !S.chat || S.chat.team !== path) return;
    if (!last) { S.tcMsg = "아직 Brainy 답이 없어요 — 먼저 개선안을 받아요."; tcRedraw(null); return; }
    var tx = TOPEN.teamFinish(T, tmSel(path), last), cur = String(S.cmdText || "").replace(/\s+$/, "");
    if (cur.indexOf(tx) >= 0) tx = ""; S.cmdText = cur ? (tx ? cur + "\n\n" + tx : cur) : tx;
    S.cmdMsg = "부서 · 팀 대화 마무리 초안을 넣었어요 — 읽고 고친 뒤 「보내기」를 눌러야 맥에 가요. 맥은 /log 후보를 먼저 보여 주고 확인을 받아요."; S.cmdErr = false;
    if (typeof closeChat === "function") closeChat();
    if (location.hash !== "#notes/led") location.hash = "#notes/led"; else render();
    setTimeout(function () { var ce = document.getElementById("cmd-input"); if (ce) { ce.scrollIntoView({ block: "center" }); try { ce.focus({ preventScroll: true }); ce.setSelectionRange(ce.value.length, ce.value.length); } catch (e) {} } }, 60);
  }
