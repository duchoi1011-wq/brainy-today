/* 🗂 조직도 — 채널 · 사업별 소속과 검수 흐름 계산 (2026-12-29 동욱 「왜 조직도에 하부 내 채널별들로 태스크들이 없는거야? 내 워크플로우 검수단계에 절차대로 되는 느낌으로 조직을 다시짜」)
   화면은 home-org.js. 여기는 계산만 — 브라우저 없이 node 로도 돈다(tests/home/orgflow.cjs). 쓰기 · 보내기 · 상태 바꾸기 없음.
   · 소속 방(채널 · 사업)은 Slack 설정(marks/talkSlack)의 projects[이름].spaces 를 그대로 쓴다. 키가 같아도 프로젝트가 다르면 다른 방(같은 이름 브랜드를 섞지 않음).
   · 한 일의 주 소속은 하나 — 근거 순서: ① Slack routes(번호 · 프로젝트 · 제목이 맞을 때 — 부르는 쪽이 확인) ② 같은 프로젝트 허브의 「채널 점검표」 · 「태스크」 채널 줄에
     이 일 링크가 한 채널에만 있을 때 ③ (콘텐츠 프로젝트만) 그 채널 관제 편과 태스크 노트 · 제목이 정확히 이어질 때. 아니면 공통(기본방 지정) 또는 미분류.
     다른 방은 ↗ 관련 바로가기로만 — 셈에 넣지 않는다(합계 = 프로젝트 일 수).
   · 콘텐츠 프로젝트(허브에 「## 채널 점검표」가 있는 프로젝트)는 마케팅팀 관문 네 단계(① 조회 · ② 촬영 전 · ③ 완성 · ④ 발행 직전 — 매 단계 에이전트 검수 → 동욱 확인,
     고칠 곳이면 수정 → 재검수)로 줄을 세운다. 단계는 관제 편의 관문 상태(cw.data/main works[].gates)에서만 — 이어진 편이 없거나 옛 틀 편이면 「단계 미확인」. 짐작하지 않는다.
     일반 · 광고 프로젝트는 기존 상태(내 확인 › 직접 › 진행 › 다음)와 검수처 그대로. 보류 · 끝은 지우지 않고 접어서 둔다.
   · (같은 날 더함) 허브 채널 기록(맥 snapshot l3.hubs[허브].orgChannels = [{ label, tasks: [{ title, status, archived }] }])도 소속 근거 — 점검표와 같은 자리.
     Slack 방에 없는 채널은 칸을 더한다(관제 채널 이름 · 별칭과 맞으면 그 채널 열쇠). 허브 일이 이 프로젝트 줄에 없으면
     다른 프로젝트에 같은 제목 일이 딱 하나일 때만 그 대화로(예전 프로젝트), 아니면 「보관 기록」(제목 · 상태만 — 대화를 지어내지 않음).
   · 확인 수는 관제의 실제 상태만: 멈춘 편 · 끝난 편 · 보류 · 끝 일 · 비활성 채널은 「확인 대기」에서 뺀다. 게시 남음 · 게시 막힘은 「게시 차례」로 따로.
     대본 확인 대기(기획 앱 컨펌 대기 대본 — 셈은 home-first.js HFIRST.scripts)는 편 · 관문 수와 따로 ② 촬영 전 앞에 붙인다. */
(function (root) {
  var GATES = [
    { n: 1, name: "① 조회", what: "기획 앱에서 이번 편 고르기" },
    { n: 2, name: "② 촬영 전", what: "대본 · 스토리보드 · 촬영 준비" },
    { n: 3, name: "③ 완성", what: "완성물 · 자막 · 올릴 채널" },
    { n: 4, name: "④ 발행 직전", what: "게시 버튼 직전까지" }
  ];
  var POST = { n: 5, name: "게시 · 끝", what: "네 관문 확인 뒤 게시" };
  /* 관문 안 상태 — 관제(cw.html cells)와 같은 낱말. 없는 값은 모름 */
  var SUB = { making: "🤖 만드는 중", review: "🔍 에이전트 검수 중", fix: "🛠 고칠 곳 · 수정 뒤 재검수", me: "✋ 내 확인 대기", todo: "다음 차례", done: "✓ 통과" };
  var OPEN = { mine: 1, direct: 1, doing: 1, todo: 1 };
  var STATE_LANES = [{ id: "mine", name: "✋ 내 확인" }, { id: "direct", name: "🙋 직접 할 일" }, { id: "doing", name: "▶ 진행" }, { id: "todo", name: "다음" }];

  function nfc(s) { return String(s == null ? "" : s).normalize("NFC"); }
  function tkey(s) { return nfc(s).replace(/^\s*T-/, "").replace(/\s+/g, " ").trim(); }
  /* 채널 이름 비교용 — 괄호 속 별칭 · 빈칸 · 문장부호를 뺀다 */
  function lkey(s) { return nfc(s).replace(/\([^)]*\)/g, "").replace(/[\s·,.!?「」"'…—\-]+/g, "").toLowerCase(); }
  function alt(s) { var m = /\(([^)]+)\)/.exec(nfc(s)); return m ? lkey(m[1]) : ""; }
  function own(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }

  /* 허브 본문 → { content, rows: [{ label, titles }] } — 「## 채널 점검표」 표의 이어진 태스크 칸 + 「## 태스크」 안 「- <채널> — [[T-…]]」 줄.
     위키 링크 안의 | 는 칸 나눔이 아니다. 링크 제목에서 T- 를 뗀다 */
  function checklist(body) {
    var L = nfc(body).split(/\r?\n/), out = { content: false, rows: [] }, sec = "", head = null;
    var links = function (s) { var r = [], re = /\[\[T-([^\]|#]+)/g, m; while ((m = re.exec(s))) r.push(tkey(m[1])); return r; };
    L.forEach(function (ln) {
      var h = /^##\s+(.+?)\s*$/.exec(ln);
      if (h) { sec = /채널 점검표/.test(h[1]) ? "check" : /^태스크/.test(h[1]) ? "task" : ""; if (sec === "check") out.content = true; head = null; return; }
      if (sec === "check" && /^\s*\|/.test(ln)) {
        var safe = ln.replace(/\[\[[^\]]*\]\]/g, function (x) { return x.replace(/\|/g, "\u0001"); });
        var cells = safe.split("|").slice(1, -1).map(function (c) { return c.replace(/\u0001/g, "|").trim(); });
        if (cells.every(function (c) { return /^:?-{2,}:?$/.test(c) || !c; })) return;
        if (!head) { head = cells; return; }
        var ti = head.findIndex(function (c) { return /태스크/.test(c); });
        if (cells[0] && ti > 0) out.rows.push({ label: cells[0], titles: links(cells[ti] || "") });
        return;
      }
      if (sec === "task") {
        var m = /^\s*[-*]\s+([^\[\]—]+?)\s+—\s+(.*\[\[T-.*)$/.exec(ln);
        if (m && !/^\s*$/.test(m[1]) && !/끝난 것|보류/.test(m[1])) out.rows.push({ label: m[1].trim(), titles: links(m[2]) });
      }
    });
    return out;
  }
  /* 채널 이름 → 이 프로젝트의 소속 방 키 하나. 방 이름 · (콘텐츠면) 같은 키 관제 채널의 이름 · 별칭과 맞을 때. 둘 이상 맞으면 고르지 않는다 */
  function spaceOfLabel(label, spaces, brands) {
    var a = lkey(label), b = alt(label); if (!a) return "";
    var hit = (spaces || []).filter(function (s) {
      var names = [s.label];
      (brands || []).forEach(function (x) { if (x.id === s.key) names.push(x.name, x.alias); });
      return names.some(function (n) { var k = lkey(n); return k && (k === a || (b && k === b)); });
    });
    return hit.length === 1 ? hit[0].key : "";
  }
  /* 허브 채널 이름 → 관제 채널 하나 — 이름 · 별칭 · 열쇠가 같거나, 짧은 이름이 한 채널 이름 안에만 있을 때(「가나」 → 「가나다 채널」) */
  function brandOfLabel(label, brands) {
    var a = lkey(label), b = alt(label); if (!a) return null;
    var names = function (x) { return [x.name, x.alias, x.id].map(lkey).filter(Boolean); };
    var eq = (brands || []).filter(function (x) { return names(x).some(function (k) { return k === a || (b && k === b); }); });
    if (eq.length) return eq.length === 1 ? eq[0] : null;
    var part = (brands || []).filter(function (x) { return names(x).some(function (k) { return a.length >= 2 && k.length >= 2 && (k.indexOf(a) >= 0 || a.indexOf(k) >= 0 || (b && (k.indexOf(b) >= 0 || b.indexOf(k) >= 0))); }); });
    return part.length === 1 ? part[0] : null;
  }
  var DONE_RE = /완료|끝|done/i, HOLD_RE = /보류|멈춤/;
  /* 관제 편의 지금 관문 — { n, s, name, sub, paused } · 옛 틀 편 = { legacy: true } · 네 관문 다 통과 = 게시 · 끝 */
  function gateNow(w) {
    if (!w) return null;
    var G = (w.gates || []).filter(function (g) { return g && g.n >= 1 && g.n <= 4; }).sort(function (a, b) { return a.n - b.n; });
    var bl = w.paused ? 0 : Math.max(0, +w.blocked || 0);   /* 게시가 막힌 곳 — 끝난 편이어도 내 차례(관제 turns 와 같게) */
    if (!w.new || !G.length || G.some(function (g) { return g.s === "legacy"; })) return { legacy: true, finished: !!w.finished, paused: !!w.paused, blocked: bl };
    var g = G.filter(function (x) { return x.s !== "done"; })[0];
    if (!g) return { n: POST.n, s: w.finished ? "done" : "me", name: POST.name, sub: w.finished ? "✓ 게시 · 끝" : "게시 남음", paused: !!w.paused, finished: !!w.finished, blocked: bl };
    var meta = GATES[g.n - 1];
    return { n: g.n, s: g.s, name: meta.name, sub: SUB[g.s] || "상태 미확인", paused: !!w.paused, finished: !!w.finished, blocked: bl };
  }
  /* 태스크 노트 본문 안 링크에 관제 편 열쇠가 그대로 있으면 그 편 — 한 편으로 정해질 때만 */
  function workOfBody(body, brands) {
    var s = nfc(body); if (!s) return null;
    try { s = s.replace(/%[0-9A-Fa-f]{2}(?:%[0-9A-Fa-f]{2})*/g, function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } }); } catch (e) {}
    s = nfc(s);
    var hits = [];
    (brands || []).forEach(function (b) { (b.works || []).forEach(function (w) { var k = nfc(w.key); if (k.length >= 12 && s.indexOf(k) >= 0) hits.push({ b: b, w: w }); }); });
    return hits.length === 1 ? hits[0] : null;
  }

  /* 한 프로젝트를 소속 방별로 — o = {
       project, spaces: [{ key, label, href }], content: bool, rows: [이 프로젝트 줄 { wk, title, key, state:{main}, src }],
       others: [다른 프로젝트 줄(점검표가 가리키는 관련 일 찾기용)], route(r) → { space, related: [{ project, space }] } | null(맞는 지정 없음),
       relIn: [{ r, from, spaces: [키] }](다른 프로젝트 일이 여기 방을 관련으로 지정), check: checklist(), brands: 관제 채널, cwOf(r) → { b, w, why } | null,
       hub: 허브 채널 기록 [{ label, tasks: [{ title, status, archived }] }], off(키) → 비활성 채널인가, scripts: { 채널 열쇠: [대본 확인 대기] }, scrState(키) → ok | load | err }
     → { spaces: [{ key, label, href, rows, open, closed, rel, works, lanes, wait, hub, arch, scripts, scrSt, off }], common: { set: [], none: [] }, n, sum } */
  function place(o) {
    o = o || {};
    var SP = (o.spaces || []).map(function (s) { return { key: s.key, label: s.label, href: s.href || "", rows: [], rel: [], works: [], why: {}, hub: null, arch: [], old: {} }; });
    var by = {}; SP.forEach(function (s) { by[s.key] = s; });
    var common = { set: [], none: [] }, brands = o.content ? (o.brands || []) : [];
    /* 허브 채널 기록 — 채널 칸 찾기(없으면 더함) · 허브 일 제목 → 그 칸 */
    var HC = [], hk = {};
    (Array.isArray(o.hub) ? o.hub : []).forEach(function (c) {
      if (!c || !nfc(c.label).trim()) return;
      var k = spaceOfLabel(c.label, SP, brands), bd = !k ? brandOfLabel(c.label, brands) : null;
      if (!k && bd) k = bd.id;
      var T = (Array.isArray(c.tasks) ? c.tasks : []).filter(function (t) { return t && tkey(t.title); });
      /* 관제를 읽기 전에도 허브 별칭과 해당 태스크의 실제 소속 지정이 같은 방 하나를 가리키면 그 칸을 유지한다. */
      if (!k && o.content && !brands.length && o.route && alt(c.label)) {
        var alias = alt(c.label), rooms = (o.spaces || []).filter(function (s) { return lkey(s.label).indexOf(alias) >= 0; });
        if (rooms.length === 1) {
          var routed = (o.rows || []).filter(function (r) {
            return r && r.src === "task" && T.some(function (t) { return tkey(t.title) === tkey(r.title); });
          }).map(o.route).filter(function (rt) { return rt && rt.space; });
          if (routed.length && routed.every(function (rt) { return rt.space === rooms[0].key; })) k = rooms[0].key;
        }
      }
      if (!k) k = "hub:" + lkey(c.label);
      if (!by[k]) { var ns = { key: k, label: bd ? bd.name : nfc(c.label).trim(), href: "", rows: [], rel: [], works: [], why: {}, hub: null, arch: [], old: {} }; SP.push(ns); by[k] = ns; }
      var H = by[k].hub = by[k].hub || { n: 0, done: 0, hold: 0, label: c.label };
      T.forEach(function (t) { H.n++; if (DONE_RE.test(nfc(t.status))) H.done++; else if (HOLD_RE.test(nfc(t.status))) H.hold++; });
      HC.push({ key: k, tasks: T });
    });
    /* 같은 허브 안 「이름 (별칭)」 줄이 정한 별칭 → 그 방(다른 줄의 「별칭 —」에 쓰임). 두 방을 가리키면 버림 */
    var CR = (o.check && o.check.rows) || [], ali = {}, ck = {};
    CR.forEach(function (row) { var k = spaceOfLabel(row.label, SP, brands), a = alt(row.label); if (k && a) ali[a] = ali[a] && ali[a] !== k ? "\u0000" : k; });
    CR.forEach(function (row) {
      var k = spaceOfLabel(row.label, SP, brands) || (ali[lkey(row.label)] !== "\u0000" && ali[lkey(row.label)]) || ""; if (!k) return;
      row.titles.forEach(function (t) { (ck[t] = ck[t] || {})[k] = 1; });
    });
    var mine = {}; (o.rows || []).forEach(function (r) { if (r) mine[tkey(r.title)] = 1; });
    var oldWk = {}, extra = 0;
    HC.forEach(function (c) {
      c.tasks.forEach(function (t) {
        var k = tkey(t.title), st = nfc(t.status).trim();
        if (mine[k]) { (ck[k] = ck[k] || {})[c.key] = 1; return; }
        /* 이 프로젝트에 없는 허브 일 — 다른 프로젝트에 같은 일이 딱 하나면 그 대화(예전 프로젝트), 아니면 보관 기록(제목 · 상태만) */
        var hit = (o.others || []).filter(function (r) { return r && r.src === "task" && tkey(r.title) === k; });
        if (hit.length === 1) { if (!by[c.key].old[hit[0].wk]) { by[c.key].old[hit[0].wk] = { r: hit[0], from: hit[0].group || hit[0].proj || "", status: st }; oldWk[hit[0].wk] = 1; extra++; } return; }
        by[c.key].arch.push({ kind: "arch", title: k, status: st, archived: !!t.archived, many: hit.length }); extra++;
      });
    });
    var ckOne = function (title) { var m = ck[tkey(title)], ks = m ? Object.keys(m) : []; return ks.length === 1 ? ks[0] : ""; };
    var seen = {}, rels = {};
    var addRel = function (key, r, from, why) { var s = by[key]; if (!s) return; var id = key + "\u0001" + r.wk; if (rels[id]) return; rels[id] = 1; s.rel.push({ r: r, from: from, why: why }); };
    (o.rows || []).forEach(function (r) {
      if (!r || seen[r.wk]) return; seen[r.wk] = 1;
      var rt = o.route ? o.route(r) : null, key = "", why = "";
      if (rt) {
        if (rt.space && by[rt.space]) { key = rt.space; why = "slack"; }
        (rt.related || []).forEach(function (x) { if (x.project === o.project && x.space && x.space !== key) addRel(x.space, r, "", "slack"); });
        if (!key) { common.set.push(r); return; }
      } else {
        key = ckOne(r.title); if (key) why = "check";
        if (!key && o.content && o.cwOf) { var m = o.cwOf(r); if (m && by[m.b.id]) { key = m.b.id; why = "cw"; } }
        if (!key) { common.none.push(r); return; }
      }
      by[key].rows.push(r); by[key].why[r.wk] = why;
    });
    (o.relIn || []).forEach(function (x) { (x.spaces || []).forEach(function (k) { addRel(k, x.r, x.from, "slack"); }); });
    (o.others || []).forEach(function (r) { var k = ckOne(r.title); if (k && !seen[r.wk] && !oldWk[r.wk]) addRel(k, r, r.proj || r.group || "", "check"); });
    /* 콘텐츠 — 줄마다 관제 편 · 관문, 그 채널의 남은 편(일과 안 이어진 것)도 같은 단계 줄에 */
    SP.forEach(function (s) {
      var linked = {}, items = [];
      var task = function (r, why, old) {
        var m = o.content && o.cwOf ? o.cwOf(r) : null; if (m && m.b.id !== s.key) m = null;   /* 다른 채널 편이면 잇지 않는다 */
        if (m) linked[m.w.key] = 1;
        items.push({ kind: "task", r: r, b: m ? m.b : null, w: m ? m.w : null, gate: m ? gateNow(m.w) : null, cwWhy: m ? m.why || "" : "", why: why, old: old || null });
      };
      s.rows.forEach(function (r) { task(r, s.why[r.wk]); });
      Object.keys(s.old).forEach(function (wk) { var x = s.old[wk]; task(x.r, "hub", { from: x.from, status: x.status }); });
      if (o.content) brands.filter(function (b) { return b.id === s.key; }).forEach(function (b) {
        (b.works || []).forEach(function (w) { if (!linked[w.key] && (!w.finished || (!w.paused && w.blocked))) s.works.push({ kind: "work", b: b, w: w, gate: gateNow(w) }); });
      });
      var isOpen = function (x) { return x.kind === "work" || !!OPEN[x.r.state && x.r.state.main]; };
      s.open = items.filter(isOpen); s.closed = items.filter(function (x) { return !isOpen(x); });
      var all = s.open.concat(s.works), wk = {};
      s.off = !!(o.content && o.off && o.off(s.key));   /* 비활성은 기획 앱 채널 설정 — 콘텐츠 채널에만 */
      /* 확인 대기 — 관제의 실제 관문 상태 · 열린 일과 안 이어진 편만(한 편은 한 번). 멈춘 편 · 끝난 편 · 보류 · 끝 일 · 비활성 채널은 뺀다 */
      s.wait = { me: 0, fix: 0, review: 0, turn: 0 };
      if (!s.off) all.forEach(function (x) { var g = x.gate; if (!g || g.legacy || g.paused || g.finished || (x.w && wk[x.w.key])) return; if (x.w) wk[x.w.key] = 1; if (own(s.wait, g.s) && g.n <= 4) s.wait[g.s]++; });
      /* 게시 차례 — 네 관문 다 통과하고 게시 남음 · 게시 막힘(끝난 편도). 확인 대기와 따로 센다 */
      if (!s.off && o.content) brands.filter(function (b) { return b.id === s.key; }).forEach(function (b) {
        (b.works || []).forEach(function (w) { var g = gateNow(w); if (!g || g.paused) return; if (g.blocked || (g.n === POST.n && !g.finished)) s.wait.turn++; });
      });
      s.scripts = o.content && !s.off && o.scripts ? (o.scripts[s.key] || []) : [];
      s.scrSt = o.content && o.scrState ? o.scrState(s.key) : "ok";
      s.lanes = o.content ? lanesContent(all) : lanesState(s.open);
      s.n = s.rows.length + Object.keys(s.old).length + s.arch.length;
    });
    var sum = SP.reduce(function (a, s) { return a + s.n; }, 0) + common.set.length + common.none.length;
    return { project: o.project, content: !!o.content, spaces: SP, common: common, sum: sum, n: (o.rows || []).length + extra };
  }
  function lanesContent(all) {
    var L = GATES.concat([POST]).map(function (g) { return { id: "g" + g.n, n: g.n, name: g.name, what: g.what, items: [] }; });
    var unk = { id: "unknown", n: 0, name: "단계 미확인", what: "이어진 관제 편이 없거나 옛 틀 편이라 단계를 정하지 않았어요", items: [] };
    all.forEach(function (x) { var g = x.gate; if (g && g.blocked) L[POST.n - 1].items.push(x); else if (!g || g.legacy) unk.items.push(x); else L[g.n - 1].items.push(x); });
    return L.concat([unk]);
  }
  function lanesState(open) {
    return STATE_LANES.map(function (l) { return { id: l.id, name: l.name, items: open.filter(function (x) { return x.r.state.main === l.id; }) }; });
  }

  /* 콘텐츠 흐름(관문 네 단계)을 쓰는 프로젝트인가 — 허브에 「## 채널 점검표」가 있거나, Slack 에 둔 전문방이 모두 콘텐츠 제작 방(분류표 id)일 때.
     광고 · 실습 방이 하나라도 있으면 아님(같은 이름 브랜드 칸이 있어도 관제 편 · 단계를 붙이지 않는다).
     shortcut: 제작 방 id 를 여기 적음 — 분류표(work-kinds.json)에 흐름 칸이 생기면 그리로 옮긴다 */
  var CONTENT_KINDS = { script: 1, shoot: 1, shorts: 1, subtitle: 1, voice: 1, publish: 1 };
  function isContent(check, rooms) {
    if (check && check.content) return true;
    rooms = rooms || [];
    return rooms.length > 0 && rooms.every(function (k) { return own(CONTENT_KINDS, k); });
  }

  var api = { GATES: GATES, isContent: isContent, brandOfLabel: brandOfLabel, POST: POST, SUB: SUB, checklist: checklist, spaceOfLabel: spaceOfLabel, gateNow: gateNow, workOfBody: workOfBody, place: place, lkey: lkey, tkey: tkey };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ORGFLOW = api;
})(typeof window !== "undefined" ? window : globalThis);
