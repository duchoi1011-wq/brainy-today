/* 🚪 이어갈 곳 · 🏢 맡을 부서 · 팀 계산 (2026-12-29 동욱 「추천대화창으로 진행하고 … 키는 방법은 슬랙, t3 듀엣, 자체 브레이니 등으로 선택해서」
   · 「개발 자체의 개선을 진행하려면 개발부서에서 … 브랜드 채널에서 일하는 방식을 개선하려면 그 콘텐츠팀 대화창에서」 · 「내가 일을 함과동시에 어떤 스킬을 개선할지 정하는거지」)
   순수 계산 — 브라우저(window.TOPEN)와 node 시험(require) 둘 다. 화면은 home-talkhub.js(방 머리 · 팀 방) · home-org-dept.js(조직도 입구).
   지킬 것:
     · 고르기 · 열기는 대화를 여는 것까지 — 보내기 · 실행 · 승인 · 완료가 아니다. 여기는 아무것도 보내지 않는다.
     · 기존 것 먼저 — 이 일의 원래 T3 대화(맥이 확인한 것) › Slack 원글(번호 · 프로젝트 · 제목이 맞는 것) › 등록된 듀엣 방 › 원래 Brainy 대화. 없으면 대체(방 입구 · 초안 · 목록)와 다음 행동을 글로.
     · 부서 · 팀은 조직도 정본(맥이 올린 snapshot/main.org)에서만 — 부서 · 팀 이름 · 브랜드 · 주소를 이 저장소에 적지 않는다(공개 저장소).
       소속은 조직도 규칙(ORGDEPT.ruleOf — 프로젝트 먼저, 그다음 제목 낱말)이 정한다. 제목에 같은 브랜드 이름이 있어도 다른 프로젝트(광고 실습 · 광고 · 응대)의 팀으로 옮기지 않는다.
     · 앱 · 도구를 고치는 말(DEPT.suggest → 분류 dev)이면 개발 부서를 추천한다 — 추천일 뿐, 사람이 고른 것만 쓴다.
     · 이 방 지정·프로젝트 → 상위 지정 → 다른 조직 지정 순으로 제안한다. 다른 프로젝트 전용 원본과 업무 자료는 제외한다.
     · (같은 날 보강) 팀 Slack 은 조직도의 slackProject(Slack 설정의 프로젝트 = 허브 이름)와 space(그 허브의 방 키)로 「같은 허브」 방만 — 같은 방 키가
       다른 허브에 하나뿐이어도 그 허브로 가지 않는다. 팀 듀엣은 조직도의 duetRoom(논리키)을 듀엣 설정 rooms 의 엄격한 주소 검사(RELAY.roomKey)로만.
     · 마무리 — 「이번 수정만(once)」은 스킬 수정 요청이 아니라 이 태스크에만. 조직도에 없는 팀 · 그 팀 후보에 없는 스킬(낡은 선택)은 자동으로 쓰지 않는다.
     · 스킬 원본은 그 부서 · 팀 프로젝트의 .claude/skills 가 먼저(프로젝트의 스킬 폴더도 확인한다) — 인계 · 마무리 글에 적는다. */
(function (root) {
  var NODE = typeof module === "object" && module.exports && typeof require === "function";
  var ORG = NODE ? require("./org-dept.js") : root.ORGDEPT;

  function nfc(s) { s = String(s == null ? "" : s); return s.normalize ? s.normalize("NFC") : s; }
  function str(s, n) { s = nfc(s).replace(/\s+/g, " ").trim(); return n && s.length > n ? s.slice(0, n) : s; }

  /* ---------- 🚪 이어갈 곳 ---------- */
  var WAY = { brainy: { icon: "✦", label: "Brainy" }, slack: { icon: "💬", label: "Slack" }, t3: { icon: "🧵", label: "T3" }, duet: { icon: "🎙", label: "듀엣" } };
  var ORDER = ["brainy", "slack", "t3", "duet"], PRI = ["t3", "slack", "duet", "brainy"];
  var ST = { linked: "기존 대화", alt: "대체", wait: "확인 중", off: "못 열어요" };
  var WHY = { t3: "이 일의 원래 T3 대화가 있어요", slack: "이 일의 Slack 원글이 있어요", duet: "이 일에 등록된 듀엣 방이 있어요", brainy: "이 일의 원래 Brainy 대화예요" };
  function mk(id, st, where, next) { return { id: id, icon: WAY[id].icon, label: WAY[id].label, st: st, stLabel: ST[st], where: where, next: next }; }
  /* o = { team: 팀 방인가, task: 태스크와 이어진 일인가,
           brainy: { c: "pw"|"ad"|"ops"|"wait"|"none", tx, has(팀 방 — 지난 팀 대화가 있나) },
           slackOn: Slack 설정을 읽었나, slack: TSLACK.resolve/place 결과 { level, label } | null,
           t3: { resume: T3R.view 결과 | null, touch }, duet: RELAY.room 결과 { matched, why } | null } */
  function ways(o) {
    o = o || {}; var L = [], b = o.brainy || {}, s = o.slack, t3 = o.t3 || {}, d = o.duet;
    if (o.team) L.push(b.has ? mk("brainy", "linked", "이 부서 · 팀의 지난 Brainy 대화", "열면 지난 말 뒤에 이어 써요 — 보내기는 직접")
      : mk("brainy", "alt", "이 부서 · 팀의 Brainy 대화가 아직 없어요 — 새로 시작해요", "열면 부서 · 팀과 고른 스킬이 첫 요청부터 같이 가요 — 보내기는 직접"));
    else if (b.c === "pw" || b.c === "ad") L.push(mk("brainy", "linked", "이 일의 원래 Brainy 대화 · " + (b.tx || "작업실 개별 대화"), "아래 대화 칸에 이어 써요 — 보내기는 직접"));
    else if (b.c === "wait") L.push(mk("brainy", "wait", "원래 대화를 찾는 중이에요", "작업실 자료를 다 읽으면 이 자리에 열려요"));
    else if (b.c === "ops") L.push(mk("brainy", "alt", "작업실 태스크와 이어지지 않은 업무예요 — 업무 자세히의 「묻기 · 정하기」", "업무 자세히에서 묻고 정해요"));
    else L.push(mk("brainy", "alt", "원래 대화가 없어요 — 이 일 AI 대화를 새로 열어요", "열면 이 일 맥락이 같이 가요 — 보내기는 직접"));
    if (!o.slackOn) L.push(mk("slack", "wait", "Slack 설정을 읽는 중이거나 아직 못 읽었어요", "잠시 뒤 다시 보거나, 업무 입구에서 시작해요"));
    else if (!s) L.push(mk("slack", "off", o.team ? "Slack 설정에 이 부서 · 팀 방이 없어요" : "Slack 설정에 이 일 · 프로젝트 방이 없어요", "다른 곳에서 이어가요"));
    else if (s.level === "post") L.push(mk("slack", "linked", "이 일의 Slack 원글", "원글 댓글로 이어가요 — 홈은 보내지 않아요"));
    else L.push(mk("slack", "alt", (o.team ? "" : "이 일 원글은 없어요 — ") + (s.label || "Slack 방") + "에서 시작해요",
      o.team ? "새 글 첫 줄에 부서 · 팀과 고른 스킬을 적어요(「📋 인계 글 복사」) — 홈은 보내지 않아요" : "새 글에 「📋 번호 · 주소 복사」를 붙여요 — 원글 연결은 ⋯ 더보기 › Slack 글 연결에서 검증 요청"));
    if (!o.task && !o.team) L.push(mk("t3", "off", "태스크와 이어진 일만 T3 초안을 열어요", "업무 자세히에서 이어가요"));
    else if (t3.resume && !o.team) L.push(mk("t3", "linked", t3.resume.href ? "이 일의 원래 T3 대화(맥이 이어 둔 것)" : "이 일의 원래 T3 대화는 맥 T3 앱에서만 열려요",
      t3.resume.href ? "그 대화를 그대로 열어요 — 새 글 · 다시 실행 없음" : "맥에서 이어 열어요 — 여기서 새 초안을 열면 같은 일이 두 번 돌 수 있어요"));
    else L.push(mk("t3", "alt", o.team ? "「일진행」에 이 부서 · 팀 범위의 새 초안을 열어요" : "원래 T3 대화가 없어요 — 「일진행」 초안을 확인하고 열어요", "T3에서 보내기(Send)를 눌러야 시작돼요"));
    if (o.team) L.push(d && d.matched ? mk("duet", "linked", "이 부서 · 팀에 등록된 듀엣 방", "필요하면 인계 글을 복사한 뒤 방에서 직접 보내요")
      : mk("duet", "alt", "이 부서 · 팀 듀엣 방이 확인되지 않았어요(" + ((d && d.why) || "등록 없음") + ") — 목록에서 방을 골라요", "「📋 인계 글 복사」 뒤 그 방에 붙여 넣고 직접 보내요"));
    else if (!d) L.push(mk("duet", "off", "작업실 연결이 확인된 열린 일만 듀엣 인계를 써요", "Brainy나 T3에서 이어가요"));
    else if (d.matched) L.push(mk("duet", "linked", "이 일에 등록된 듀엣 방", "인계 글을 복사한 뒤 듀엣 방에 붙여 넣고 직접 보내요"));
    else L.push(mk("duet", "alt", "이 일의 듀엣 방이 확인되지 않았어요(" + (d.why || "등록 없음") + ") — 목록에서 방을 골라요", "인계 글을 복사한 뒤 목록에서 방을 골라 직접 보내요"));
    return L;
  }
  /* 무엇을 먼저 보일까 — 이 기기에서 고른 곳(못 여는 곳이면 무시) › 기존 대화(T3 원래 대화 › Slack 원글 › 듀엣 방 › Brainy) › Brainy */
  function pick(L, saved, o) {
    o = o || {}; var by = {}; (L || []).forEach(function (w) { by[w.id] = w; });
    if (saved && by[saved] && by[saved].st !== "off") return { id: saved, why: "이 기기에서 고른 곳", saved: true };
    for (var i = 0; i < PRI.length; i++) { var w = by[PRI[i]]; if (w && w.st === "linked" && !(w.id === "t3" && o.touch)) return { id: w.id, why: WHY[w.id], saved: false }; }
    return { id: "brainy", why: o.team ? "부서 · 팀 대화는 Brainy에서 시작해요" : "다른 곳에 이어진 대화가 없어 Brainy에서", saved: false };
  }

  /* ---------- 🏢 부서 · 팀 (조직도 정본) ---------- */
  function deptOf(org, path) { var d = String(path || "").split("/")[0]; return ((org && org.depts) || []).filter(function (x) { return x && x.id === d; })[0] || null; }
  function skillIds(v) { return (Array.isArray(v) ? v : []).map(function (x) { return str(x && typeof x === "object" ? x.id : x, 60); }).filter(function (x) { return /^[\w.-]{2,60}$/.test(x); }); }
  /* path("부서" 또는 "부서/팀") → { path, d, u, label, dLabel, uLabel, space, app, projects, skills } | null — 조직도에 있는 것만 */
  function team(org, path) {
    path = String(path || ""); if (!org || !path || !/^[\w-]{1,40}(?:\/[\w-]{1,40})?$/.test(path)) return null;
    var D = deptOf(org, path), uid = path.split("/")[1] || ""; if (!D) return null;
    var U = uid ? (D.units || []).filter(function (u) { return u && u.id === uid; })[0] : null; if (uid && !U) return null;
    // 대화 키는 그대로 둔다. 상위 조직은 같은 부서의 실재하는 한 단계만 허용한다.
    var P = U && U.parent && D.units.find(function (x) { return x && x.id === U.parent && !x.parent; });
    if (U && U.parent && !P) return null;
    var parent = P ? D.id + "/" + P.id : U ? D.id : "";
    var children = (D.units || []).filter(function (x) {
      return x && !x.auto && (x.parent || "") === uid && /^[\w-]{1,40}$/.test(x.id);
    }).map(function (x) { return D.id + "/" + x.id; });
    var dl = str(D.name, 40) || D.id, ul = U ? str(U.name, 40) || U.id : "";
    var pick = function (k) { return U && U[k] != null && U[k] !== "" ? U[k] : D[k]; }, sp = str(pick("slackProject"), 120), dr = String(pick("duetRoom") || "");
    return { path: path, d: D.id, u: U ? U.id : "", dLabel: dl, uLabel: ul, icon: str(D.icon, 4), parent: parent, children: children, label: dl + (P ? " › " + str(P.name, 40) : "") + (U ? " › " + ul : ""),
      space: U && typeof U.space === "string" ? U.space : "", app: U && /^https:\/\//.test(U.app || "") ? U.app : "",
      projects: (U ? U.projects : D.projects) || [], skills: skillIds(U ? U.skills : D.skills),
      slackProject: sp, duetRoom: /^[\w-]{1,40}$/.test(dr) ? dr : "" };
  }
  /* 팀 Slack 방 — c: TSLACK.parse 결과, SL: TSLACK. 허브 = slackProject(있으면 그것 하나) › 없으면 팀 프로젝트 이름들.
     ① 그 허브의 space 방(딱 하나일 때) ② 그 허브의 기본방(허브가 하나로 정해질 때) ③ 업무 입구. 다른 허브의 같은 키 방으로는 가지 않는다 */
  function teamSlack(c, T, SL) {
    if (!c || !T || !SL) return null;
    var hubs = T.slackProject ? [T.slackProject] : (T.projects || []).map(function (n) { return str(n, 120); }).filter(Boolean), hit = [];
    if (T.space) hubs.forEach(function (p) { var x = SL.spaceOf(c, p, T.space); if (x && !hit.some(function (y) { return y.ch === x.ch; })) hit.push(x); });
    if (hit.length === 1) return { href: hit[0].href, level: "space", label: "Slack 「" + hit[0].project + " › " + hit[0].label + "」 방", project: hit[0].project, note: "" };
    var pj = hit.length ? [] : hubs.map(function (p) { return SL.spaceOf(c, p, ""); }).filter(Boolean);
    if (pj.length === 1) return { href: pj[0].href, level: "proj", label: "Slack 「" + pj[0].project + "」 기본방", project: pj[0].project, note: T.space ? "이 팀 방이 그 허브 설정에 없어 허브 기본방으로 열어요" : "" };
    var e = SL.place(c, "", ""); if (!e) return null;
    return { href: e.href, level: "entry", label: "Slack 업무 입구", project: "", note: hit.length > 1 || pj.length > 1 ? "이 팀의 허브가 여럿이라 정하지 못했어요 — 조직도에 slackProject 를 정하면 그 방으로 열려요" : T.slackProject ? "Slack 설정에 조직도의 이 팀 허브가 없어요" : "조직도에 이 팀의 Slack 허브(slackProject)가 없어 업무 입구로 열어요" };
  }
  /* 팀 듀엣 방 — cfg: 듀엣 설정({ rooms }), RL: RELAY(roomKey). 등록 키가 없거나 주소 검사에 걸리면 목록 */
  function teamDuet(cfg, T, RL) {
    if (!T || !RL || !RL.roomKey) return null;
    if (!T.duetRoom) return { url: RL.DUET_LIST, matched: false, why: "조직도에 이 부서 · 팀 듀엣 방 키 없음" };
    return RL.roomKey(cfg, T.duetRoom);
  }
  function teams(org) {
    var L = []; ((org && org.depts) || []).forEach(function (D) { if (!D || !D.id) return; var t = team(org, D.id); if (t) L.push(t); (D.units || []).forEach(function (u) { var x = u && team(org, D.id + "/" + u.id); if (x) L.push(x); }); });
    return L;
  }
  /* 이 일의 원래 소속 — 조직도 규칙 그대로(프로젝트 먼저). 안 맞으면 "" */
  function ownTeam(org, row) { if (!org || !ORG || !ORG.valid(org) || !row) return ""; var p = ORG.ruleOf(org, { title: row.title, proj: row.proj || row.project || "" }); return team(org, p) ? p : ""; }
  /* 개발 부서 — 분류 dev 일이 사는 부서. 규칙이 dev 분류 일을 보낸 곳이 없으면 이름에 「개발」이 든 부서 */
  function devDept(org) {
    var D = ((org && org.depts) || []).filter(function (x) { return x && /개발/.test(nfc(x.name)); })[0] || ((org && org.depts) || []).filter(function (x) { return x && x.id === "dev"; })[0];
    return D ? D.id : "";
  }
  function isDev(org, path) { var d = devDept(org); return !!d && String(path || "").split("/")[0] === d; }
  /* 고칠 앱 주소 → 개발 부서 안 그 앱 팀(앱 주소가 같은 곳). 모르면 개발 부서 전체 */
  function devTeamFor(org, href) {
    var d = devDept(org); if (!d) return "";
    var base = function (u) { return String(u || "").replace(/[?#].*$/, "").replace(/\/+$/, ""); }, h = base(href);
    var D = deptOf(org, d), U = h ? (D.units || []).filter(function (u) { var a = base(u && u.app); return a && (h === a || h.indexOf(a + "/") === 0); })[0] : null;
    return U ? d + "/" + U.id : d;
  }
  /* 맡을 곳 추천 — o = { sug: DEPT.suggest 결과 | null, href: 이 일 결과 보는 앱 주소 } */
  function teamRec(org, row, o) {
    o = o || {}; var own = ownTeam(org, row), sug = o.sug;
    if (sug && sug.id === "dev" && !isDev(org, own)) { var p = devTeamFor(org, o.href); if (p) return { path: p, own: own, why: "「" + str(sug.from, 30) + "」 — 앱 · 도구를 고치는 일은 개발 부서에서", src: "said" }; }
    if (own) return { path: own, own: own, why: "조직도 규칙 — 프로젝트 「" + str(row.proj || row.project || "없음", 30) + "」", src: "rule" };
    return { path: "", own: "", why: "조직도 규칙에 맞는 부서가 없어요 — 직접 골라 주세요", src: "none" };
  }
  /* 일의 소속 p 가 이 팀(부서 전체면 그 부서의 모든 팀)에 드나 */
  function inTeam(p, T) { return !!p && !!T && (p === T.path || T.children.indexOf(p) >= 0 || (!T.u && p.split("/")[0] === T.d)); }
  function projectOnly(org) {
    var st = unavailable(org) ? {} : org.skillSt, shared = new Set(skillIds(st.common).concat(skillIds(st.store)));
    var privateIds = new Set();
    Object.values(st.teams || {}).forEach(function (ids) {
      skillIds(ids).forEach(function (id) { if (!shared.has(id)) privateIds.add(id); });
    });
    return privateIds;
  }
  // 조직도 검색·보유 수에는 이 조직의 지정과 프로젝트 원본만 센다.
  function localSkills(org, path, privateIds) {
    var t = team(org, path);
    if (!t) return [];
    var local = unavailable(org) ? [] : skillIds(org.skillSt.teams[path]);
    privateIds = privateIds || projectOnly(org);
    var assigned = t.skills.filter(function (id) { return !privateIds.has(id) || local.includes(id); });
    return Array.from(new Set(assigned.concat(local))).map(function (id) {
      return { id: id, src: local.includes(id) ? "project" : "team", label: t.label };
    });
  }
  var layers = { team: "이 방", project: "이 방", parent: "상위", other: "다른 부서" };
  function teamSkills(org, path) {
    var chain = trail(org, path).reverse();
    if (!chain.length) return [];
    var privateIds = projectOnly(org), out = localSkills(org, path, privateIds);
    var seen = new Set(out.map(function (x) { return x.id; }));
    function add(t, src) {
      t.skills.forEach(function (id) {
        if (seen.has(id) || privateIds.has(id)) return;
        seen.add(id);
        out.push({ id: id, src: src, label: t.label });
      });
    }
    chain.slice(1).forEach(function (t) { add(t, "parent"); });
    teams(org).forEach(function (t) { if (!chain.some(function (a) { return a.path === t.path; })) add(t, "other"); });
    return out;
  }
  var scopeRule = "스킬 제안은 이 방과 상위 절차, 다른 부서 스킬, 새 자동화까지 살핀다. 근거가 있으면 상위나 다른 부서 안을 하나 이상 포함하고 각 안의 겹을 적는다. 다른 채널·사업의 자료는 섞지 않는다. 고르기 전에는 바꾸지 않는다.";
  function scoped(org, path, skill) {
    return !!skill && teamSkills(org, path).some(function (s) { return s.id === skill; });
  }
  function unavailable(org, path) {
    return !org || !org.skillSt || org.skillSt.v !== 1 || !!org.skillSt.err || !org.skillSt.teams;
  }
  function scopeNote(T) {
    return "선택한 조직 키: " + T.path + (T.projects.length ? " · 프로젝트: " + T.projects.join(", ") : "") +
      " — " + scopeRule + " 공통 원본의 변경은 별도로 결정한다.";
  }
  function trail(org, path) {
    var res = [], t = team(org, path);
    while (t) { res.unshift(t); t = t.parent && team(org, t.parent); }
    return res;
  }
  /* 그 팀에 든 일(열린 것 · 보류 · 끝 수) — 일을 만들거나 다시 열지 않는다. 보기만 */
  function teamRows(org, path, rows) {
    var T = team(org, path); if (!T) return { open: [], hold: 0, done: 0 };
    var R = { open: [], hold: 0, done: 0 };
    (rows || []).forEach(function (r) {
      if (!inTeam(ownTeam(org, r), T)) return;
      var m = r.state && r.state.main; if (m === "done") R.done++; else if (m === "hold") R.hold++; else R.open.push(r);
    });
    return R;
  }
  var SRC = "스킬 원본은 그 부서 · 팀 프로젝트의 .claude/skills 부터 대조한다(프로젝트의 스킬 폴더도 확인한다) — 없을 때만 계정 공통 스킬, 둘 다 없으면 없다고 말한다";
  var SRC_ME = "스킬 원본: 그 부서 · 팀 프로젝트의 .claude/skills 부터 대조해 주세요(프로젝트의 스킬 폴더도 확인해요) — 없을 때만 계정 공통 스킬, 둘 다 없으면 없다고 말해 주세요.";
  var MODE_L = { once: "이번 수정만 — 스킬 파일은 고치지 않는다. 배운 것은 이 일 · 이 대화 기록 후보로만", repeat: "반복 개선 — 스킬 개선안(바꿀 줄 · 이유 · 검수 기준)을 제안" };
  var MODE_ME = { once: "이번 수정만 — 스킬 파일은 고치지 말고, 배운 것은 이 일 · 이 대화 기록 후보로만 남겨요.", repeat: "반복 개선 — 스킬 개선안(바꿀 줄 · 이유 · 검수 기준)을 제안해요." };
  /* 다음 요청 · 초안 · 인계에 붙는 줄 — 부서 · 팀과 고른 스킬. 방향 결정과 실제 변경 승인을 나눈다 */
  function teamLines(T, sel, opt) {
    if (!T) return [];
    opt = opt || {}; sel = sel || {};
    var L = ["[부서 · 팀 — " + (opt.task ? "이 일(" + opt.task + ")을 맡을 곳 · " : "") + "사용자가 고름]", "- 부서 · 팀: " + T.label + (opt.from && opt.from !== T.label ? " (원래 소속 " + opt.from + ")" : "")];
    L.push("- " + scopeNote(T));
    if (sel.skill) L.push("- 이번에 다듬을 스킬: " + sel.skill + (sel.mode === "repeat" ? " · 반복 개선" : sel.mode === "once" ? " · 이번 수정만" : "") + " — 실제로 읽어 확인하기 전엔 그 스킬이 있다 · 썼다고 말하지 않는다");
    else L.push("- 다듬을 스킬: 아직 안 고름 — 후보만 제안한다");
    if (MODE_L[sel.mode]) L.push("- 방식: " + MODE_L[sel.mode]);
    L.push("- " + SRC);
    L.push("- 범위: 이 부서 · 팀의 일하는 방식을 함께 정하는 데까지. 개선 방향은 제안 · 결정까지만 — 스킬 파일 · 지침 · 자동화 · 조직도는 직접 고치지 않고, 바꿀 줄 · 이유 · 검수 기준을 보여 준 뒤 사용자가 「넣어」 한 것만 /log 로 남긴다.");
    L.push("- 태스크를 새로 만들거나 끝난 일 · 보류한 일을 다시 열지 않는다. 다른 부서 · 다른 프로젝트 일과 섞지 않는다. 발송 · 게시 · 결제 · 계정 설정 변경은 하지 않는다.");
    return L;
  }
  /* 듀엣 · Slack · T3 에 붙여 넣을 팀 인계 글 — 사람이 직접 붙여 넣는다. 주소 · 경로 · 비밀은 부르는 쪽이 RELAY.check 로 막는다 */
  function teamHandoff(T, sel, said) {
    if (!T) return "";
    sel = sel || {}; var L = ["부서 · 팀: " + T.label, "이번에 다듬을 스킬: " + (sel.skill || "아직 안 고름(후보만)")];
    if (MODE_ME[sel.mode]) L.push("방식: " + MODE_ME[sel.mode]);
    L.push(scopeNote(T), SRC_ME, "범위: 이 부서 · 팀의 일하는 방식 개선 — 방향을 함께 정하는 데까지. 스킬 · 지침 파일은 바꿀 줄 · 이유 · 검수 기준을 제안만 하고, 내가 「넣어」 한 것만 반영해요. 태스크를 만들거나 끝난 일을 다시 열지 않아요.");
    var t = str(said, 1000); L.push("내가 쓴 말: " + (t || "(없음)"));
    return L.join("\n");
  }
  /* 담당 전환 기록 s 에 팀 고르기 적용 — o = { path, skill?, mode?(undefined 면 그대로), dev: 개발 부서 팀이고 dev 분류가 있나, reset }.
     명시적으로 바꾼 것만 바꾼다. 처음 팀을 고를 때 그 전 담당 · 스킬 · 방식을 pre 로 남기고, 「원래대로」(reset)가 그대로 되돌린다.
     개발 팀이면 담당도 dev, 개발 팀 → 다른 팀이면 팀 고르기 전 담당으로(사람이 고른 다른 담당은 건드리지 않음) */
  function teamApply(s, o) {
    s = Object.assign({}, s); o = o || {};
    if (o.reset) { var P = s.pre; if (P) { s.to = P.to; s.skill = P.skill || ""; s.mode = P.mode || ""; } s.team = ""; s.pre = null; return s; }
    if (!s.team && !s.pre) s.pre = { to: s.to, skill: s.skill || "", mode: s.mode || "" };
    s.team = o.path || "";
    if (o.skill !== undefined) s.skill = o.skill || "";
    if (o.mode !== undefined) s.mode = o.mode || "";
    if (o.dev) s.to = "dev";
    else if (s.to === "dev" && s.pre && s.pre.to !== "dev") s.to = s.pre.to;
    return s;
  }
  /* 끝난 일 마무리 — 업무 중 고른 것(담당 전환 기록 s) → 맥에 보낼 { v: skill|task, skill, team, mode, asked, note } | null.
     once · 조직도에 없는 팀 · 팀 없이 고른 스킬 · 그 팀 후보에 없는 스킬은 스킬 수정 요청으로 넘기지 않고 이 태스크에만 */
  function keepPick(org, s, rows, HUB) {
    if (!s || !(s.team || s.skill)) return null;
    var T = s.team ? team(org, s.team) : null, out = { v: "task", skill: "", team: T ? T.label : "", mode: s.mode === "once" || s.mode === "repeat" ? s.mode : "", asked: s.skill || "", note: "" };
    if (s.team && !T) out.note = "고른 부서 · 팀이 지금 조직도에 없어요(낡은 선택)";
    else if (!s.skill) out.note = "";
    else if (out.mode === "once") out.note = "「이번 수정만」으로 골랐어요 — 스킬은 그대로";
    else if (!T) out.note = "부서 · 팀 없이 고른 스킬이라 맞는지 확인할 수 없어요";
    else if (!scoped(org, T.path, s.skill)) out.note = "고른 스킬이 지금 그 부서 · 팀 후보에 없어요(낡은 선택)";
    else { out.v = "skill"; out.skill = s.skill; }
    return out;
  }
  /* 부서 · 팀 대화 마무리 — 기록 탭 「명령」 칸에 넣을 /log 요청 초안(보내기는 사람이 그 칸에서). last: 마지막 Brainy 답 */
  function teamFinish(T, sel, last) {
    if (!T) return "";
    sel = sel || {}; var a = str(last, 1500);
    var L = ["/log 부서 · 팀 대화 마무리 — " + T.label,
      "- 다듬은 스킬: " + (sel.skill || "안 고름 — 대화에서 정한 것만") + (sel.mode === "once" ? " · 이번 수정만" : sel.mode === "repeat" ? " · 반복 개선" : "")];
    if (MODE_L[sel.mode]) L.push("- 방식: " + MODE_L[sel.mode]);
    L.push("- " + scopeNote(T), "- " + SRC, "- 대화에서 정한 것(마지막 Brainy 답): " + (a || "(아직 없음 — 대화에서 먼저 정하기)"),
      "- 순서: /log 규칙대로 후보와 바꿀 줄 · 이유 · 검수 기준을 먼저 보여 주고, 동욱이 고르고 「넣어」 한 것만 반영한다. 태스크를 새로 만들거나 끝난 일을 다시 열지 않고, 다른 부서 · 프로젝트와 섞지 않는다. 발송 · 게시 · 결제는 하지 않는다.");
    return L.join("\n");
  }

  var api = { WAY: WAY, ORDER: ORDER, PRI: PRI, ST: ST, ways: ways, pick: pick, team: team, teams: teams, ownTeam: ownTeam, devDept: devDept, isDev: isDev, devTeamFor: devTeamFor,
    scopeRule: scopeRule, layers: layers, localSkills: localSkills, teamRec: teamRec, teamSkills: teamSkills, scoped: scoped, unavailable: unavailable, trail: trail, teamRows: teamRows, teamLines: teamLines, teamHandoff: teamHandoff, teamSlack: teamSlack, teamDuet: teamDuet, keepPick: keepPick, teamFinish: teamFinish, teamApply: teamApply };
  if (NODE) module.exports = api; else root.TOPEN = api;
})(typeof window !== "undefined" ? window : globalThis);
