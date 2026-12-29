/* 💬 업무 대화 ↔ Slack 잇기 (2026-12-29 — 회의 결론대로 Slack 을 입구로 · 같은 날 정정: 프로젝트가 맨 위)
   회의 결론(2026-12-29): 업무 · 결재 · 등록은 Brainy 한 곳, Slack 은 열기 · 알림 쪽만. 그래서 여기는 「열기 주소」와 「붙일 글」만 만든다 —
   Slack 에 글을 보내거나 · 채널을 만들거나 · 스레드를 고치지 않는다. 사람이 직접 복사해 붙인다. 연결 검증과 설정 쓰기는 맥/부모 몫.
   · 설정은 비공개 문서 하나 marks/talkSlack =
       { team: "T…", channel: "C…"(기본 = 업무 입구), domain?: "<회사>.slack.com",
         rooms: { <전문방 id>: "C…" }(공통 스킬방), threads: { "wk-xxxxxxxx": "1234567890.123456" }(옛 꼴 — 프로젝트를 정하지 않은 일만),
         projects: { <프로젝트 이름(NFC)>: { channel: "C…"(프로젝트 기본방), rooms: { <전문방 id>: "C…" }(프로젝트 안 전문방) } },
         bindings: { "wk-xxxxxxxx": { channel: "C…", ts: "1234567890.123456", project: "<프로젝트 이름>", title: "<태스크 제목>" } }(이 일의 원글),
         (같은 날 확정) projects[이름].spaces = { <영문 소문자 키>: { label: "<보이는 이름>", channel: "C…" } }(콘텐츠 채널별 · 사업 · 브랜드별 소속 방),
         routes: { "wk-xxxxxxxx": { project, title, space: "<키>" | ""(기본방), related: [{ project, space }] } }(이 일의 소속 방 · 함께 보는 방) }
     한 일은 늘 한 건 · 원글 하나 — 관련 방은 바로가기만(원글 · 대화를 그쪽에 만들거나 잇지 않음).
     홈은 로그인된 뒤 BRAINY.fetch 로 한 번만 읽는다(home-talkhub.js). 없거나 꼴이 틀리면 Slack 없이 그대로(오류 아님).
   · 값은 하나하나 엄격히 본다 — 틀린 줄은 그 줄만 버리고(drop 수), 팀 · 기본 채널이 틀리면 Slack 을 통째로 끈다.
     헷갈리는 것은 고르지 않는다: NFC 로 같은 프로젝트 이름이 둘 · 한 채널이 두 프로젝트에 · 한 원글(채널+번호)이 두 일에 · 옛 threads 와 bindings 가 다르면 둘 다 버린다.
     틀린 프로젝트 설정은 「막힌 프로젝트」로 남겨 공통 스킬방으로 새지 않고 업무 입구로만 연다.
   · 열 곳 우선순위(resolve) — ⓪ 검증된 원글이 늘 먼저 · 그다음 routes 의 소속 방(프로젝트 · 제목이 그대로 맞을 때만) · 그다음 아래 ②~⑤. ① 원글: bindings[일 번호]의 프로젝트 · 제목이 그 일과 그대로 같고(NFC · 빈칸 · 머리 「T-」만 맞춤) 채널이 그 프로젝트(정하지 않은 프로젝트면 공통 방 · 업무 입구) 채널일 때만
       ② 프로젝트 안 전문방 ③ 프로젝트 기본방 ④ 공통 스킬방(프로젝트 Slack 을 정하지 않은 일만 — 정한 프로젝트에선 앞서지 않음) ⑤ 업무 입구.
     원글은 회사 주소(domain)가 맞을 때만 스레드로, 아니면 그 채널로(「원글은 채널에서」).
   · 붙일 글: 「wk-xxxxxxxx <홈 주소>#work/talk/id/wk-xxxxxxxx」 — 일 제목 · 프로젝트 · 대화 · 볼트 경로는 싣지 않는다(밖으로 나가는 주소).
   · 실제 팀 · 채널 · 스레드 번호 · 프로젝트 이름은 코드 · 화면 꾸밈 · 시험에 적지 않는다(시험은 꾸민 값만).
   순수 계산 — 브라우저(window.TSLACK)와 node 시험(require) 둘 다. */
(function (root) {
  "use strict";
  var TEAM = /^T[A-Z0-9]{8,12}$/, CHAN = /^[CG][A-Z0-9]{8,12}$/, TS = /^\d{10}\.\d{6}$/, WK = /^wk-[0-9a-f]{8}$/;
  /* 회사 주소 — 소문자 · 숫자 · 하이픈 한 단계 + .slack.com. Slack 자기 주소(app · api · www …)는 회사 주소가 아니다 */
  var DOMAIN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.slack\.com$/, RESERVED = /^(app|api|www|status|slack|files|hooks|edgeapi|wss-primary|a|ca|join)\./;
  var MAX_THREADS = 5000;
  function str(v) { return typeof v === "string" ? v : ""; }
  function plain(o) { return !!o && typeof o === "object" && !Array.isArray(o); }
  var ROOM_ID = /^[a-z]{2,16}$/;
  var MAX_PROJECTS = 500, MAX_BINDINGS = 5000, SPACE_ID = /^[a-z][a-z0-9-]{0,31}$/;
  /* 이름 · 제목 맞대기 — NFC · 앞뒤 빈칸 · 겹친 빈칸만 정리(그 밖은 글자 그대로) */
  function norm(v) { var x = typeof v === "string" ? v : ""; try { x = x.normalize("NFC"); } catch (e) {} return x.replace(/\s+/g, " ").trim(); }
  /* 제목 맞대기 — 볼트 태스크 노트 이름 머리 「T-」는 있든 없든 같은 제목(양쪽 똑같이 뗌). 그 밖은 norm 그대로 */
  function normTitle(v) { return norm(v).replace(/^T-\s*/, ""); }
  function own(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  /* 문서 → 쓸 설정 | null. 틀린 것은 버린 수(drop)를 같이 돌려준다. kinds: 있는 전문방 id 목록(주면 그 밖의 방 이름은 버림) */
  function parse(doc, kinds) {
    if (!plain(doc)) return null;
    var team = str(doc.team), channel = str(doc.channel);
    if (!TEAM.test(team) || !CHAN.test(channel)) return null;
    var dom = str(doc.domain).trim(), domain = DOMAIN.test(dom) && !RESERVED.test(dom) ? dom : "";
    var drop = 0, n = 0;
    var roomsOf = function (o, bad) {
      var out = {};
      if (plain(o)) Object.keys(o).forEach(function (k) {
        var v = o[k];
        if (!ROOM_ID.test(k) || (kinds && kinds.indexOf(k) < 0) || typeof v !== "string" || !CHAN.test(v)) { drop++; if (bad) bad.x = 1; return; }
        out[k] = v;
      });
      else if (o != null) { drop++; if (bad) bad.x = 1; }
      return out;
    };
    var rooms = roomsOf(doc.rooms);
    /* 프로젝트 — 이름은 NFC 로 맞춘다. 같은 이름이 둘이면 둘 다 막힘. 틀린 채널 · 방이 하나라도 있으면 그 프로젝트는 막힘(공통 방으로 새지 않게) */
    var projects = {}, blocked = {}, seen = {}, pn = 0;
    if (plain(doc.projects)) Object.keys(doc.projects).forEach(function (raw) {
      var name = norm(raw), v = doc.projects[raw], bad = { x: 0 };
      if (!name || name.length > 120 || pn >= MAX_PROJECTS) { if (name) blocked[name] = 1; drop++; return; }
      pn++;
      if (seen[name]) { drop++; blocked[name] = 1; delete projects[name]; return; }
      seen[name] = 1;
      if (!plain(v) || !CHAN.test(str(v.channel))) { drop++; blocked[name] = 1; return; }
      var R = roomsOf(v.rooms, bad);
      if (bad.x) { blocked[name] = 1; return; }
      /* 소속 방(spaces) — 키는 영문 소문자 · 이름 · 채널이 맞는 것만(틀린 칸은 그 칸만 버림 → 그 칸을 가리키는 routes 도 버려짐) */
      var SP = {};
      if (plain(v.spaces)) Object.keys(v.spaces).forEach(function (k) {
        var x = v.spaces[k], lb = plain(x) ? norm(x.label) : "";
        if (!SPACE_ID.test(k) || !lb || lb.length > 60 || !CHAN.test(str(x && x.channel)) || Object.keys(SP).length >= 50) { drop++; return; }
        SP[k] = { label: lb, channel: x.channel };
      });
      else if (v.spaces != null) drop++;
      projects[name] = { channel: v.channel, rooms: R, spaces: SP };
    });
    else if (doc.projects != null) drop++;
    /* 한 채널이 두 프로젝트에 — 둘 다 막힘(같은 제목 · 다른 프로젝트 섞임 막기) */
    var chOwner = {};
    Object.keys(projects).forEach(function (p) {
      var P = projects[p], chs = [P.channel].concat(Object.keys(P.rooms).map(function (k) { return P.rooms[k]; }), Object.keys(P.spaces).map(function (k) { return P.spaces[k].channel; }));
      chs.forEach(function (ch) { if (ch === channel) blocked[p] = 1; if (chOwner[ch]) { blocked[chOwner[ch]] = 1; blocked[p] = 1; } else chOwner[ch] = p; });
    });
    Object.keys(blocked).forEach(function (p) { if (projects[p]) { delete projects[p]; drop++; } });
    var common = [channel].concat(Object.keys(rooms).map(function (k) { return rooms[k]; }));
    var allowed = function (p, ch) {
      if (blocked[p]) return false;
      var P = projects[p];
      if (P) return ch === P.channel || Object.keys(P.rooms).some(function (k) { return P.rooms[k] === ch; }) || Object.keys(P.spaces).some(function (k) { return P.spaces[k].channel === ch; });
      return common.indexOf(ch) >= 0 && !chOwner[ch];
    };
    /* 원글 — 한 일 번호에 채널 · 번호 · 프로젝트 · 제목 넷이 다 맞아야. 채널+번호가 두 일에 겹치면 둘 다 버림 */
    var bindings = {}, post = {}, bn = 0;
    if (plain(doc.bindings)) Object.keys(doc.bindings).forEach(function (k) {
      var v = doc.bindings[k];
      if (bn >= MAX_BINDINGS || !WK.test(k) || !plain(v) || !CHAN.test(str(v.channel)) || !TS.test(str(v.ts)) || !norm(v.project) || !normTitle(v.title) || !allowed(norm(v.project), v.channel)) { drop++; return; }
      bn++;
      var at = v.channel + "/" + v.ts;
      if (post[at]) { if (bindings[post[at]]) { delete bindings[post[at]]; drop++; } drop++; return; }
      post[at] = k; bindings[k] = { channel: v.channel, ts: v.ts, project: norm(v.project), title: normTitle(v.title) };
    });
    else if (doc.bindings != null) drop++;
    /* 옛 스레드 — 원글과 다르면 둘 다 버림 · 같으면 원글만 */
    var threads = {}, tsUsed = {};
    Object.keys(bindings).forEach(function (k) { tsUsed[bindings[k].ts] = k; });
    if (plain(doc.threads)) Object.keys(doc.threads).forEach(function (k) {
      var v = doc.threads[k];
      if (n >= MAX_THREADS || !WK.test(k) || typeof v !== "string" || !TS.test(v)) { drop++; return; }
      if (own(bindings, k)) { if (bindings[k].ts !== v) { delete bindings[k]; drop += 2; } return; }
      if (tsUsed[v]) { drop++; return; }
      threads[k] = v; n++;
    });
    else if (doc.threads != null) drop++;
    /* 소속 방 지정(routes) — 프로젝트는 정한(막히지 않은) 것 · 칸은 그 프로젝트에 있는 키나 ""(기본방). 원글과 프로젝트 · 제목이 다르면 둘 다 버림(교차 연결 막기).
       관련 방은 다른 칸 · 다른 프로젝트 바로가기만 — 틀린 것 · 주 칸과 같은 것 · 겹친 것은 그 줄만 버림 */
    var routes = {}, rn = 0, hasSp = function (p, k) { return k === "" || own(projects[p].spaces, k); };
    if (plain(doc.routes)) Object.keys(doc.routes).forEach(function (k) {
      var v = doc.routes[k], p = plain(v) ? norm(v.project) : "", t = plain(v) ? normTitle(v.title) : "", sp = plain(v) && v.space != null ? v.space : "";
      if (rn >= MAX_BINDINGS || !WK.test(k) || !p || !t || typeof sp !== "string" || !own(projects, p) || !hasSp(p, sp)) { drop++; return; }
      if (own(bindings, k) && (bindings[k].project !== p || bindings[k].title !== t)) { delete bindings[k]; drop += 2; return; }
      var rel = [], seen2 = {}; seen2[p + "\u0001" + sp] = 1;
      if (Array.isArray(v.related)) v.related.slice(0, 10).forEach(function (x) {
        var rp = plain(x) ? norm(x.project) : "", rs = plain(x) && x.space != null ? x.space : "", kk = rp + "\u0001" + rs;
        if (!rp || typeof rs !== "string" || !own(projects, rp) || !hasSp(rp, rs) || seen2[kk]) { drop++; return; }
        seen2[kk] = 1; rel.push({ project: rp, space: rs });
      });
      else if (v.related != null) drop++;
      rn++; routes[k] = { project: p, title: t, space: sp, related: rel };
    });
    else if (doc.routes != null) drop++;
    /* 원래 프로젝트 기본방·전문방 원글은 유지한다. 사업방 원글은 현재 주 소속과 일치해야 한다. */
    Object.keys(bindings).forEach(function (k) {
      var b = bindings[k], P = projects[b.project], route = routes[k];
      var inSpace = P && Object.keys(P.spaces).some(function (id) { return P.spaces[id].channel === b.channel; });
      if ((doc.routes != null && (!plain(doc.routes) || (own(doc.routes, k) && !route))) ||
          (inSpace && (!route || !route.space || P.spaces[route.space].channel !== b.channel))) {
        delete bindings[k]; drop++;
      }
    });
    return { team: team, channel: channel, domain: domain, threads: threads, rooms: rooms, projects: projects, blocked: blocked, bindings: bindings, routes: routes, drop: drop + (dom && !domain ? 1 : 0) };
  }
  /* 만든 주소를 다시 확인 — https · 정해진 집 · 정해진 길 꼴만 */
  function safe(u, host, pathRe) {
    try {
      var x = new URL(u);
      return x.protocol === "https:" && x.hostname === host && !x.port && !x.username && !x.password && !x.search && !x.hash && pathRe.test(x.pathname) ? x.href : "";
    } catch (e) { return ""; }
  }
  function channelUrl(c, ch) {
    if (!c) return "";
    return safe("https://app.slack.com/client/" + c.team + "/" + (ch || c.channel), "app.slack.com", /^\/client\/T[A-Z0-9]{8,12}\/[CG][A-Z0-9]{8,12}$/);
  }
  /* 전문방의 채널(공통 스킬방) — { href, room(그 방 채널인가 · 아니면 기본 업무 입구), ch } | null */
  function room(c, kind) {
    if (!c) return null;
    var mine = kind && own(c.rooms, kind) ? c.rooms[kind] : "", ch = mine || c.channel, href = channelUrl(c, ch);
    return href ? { href: href, room: !!mine, ch: ch } : null;
  }
  function threadUrl(c, ch, ts) {
    if (!c || !c.domain) return "";
    return safe("https://" + c.domain + "/archives/" + ch + "/p" + ts.replace(".", ""), c.domain, /^\/archives\/[CG][A-Z0-9]{8,12}\/p\d{16}$/);
  }
  /* 프로젝트 설정 상태 — "set"(정함) | "blocked"(틀려서 막힘) | ""(정하지 않음) */
  function projState(c, project) { var p = norm(project); if (!c || !p) return ""; return own(c.blocked, p) ? "blocked" : own(c.projects, p) ? "set" : ""; }
  /* 프로젝트(와 그 안 전문방)의 방 — { href, level: projRoom|proj|room|entry, ch, note } | null. 일(원글) 없이 프로젝트 · 방만 열 때 */
  function place(c, project, kind) {
    if (!c) return null;
    var p = norm(project), st = projState(c, p), P = st === "set" ? c.projects[p] : null, ch = "", level = "", note = "";
    if (P && kind && own(P.rooms, kind)) { ch = P.rooms[kind]; level = "projRoom"; }
    else if (P) { ch = P.channel; level = "proj"; if (kind) note = "프로젝트 안 이 전문방 채널이 없어 프로젝트 기본방으로 열어요"; }
    else if (st === "blocked") { ch = c.channel; level = "entry"; note = "프로젝트 Slack 설정이 헷갈려 업무 입구로만 열어요"; }
    else if (kind && own(c.rooms, kind)) { ch = c.rooms[kind]; level = "room"; }
    else { ch = c.channel; level = "entry"; note = kind ? "전문방 채널이 없어 기본 업무 입구로 열어요" : ""; }
    var href = channelUrl(c, ch);
    return href ? { href: href, level: level, ch: ch, note: note } : null;
  }
  /* 한 프로젝트의 칸 하나(키 "" = 기본방) → { href, level: space|proj, ch, key, label, project } | null */
  function spaceOf(c, project, key) {
    var p = norm(project); if (!c || projState(c, p) !== "set") return null;
    var P = c.projects[p], S = key ? P.spaces[key] : null; if (key && !S) return null;
    var href = channelUrl(c, S ? S.channel : P.channel);
    return href ? { href: href, level: S ? "space" : "proj", ch: S ? S.channel : P.channel, key: key || "", label: S ? S.label : "기본방", project: p } : null;
  }
  /* 프로젝트의 소속 방 목록 — [{ key, label, href, ch }] (정한 프로젝트만) */
  function spaces(c, project) {
    var p = norm(project); if (!c || projState(c, p) !== "set") return [];
    var P = c.projects[p];
    return Object.keys(P.spaces).map(function (k) { var x = spaceOf(c, p, k); return x && { key: k, label: x.label, href: x.href, ch: x.ch }; }).filter(Boolean);
  }
  /* 이 프로젝트로 지정된 일 — { main: { wk: 칸 키 }, rel: { wk: { from: 원래 프로젝트, spaces: [칸 키] } } }. 홈은 줄의 프로젝트 · 제목이 routes 와 맞는지 다시 본다 */
  function routed(c, project) {
    var p = norm(project), out = { main: {}, rel: {} }; if (!c || !c.routes) return out;
    Object.keys(c.routes).forEach(function (wk) {
      var r = c.routes[wk];
      if (r.project === p) out.main[wk] = r.space;
      r.related.forEach(function (x) { if (x.project === p && r.project !== p) (out.rel[wk] = out.rel[wk] || { from: r.project, spaces: [] }).spaces.push(x.space); });
    });
    return out;
  }
  /* routes 가 이 일과 맞는가 — 번호 · 프로젝트 · 제목 셋 다 */
  function routeOf(c, wk, project, title) {
    var r = c && c.routes && own(c.routes, wk) ? c.routes[wk] : null;
    if (!r) return { r: null, why: "" };
    if (r.project !== norm(project) || r.title !== normTitle(title)) return { r: null, why: "Slack 소속 방 설정의 프로젝트 · 제목이 이 일과 달라 소속 방은 열지 않아요" };
    return { r: r, why: "" };
  }
  /* 이 일의 열 곳 — o = { wk, project, title, kind } → { href, level: post|projRoom|proj|room|entry, thread, ch, note } | null
     ① 원글은 일 번호 · 프로젝트 · 제목 · 허용 채널이 모두 맞을 때만. 하나라도 어긋나면 원글을 버리고(오연결 금지) 아래 방으로 */
  function resolve(c, o) {
    o = o || {};
    if (!c || !WK.test(String(o.wk || ""))) return null;
    var wk = o.wk, p = norm(o.project), t = normTitle(o.title), st = projState(c, p), b = own(c.bindings, wk) ? c.bindings[wk] : null, why = "";
    var RT = routeOf(c, wk, p, t), rt = RT.r, home = rt ? spaceOf(c, rt.project, rt.space) : null;
    var rel = rt ? rt.related.map(function (x) { return spaceOf(c, x.project, x.space); }).filter(Boolean) : [];   /* 관련 방 — 바로가기만 */
    var add = function (x) { x.related = rel; x.space = home; return x; };
    if (b) {
      if (b.project !== p || b.title !== t) why = "Slack 원글 설정의 프로젝트 · 제목이 이 일과 달라 원글은 열지 않아요";
      else {
        var href = channelUrl(c, b.channel), th = threadUrl(c, b.channel, b.ts);
        if (th) return add({ href: th, level: "post", thread: true, ch: b.channel, note: "" });
        if (href) return add({ href: href, level: "post", thread: false, ch: b.channel, note: "회사 주소가 없어 원글이 있는 채널로 열어요 — 원글은 채널에서 찾아요" });
      }
    }
    if (home) return add({ href: home.href, level: home.level === "space" ? "space" : "proj", thread: false, ch: home.ch, note: [why, home.level === "proj" ? "소속 방이 기본방으로 정해져 있어요" : ""].filter(Boolean).join(" · ") });
    if (RT.why) why = [why, RT.why].filter(Boolean).join(" · ");
    var L = place(c, p, o.kind); if (!L) return null;
    var ts = !b && st === "" && own(c.threads, wk) ? c.threads[wk] : "";   /* 옛 스레드 — 프로젝트를 정하지 않은 일만, 그 방 채널에서 */
    if (ts) L.note = [L.note, "옛 기록에 원글 채널 정보가 없어 현재 방만 열어요"].filter(Boolean).join(" · ");
    if (why) L.note = [why, L.note].filter(Boolean).join(" · ");
    return add({ href: L.href, level: L.level, thread: false, ch: L.ch, note: L.note });
  }
  /* 예전 부르기(전문방 기준) — resolve 를 프로젝트 없이 */
  function open(c, wk, kind) {
    var r = resolve(c, { wk: wk, kind: kind }); if (!r) return null;
    return { href: r.href, thread: r.thread, room: r.level === "room", note: r.note, level: r.level };
  }
  /* 📱 아이폰 · 아이패드(터치 맥 포함) — Slack 앱으로 바로 (2026-12-29).
     아이폰에서 웹 주소가 앱으로 이어지지 않을 때를 위해 Slack 공식 앱 링크 slack://channel?team=<팀>&id=<채널> 만 만든다.
     바꾸는 건 이 파일이 만든 꼴 그대로의 웹 주소뿐 — 팀이 설정 팀 · 채널이 설정에 등록된 채널 · 원글은 회사 주소와 검증된 원글(bindings)일 때만.
     하나라도 어긋나면 null(바꾸지 않음 · 추정 금지). 원글 웹 주소(archives/…/p…)는 그대로 두고 앱 쪽은 그 원글 채널만 연다(공식 앱 링크엔 글 하나 열기가 없음). */
  function isIOS(nav) {
    try { var ua = String((nav && nav.userAgent) || ""); return /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && Number(nav.maxTouchPoints || 0) > 1); } catch (e) { return false; }
  }
  /* 설정에 등록된 채널인가 — 업무 입구 · 공통 방 · 프로젝트 기본방 · 프로젝트 전문방 · 소속 방 · 검증된 원글 채널 */
  function known(c, ch) {
    if (!c || !CHAN.test(String(ch || ""))) return false;
    var vals = function (o) { return o ? Object.keys(o).map(function (k) { return o[k]; }) : []; };
    if (ch === c.channel || vals(c.rooms).indexOf(ch) >= 0) return true;
    var P = c.projects || {}, B = c.bindings || {};
    return Object.keys(P).some(function (p) { var x = P[p]; return x.channel === ch || vals(x.rooms).indexOf(ch) >= 0 || vals(x.spaces).some(function (s) { return s.channel === ch; }); }) ||
      Object.keys(B).some(function (k) { return B[k].channel === ch; });
  }
  var APP = /^slack:\/\/channel\?team=T[A-Z0-9]{8,12}&id=[CG][A-Z0-9]{8,12}$/;
  function appUrl(c, ch) {
    if (!c || !TEAM.test(str(c.team)) || !known(c, ch)) return "";
    var u = "slack://channel?team=" + c.team + "&id=" + ch;
    return APP.test(u) ? u : "";
  }
  /* 웹 주소 → { kind: channel|post, app(slack://), web(그대로), ch } | null */
  function native(c, href) {
    if (!c) return null;
    var h = String(href || ""), m = /^https:\/\/app\.slack\.com\/client\/(T[A-Z0-9]{8,12})\/([CG][A-Z0-9]{8,12})$/.exec(h), a;
    if (m) {
      if (m[1] !== c.team || channelUrl(c, m[2]) !== h) return null;
      a = appUrl(c, m[2]); return a ? { kind: "channel", app: a, web: h, ch: m[2] } : null;
    }
    m = /^https:\/\/([a-z0-9-]+\.slack\.com)\/archives\/([CG][A-Z0-9]{8,12})\/p(\d{10})(\d{6})$/.exec(h);
    if (!m || !c.domain || m[1] !== c.domain) return null;
    var ts = m[3] + "." + m[4], B = c.bindings || {};
    if (threadUrl(c, m[2], ts) !== h || !Object.keys(B).some(function (k) { return B[k].channel === m[2] && B[k].ts === ts; })) return null;
    a = appUrl(c, m[2]); return a ? { kind: "post", app: a, web: h, ch: m[2] } : null;
  }
  /* 붙일 글 — 같은 일로 다시 오는 홈 주소. base 는 홈 주소(쿼리 · # 앞까지) — http(s) 만 */
  function linkOf(base, wk) {
    if (!WK.test(String(wk || ""))) return "";
    try {
      var u = new URL(String(base || ""));
      if (u.protocol !== "https:" && !(u.protocol === "http:" && /^(127\.0\.0\.1|localhost)$/.test(u.hostname))) return "";
      return u.origin + u.pathname + "#work/talk/id/" + wk;
    } catch (e) { return ""; }
  }
  function copyText(base, wk) { var l = linkOf(base, wk); return l ? wk + " " + l : ""; }
  var api = { parse: parse, open: open, room: room, place: place, resolve: resolve, spaceOf: spaceOf, spaces: spaces, routed: routed, routeOf: routeOf, projState: projState, norm: norm, channelUrl: channelUrl, isIOS: isIOS, appUrl: appUrl, native: native, linkOf: linkOf, copyText: copyText, WK: WK };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.TSLACK = api;
})(typeof window !== "undefined" ? window : globalThis);
