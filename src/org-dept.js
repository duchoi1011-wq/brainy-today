/* 🗂 조직도 — 부서별 배치와 「끝난 일 → 어떤 스킬을 최적화할까요?」 계산 (2026-12-29 동욱 「내 볼트에 있는 부서 별로 끊어서 … 일이 마무리가 되면 전체 스킬로 남길까요?」
   · 「모든 일의 마무리에 어떤 스킬을 최적화할지 묻는게 대화의 방향인거야」). 화면은 home-org-dept.js. 여기는 계산만 — node 로도 돈다(tests/home/orgdept.cjs).
   · 부서 · 소속 · 나누는 규칙은 이 저장소에 적지 않는다(공개 저장소) — 맥이 에이전트 볼트 조직도 정본을 snapshot/main.org 로 올린다(org_app.py).
   · 규칙은 위에서부터 처음 맞는 줄. 안 맞는 일은 「부서 미정」으로 보인다 — 짐작해 넣지 않고, 숨기지도 않는다. */
(function (root) {
  var RANK = { mine: 0, direct: 1, doing: 2, todo: 3 };
  var SKN = { "content-discovery": "주제 발굴", "content-recommend": "콘텐츠 추천", "mosol-team": "채널 제작 절차",
    "content-source": "소재 찾기", "content-production": "대본 쓰기", "content-check": "내보내기 전 검수", "video-editing": "영상 편집", mixer: "편집 믹서", "shorts-draft": "쇼츠 초안", "subtitle-review": "자막 검수",
    "publish-run": "게시 순서", "youtube-channel-check": "유튜브 채널 점검", "course-practice": "강의 · 광고 실습 진행", "learn-log": "배운 것 기록", "marketing-campaign": "광고 캠페인", "email-ops": "메일 · 문자 보내기", "lead-intelligence": "고객 찾기",
    "browser-qa": "배포 화면 점검", "systematic-debugging": "오류 원인 찾기", "brainy-slack": "업무 대화 연결", "app-check": "앱 검증", "app-new": "새 앱 만들기", superpowers: "개발 순서", "health-log": "운동 · 건강 기록", "budget-update": "예산 정리", "decision-meeting": "갈림길 회의", "work-log": "작업 기록",
    "content-team": "팀 전체 흐름", script: "대본", "script-review": "대본 검수" };   /* 뒤 셋 — 조직도 설정의 팀 skills 로 오는 팀 절차(talk-open.js) */
  function nfc(s) { return String(s == null ? "" : s).normalize("NFC"); }
  function title(s) { return nfc(s).replace(/^\s*T-/, "").replace(/\s+/g, " ").trim(); }
  /* 끝난 일 열쇠 — 이름 + 끝난 날(같은 이름을 다시 해서 또 끝내면 새로 묻는다) */
  function id(x) { var h = 2166136261, s = title(x.title) + "\u0001" + (x.done || ""); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return "k" + h.toString(36); }
  function valid(org) { return !!(org && Array.isArray(org.depts) && org.depts.length && org.depts.every(function (d) { return d && d.id && Array.isArray(d.units); }) && Array.isArray(org.rules)); }
  function ruleOf(org, x) {
    var h = nfc(x.proj).trim(), t = title(x.title), first = null;
    for (var i = 0; i < org.rules.length; i++) {
      var r = org.rules[i], hubs = r.hubs, any = r.any;
      if (hubs && hubs.length && !hubs.some(function (k) { return nfc(k) === h; })) continue;
      if (any && any.length && !any.some(function (w) { return t.indexOf(nfc(w)) >= 0; })) continue;
      // 같은 묶음의 두 팀이 함께 나오면 공통 담당으로 보낸다. 다른 묶음은 기존 우선순위를 지킨다.
      if (!first) {
        if (!r.multiTo) return r.to;
        first = r;
      } else if (first.multiTo === r.multiTo && first.to !== r.to) return first.multiTo;
    }
    return first ? first.to : "";
  }
  /* rows → { depts: [{ d, units: [{ u, open, hold }], open, mine, hold }], none: 부서 미정(열린 일), noneHold }. 끝난 줄은 뺀다(끝난 일 칸이 따로 묻는다) */
  function place(rows, org) {
    var by = Object.create(null), out = { depts: [], none: [], noneHold: 0 };
    org.depts.forEach(function (d) {
      var D = { d: d, units: [], open: [], mine: 0, hold: 0 };
      by[d.id] = { D: D, U: null };
      d.units.forEach(function (u) { var U = { u: u, open: 0, hold: 0 }; D.units.push(U); by[d.id + "/" + u.id] = { D: D, U: U }; });
      out.depts.push(D);
    });
    (rows || []).forEach(function (r) {
      var st = r.state && r.state.main; if (st === "done") return;
      var b = by[ruleOf(org, r)], hold = !(st in RANK);
      if (!b) { if (hold) out.noneHold++; else out.none.push({ r: r, u: null }); return; }
      if (hold) { b.D.hold++; if (b.U) b.U.hold++; return; }
      if (b.U) b.U.open++;
      b.D.open.push({ r: r, u: b.U && b.U.u }); if (st === "mine" || st === "direct") b.D.mine++;
    });
    var sort = function (L) { L.forEach(function (x, i) { x.i = i; }); L.sort(function (a, b) { return RANK[a.r.state.main] - RANK[b.r.state.main] || a.i - b.i; }); };
    out.depts.forEach(function (D) { sort(D.open); }); sort(out.none);
    return out;
  }
  /* 끝난 일 → 최적화 후보 스킬(최대 3). 전문방 표(work-kinds.json)에서만 — 없으면 빈 목록(맥이 찾는다) */
  function skills(x, HUB) {
    var k = HUB.kindOf({ title: title(x.title), proj: x.project || "" }), out = [];
    [k.id].concat(k.also || []).forEach(function (i) { (HUB.kindInfo(i).skills || []).forEach(function (s) { if (out.indexOf(s) < 0) out.push(s); }); });
    return out.slice(0, 3);
  }
  /* 맥이 태스크 노트를 읽고 만든 추천 — 꼴이 맞을 때만 */
  function rec(x) { var r = x && x.rec; return r && (r.v === "none" || ((r.v === "task" || (r.v === "skill" && r.sk)) && r.add)) ? r : null; }
  function quote(s) { return nfc(s).replace(/[«»]/g, "").replace(/\s*[\r\n]+\s*/g, " / ").replace(/\s+/g, " ").trim().slice(0, 500); }
  function line(s) { return quote(s); }
  /* 맥에 갈 글 — 규칙은 맥 .claude/routines/cmd.md 「🗂 마무리된 일 남기기」 한 곳. 여기는 대상 · 고른 것 · 인용만 */
  function compose(x, v, sk, note, add, team) {   /* add — 태스크 맥락에서 만든 추천(맥 org_rec.py)을 그대로 누른 것 · team — 업무 중 고른 부서 · 팀 이름(talk-open.js) */
    return ["🗂 마무리된 일 남기기 — " + (v === "skill" ? "전체 스킬로" : "이 태스크에만"), "태스크: T-" + line(title(x.title)), "프로젝트: " + (line(x.project) || "없음"), "끝난 날: " + line(x.done)]
      .concat(v === "skill" ? ["고른 스킬: " + (line(sk) || "정하지 않음 — 맞는 기존 스킬을 찾아서"), "스킬 원본: 그 부서 · 팀 프로젝트의 .claude/skills 부터 대조 — 없을 때만 계정 공통 스킬"] : [], quote(add) ? ["추천 내용: «" + quote(add) + "»"] : [], quote(note) ? ["꼭 남길 말: «" + quote(note) + "»"] : [], quote(team) ? ["업무 중 고른 부서 · 팀: «" + quote(team) + "»"] : [], ["열쇠: org-keep|" + id(x)]).join("\n");
  }
  /* 이 일로 보낸 명령 — 표시를 못 남겼어도(저장 실패 · 다른 기기) 명령에서 찾는다. 못 보낸 것은 안 보낸 것으로 */
  function cmdOf(x, mark, cmds) {
    var k = "열쇠: org-keep|" + id(x), L = cmds || [];
    if (mark && mark.cmd) return L.filter(function (c) { return c.id === mark.cmd; })[0] || { id: mark.cmd, status: "", missing: true };
    return L.filter(function (c) { return String(c.text || "").split("\n").indexOf(k) >= 0 && c.status !== "못 보냄"; })[0] || null;
  }
  /* 업무파악은 업무 줄과 결재 카드를 따로 센다. 진행 중인 한 업무에 결재 여러 건이 걸릴 수 있다.
     분류와 보류·완료 제외는 조직도와 같고, 직접 할 일과 일반 질문은 결재로 세지 않는다. */
  function overview(rows, org, approvals) {
    var groups = place(rows.filter(function (r) { return !r.arch; }), org);
    var seen = new Set(), total = { open: 0, doing: 0, ask: 0 };
    function group(d, list) {
      var g = { dept: d, items: [], doing: 0, ask: 0 };
      list.forEach(function (x) {
        var r = x.r, ops = r.ops || [], doing = r.state.base === "doing" || ops.some(function (o) { return o.state === "running"; });
        var cards = [];
        ops.forEach(function (o) {
          if (!approvals.has(o.id) || seen.has(o.id)) return;
          seen.add(o.id); cards.push(approvals.get(o.id));
        });
        if (doing) g.doing++;
        g.ask += cards.length;
        g.items.push({ row: r, unit: x.u, doing: doing, cards: cards });
      });
      g.items.sort(function (a, b) { return Number(!!b.cards.length) - Number(!!a.cards.length) || Number(b.doing) - Number(a.doing); });
      total.open += g.items.length; total.doing += g.doing; total.ask += g.ask;
      return g;
    }
    var list = groups.depts.map(function (g) { return group(g.d, g.open); });
    if (groups.none.length) list.push(group({ id: "", name: "부서 미정" }, groups.none));
    return { groups: list, total: total };
  }
  var api = { overview: overview, place: place, ruleOf: ruleOf, valid: valid, id: id, title: title, skills: skills, SKN: SKN, compose: compose, rec: rec, cmdOf: cmdOf, quote: quote };
  if (typeof module === "object" && module.exports) module.exports = api; else root.ORGDEPT = api;
})(typeof window !== "undefined" ? window : globalThis);
