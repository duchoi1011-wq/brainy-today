  /* ---------- 🎯 업무 판 미션별 보기 (2026-12-25 동욱 「그리고 프로젝트 미션별로 확인하게 해줘」) ----------
     · 업무 위 거르기 줄에 「미션」 고르기(프로젝트 고르기 옆) — 프로젝트 → 미션 묶음(같은 이름 미션이라도 프로젝트가 다르면 따로).
       미션 · 보관 미션 · 미션 없이 하는 일 · 프로젝트 점검 · 미분류 · 강의 · 독립 일까지 고를 수 있다(빠짐 없음).
     · 미션을 안 골랐을 때 「🎯 미션별로 보기」 줄 — 첫 진입에도 보이게, 급한 미션부터 몇 개를 단추로(누르면 그 미션만).
     · 미션을 고르면 요약 칸: 이름 · 프로젝트 · 풀기 + 오류 · 미션 꺼짐만 보이고, 수(0 은 뺌 · 이 미션 전체) · 허브 태스크 중 판에 있는 수 · 자동 진행 · 프로젝트에서 보기는 「미션 상세 · 설정」 접기 안(2026-12-27 2차).
       아래 네 칸 · 목록 · 자세히는 그 미션 업무만(칸 개수도 같은 범위). 목록 줄 · 자세히 머리에 미션 이름.
     · 주소 #today/ops/m/<열쇠>(OPSM.key) — 바로 열면 그 미션으로 거른다. 홈 프로젝트 · 미션 자료(snapshot · proj)를 아직 못 받았으면
       거르지 않고 「받는 중」만 적는다(비동기). 받은 뒤 그 미션 업무가 판에 없으면 거르기를 풀고 한 줄로 알린다.
     · 고르기 · 보기만으로는 아무 명령도 보내지 않는다. 「▶ 자동 진행」 · ⏸ 전체 일시정지는 고른 범위와 상관없이 판 전체(자동 진행은 켠 일만) — 거르기 중엔 그 말을 위에 적는다.
       자동 진행 칸의 「넘긴 일」 · 「자동 진행으로 한 일」은 고른 범위 것만 보이고 「이 범위 a / 전체 b」로 적는다.
     · 계산은 home-ops-mission.js OPSM · 미션 재료는 home-map.js missionsOf · archMissionsOf · projOf · tkey 그대로(새 재료 없음). */
  S.opsMisMsg = "";
  (function () { var f = lsGet("brainy-ops-f", null) || {}; S.opsF.mis = typeof f.mis === "string" && OPSM.splitKey(f.mis) ? f.mis : ""; })();
  function opsFSave() { lsPut("brainy-ops-f", { st: S.opsF.st, proj: S.opsF.proj, mis: S.opsF.mis || "" }); }
  function opsMisReady() { return typeof missionsOf === "function" && typeof projOf === "function" && !!(S.loaded && S.loaded.main) && !!S.projLoaded; }
  var opsMisMemo = { sig: null, I: null };
  function opsMisIdx() {
    if (typeof OPSM === "undefined" || !S.ops || !S.ops.ok) return null;
    var ready = opsMisReady(), sig = [S.ops, S.main, S.proj, ready];
    if (opsMisMemo.sig && sig.every(function (v, i) { return v === opsMisMemo.sig[i]; })) return opsMisMemo.I;
    opsMisMemo = { sig: sig, I: OPSM.index(OPS.sort(S.ops.items), opsMisCtx()) };
    return opsMisMemo.I;
  }
  /* 홈 미션 재료 — 업무 판 · 결산 「주요 일」이 같이 쓴다(한 규칙: OPSM.slotOf) */
  function opsMisCtx() {
    return { ready: opsMisReady(), soloLabel: "독립 일", server: !!(S.ops && S.ops.ok && S.ops.caps && S.ops.caps.missionPause),
      projOf: function (raw) { var p = projOf(raw); return p ? p.name : ""; },
      missions: function (n) { return missionsOf(n); },
      arch: function (n) { return typeof archMissionsOf === "function" ? archMissionsOf(n) : []; },
      tkey: typeof tkey === "function" ? tkey : null };
  }
  /* 결산 「주요 일」 — mission 칸이 없는 옛 항목을 홈 자료로만 보완. 자료 받기 전이면 null(확인 중) */
  function homeMisResolve(project, task) {
    if (typeof OPSM === "undefined" || !opsMisReady()) return null;
    var c = opsMisCtx(); c.server = false;   /* 옛 결산 항목엔 서버 미션 칸이 없다 — 새 판이어도 홈 허브 자료로 찾는다 */
    var s = OPSM.slotOf({ kind: task ? "task" : "project", project: project || "", title: task || "" }, c);
    return s.kind === "mission" ? { mission: s.name, archived: false } : s.kind === "arch" ? { mission: s.name, archived: true } : s.kind === "wait" ? null : { mission: "", archived: false };
  }
  /* 지금 걸린 미션 — 자료를 받았고 판에 그 열쇠가 있을 때만 */
  function opsMisOn() { var I = opsMisIdx(), k = S.opsF.mis; return I && I.ready && k && I.byKey[k] ? I.byKey[k] : null; }
  function opsMisSlot(x) { var I = opsMisIdx(); return I && x ? I.of[x.id] || null : null; }
  function opsMisShort(x) { return OPSM.shortLabel(opsMisSlot(x)); }
  function opsMisHref(k) { return "#today/ops/m/" + k; }
  function opsMisHashKey() { var m = /^#today\/ops\/m\/(.+)$/.exec(location.hash || ""); return m && OPSM.splitKey(m[1]) ? m[1] : ""; }
  function opsMisName(k) { var s = OPSM.splitKey(k); if (!s) return ""; var g = s.group.replace(/^[a-z]+:/, ""), n = s.slot.replace(/^[am]:/, ""); return /^[am]:/.test(s.slot) ? n + (g ? " · " + g : "") : g; }
  function opsMisLane(x) { return OPSL.lane(x).lane; }
  /* 그리기 전 맞추기 — 자료를 받았는데 고른 미션이 판에 없으면 풀고 알린다(받기 전엔 그대로 둠) */
  function opsMisCheck() {
    var I = opsMisIdx(), k = S.opsF.mis; if (!I || !I.ready || !k || I.byKey[k]) return;
    S.opsMisMsg = "고른 미션 「" + opsMisName(k) + "」의 업무가 지금 판에 없어 미션 거르기를 풀었어요.";
    S.opsF.mis = ""; opsFSave(); opsMisHashOff();
  }
  /* 주소가 미션 바로가기면 #today/ops 로(그 뒤 새로고침에서 풀린 미션이 다시 걸리지 않게) */
  function opsMisHashOff() { if (!opsMisHashKey()) return; opsMisHashSet("#today/ops"); }
  function opsMisHashSet(h) { if (location.hash === h) return; try { history.replaceState(null, "", location.pathname + location.search + h); lastHash = location.hash; S.opsJumped = location.hash; } catch (e) {} }
  /* 미션 고르기 — 거르기만 바꾼다(명령 없음). 상태 칸은 전체로(그 미션 일을 다 보게), 찾는 말은 그대로.
     고른 미션 업무가 지금 프로젝트 거르기에 하나도 없으면(위 바로가기 · 자동 진행 설정에서 다른 프로젝트 미션을 누름) 프로젝트 거르기만 전체로 */
  function opsMisPick(k) {
    S.opsMisMsg = "";
    S.opsF.mis = k && OPSM.splitKey(k) ? k : ""; S.opsF.st = "all";
    var I = S.opsF.mis && S.opsF.proj !== "*" && S.ops ? opsMisIdx() : null, e = I && I.ready ? I.byKey[S.opsF.mis] : null;
    if (e && !e.ids.some(function (id) { var x = OPS.itemOf(S.ops, id); return x && (x.project || "") === S.opsF.proj; })) S.opsF.proj = "*";
    opsFSave();
    if (!opsWide()) S.opsOpen = "";   /* 폰 — 연 줄을 닫고 그 미션 목록부터(넓은 화면은 오른쪽 칸 그대로) */
    var cur = location.hash || "";
    if (S.opsF.mis && (cur === "#today/ops" || opsMisHashKey())) opsMisHashSet(opsMisHref(S.opsF.mis));
    else if (!S.opsF.mis) opsMisHashOff();
  }
  /* 바로가기 주소로 들어옴 — 다른 거르기는 풀고 그 미션만(받기 전이면 받은 뒤 걸림) */
  function opsMisFromHash(k) {
    if (S.opsF.mis === k && S.opsF.proj === "*") return;
    S.opsF = { st: "all", proj: "*", q: "", mis: k }; S.opsMisMsg = ""; opsFSave();
    if (!opsWide()) S.opsOpen = "";
  }
  /* 지금 고른 범위(프로젝트 · 미션 · 찾기) — 없으면 null. ids = 그 범위 항목 id */
  function opsScope(all) {
    var F = S.opsF, e = opsMisOn(), on = F.proj !== "*" || !!e || !!F.q; if (!on) return null;
    var ids = {}; opsFilt(all, F).forEach(function (x) { ids[x.id] = 1; });
    var name = [e ? OPSM.scopeName(e) : "", F.proj !== "*" && !(e && e.group === F.proj) ? "프로젝트 「" + (F.proj || "프로젝트 없음") + "」" : "", F.q ? "찾기 「" + F.q + "」" : ""].filter(Boolean).join(" · ");
    return { ids: ids, name: name, n: Object.keys(ids).length };
  }

  /* 거르기 줄의 「미션」 고르기 — 프로젝트 고르기에 맞는 묶음만(0개는 뺌) · 같은 이름 미션도 프로젝트 묶음(optgroup)으로 갈림 */
  function opsMisSelect(all) {
    var I = opsMisIdx(); if (!I) return "";
    var hasTask = all.some(function (x) { return x.project && (x.kind !== "course" || x.missionId || x.mission); });   /* 미션 칸을 단 강의(새 판)도 미션 고르기 대상 */
    if (!I.ready) return hasTask ? '<label class="sr" for="ops-m">미션</label><select id="ops-m" data-opsm="1" disabled aria-label="미션 — 홈 자료 받는 중"><option>🎯 미션 — 받는 중…</option></select>' : "";
    if (!OPSM.hasMissions(I)) return "";
    var F = S.opsF, inP = null;
    if (F.proj !== "*") { inP = {}; all.forEach(function (x) { if ((x.project || "") === F.proj) inP[x.id] = 1; }); }
    var cnt = function (e) { return inP ? e.ids.filter(function (id) { return inP[id]; }).length : e.ids.length; }, n = 0;
    var body = I.groups.map(function (g) {
      var es = g.entries.filter(function (e) { return e.kind !== "wait" && cnt(e); });
      if (!es.length) return "";
      return '<optgroup label="' + esc(g.label) + '">' + es.map(function (e) {
        if (e.kind === "mission" || e.kind === "arch") n++;
        return '<option value="' + esc(e.key) + '"' + (F.mis === e.key ? " selected" : "") + ">" + esc(e.icon + " " + e.label + " (" + cnt(e) + ")") + "</option>";
      }).join("") + "</optgroup>";
    }).join("");
    return '<label class="sr" for="ops-m">미션</label><select id="ops-m" data-opsm="1"><option value=""' + (F.mis ? "" : " selected") + ">🎯 모든 미션" + (n ? " (" + n + ")" : "") + "</option>" + body + "</select>";
  }
  /* 미션 칸 — 골랐으면 요약, 안 골랐으면 「미션별로 보기」 단추 줄(급한 미션부터) */
  function opsMisPanel(all) {
    var I = opsMisIdx(); if (!I) return "";
    var msg = S.opsMisMsg ? '<p class="small ops-mis-msg" role="status">' + esc(S.opsMisMsg) + "</p>" : "";
    var e = opsMisOn();
    if (e) return opsMisSummary(e, all, msg);
    if (S.opsF.mis && !I.ready) return '<section class="ops-mis" id="ops-mis" aria-label="미션별 보기"><p class="small">🎯 <b>' + esc(opsMisName(S.opsF.mis)) + '</b> 미션을 골라 뒀어요 — 홈 프로젝트 · 미션 자료를 받는 중이라 아직 거르지 않고 모두 보여요. 받으면 그 미션 업무만 보여요.</p>' + msg + "</section>";
    if (!I.ready) return all.some(function (x) { return x.project && (x.kind !== "course" || x.missionId || x.mission); }) ? '<section class="ops-mis" id="ops-mis" aria-label="미션별 보기"><p class="small muted">🎯 미션별로 보기 — 홈 프로젝트 · 미션 자료를 받는 중이에요. 받으면 미션마다 묶어 보여요.</p>' + msg + "</section>" : msg;
    if (!OPSM.hasMissions(I)) return msg ? '<section class="ops-mis" id="ops-mis">' + msg + "</section>" : "";
    var byId = {}; all.forEach(function (x) { byId[x.id] = x; });
    var ms = I.list.filter(function (x) { return x.kind === "mission" || x.kind === "arch"; }).map(function (x) {
      var c = OPSM.tally(x.ids.map(function (id) { return byId[id]; }), opsMisLane); return { e: x, c: c, u: c.decide + c.do + c.err * 2 };
    }).sort(function (a, b) { return (b.u - a.u) || (b.c.all - a.c.all) || (a.e.archived ? 1 : 0) - (b.e.archived ? 1 : 0); });
    var top = ms.slice(0, 6);
    var chips = top.map(function (m) {
      var ln = typeof opsLearnMisN === "function" ? opsLearnMisN(m.e.ids) : 0;   /* 📒 이 미션 학습 자료 수(같은 자료는 한 번) */
      var bits = ([m.c.decide ? "결정 " + m.c.decide : "", m.c.err ? "오류 " + m.c.err : "", m.c.do ? "직접 " + m.c.do : "", m.c.run ? "진행 " + m.c.run : ""].filter(Boolean).join(" · ") || m.c.all + "개") + (ln ? " · 📒 " + ln : "");
        var mo = m.e.mid ? OPS.missionOf(S.ops, m.e.mid) : null, off = !!(mo && mo.paused);
      return '<button type="button" class="ops-mis-b' + (m.e.archived ? " arch" : "") + (off ? " off" : "") + '" data-act="opsmis" data-v="' + esc(m.e.key) + '" aria-label="' + esc(OPSM.scopeName(m.e) + (off ? " · 자동 진행 꺼짐" : "") + " — " + OPSM.tallyText(m.c) + " · 이 미션 업무만 보기") + '">' +
        '<span class="ops-mis-t">' + esc(m.e.icon + " " + m.e.name) + (off ? " · ⏸ 꺼짐" : "") + '</span><span class="ops-mis-p">' + esc(m.e.groupLabel) + '</span><span class="ops-mis-c">' + esc(bits) + "</span></button>";
    }).join("");
    return '<section class="ops-mis" id="ops-mis" aria-label="미션별로 보기"><p class="ops-mis-hd"><b>🎯 미션별로 보기</b> <span class="small muted">미션 ' + ms.length + "개" + (ms.length > top.length ? " · 나머지는 「미션」 고르기에서" : "") + " · 누르면 그 미션 업무만</span></p>" +
      '<div class="ops-mis-chips">' + chips + "</div>" + msg + "</section>";
  }
  /* 고른 미션 요약(2026-12-27) — 보이는 것은 미션 이름 · 프로젝트 · 풀기 + 지금 바로 알아야 할 것(오류 · 미션 자동 진행 꺼짐 · 알림)만.
     수(0 은 뺌) · 허브 수 · 📒 학습 · 자동 진행(미션 스위치 · 일별) · 범위 안내 · 프로젝트로는 「미션 상세 · 설정」 접기(기본 접힘) — 시선이 곧바로 아래 네 칸으로 */
  function opsMisSummary(e, all, msg) {
    var byId = {}; all.forEach(function (x) { byId[x.id] = x; });
    var its = e.ids.map(function (id) { return byId[id]; }).filter(Boolean), c = OPSM.tally(its, opsMisLane);
    var pill = function (t, n, tone) { return '<span class="ops-pill' + (tone ? " t-" + tone : "") + '">' + esc(t) + ' <span class="num">' + n + "</span></span>"; };
    var pills = [c.run ? pill("진행", c.run, c.running ? "run" : "") : "", c.hold ? pill("보류", c.hold, "") : "", c.decide ? pill("내 결정", c.decide, "accent") : "", c.do ? pill("직접", c.do, "") : "", c.ai ? pill("AI 처리", c.ai, "good") : "", c.ref ? pill("참고", c.ref, "") : "", typeof opsLearnMisPill === "function" ? opsLearnMisPill(e.ids) : ""].join("");
    var head = e.kind === "mission" || e.kind === "arch" ? (e.kind === "arch" ? "🗄 보관한 미션 " : "🎯 미션 ") + "「" + esc(e.name) + "」" : esc(e.icon + " " + e.label);
    var proj = e.cat === "proj" || e.cat === "loose" ? e.groupLabel : e.cat === "course" ? e.groupLabel : "";
    var hub = e.cat === "proj" && typeof isRealProj === "function" && isRealProj(e.group) ? ' <a class="small" href="#work/p/' + esc(encodeURIComponent(e.group)) + '">프로젝트에서 미션 보기 →</a>' : "";
    /* 허브 수는 확실할 때만(새 판은 서버 소속과 허브 소속이 맞고 수가 판보다 적지 않을 때 — OPSM.index). 모르면 판 수만 */
    var n = e.kind === "mission" || e.kind === "arch" ? '<p class="small muted">' + (e.total >= its.length && e.total > 0 ? "허브에 적힌 이 미션 태스크 " + e.total + "개 중 업무 판에 " + its.length + "개" + (e.total > its.length ? " — 나머지는 아직 맥이 맡지 않았거나 끝난 일이에요" : "") : "이 미션 업무 판에 " + its.length + "개") + "</p>"
      : e.kind === "none" ? '<p class="small muted">허브 「## 미션」 어디에도 안 적힌 일이에요 — 오류가 아니라 미션 밖에서 하는 일이에요.</p>' : "";
    /* 접지 않는 경고 — 오류 · 미션째 꺼짐 */
    var mo = e.mid && S.ops ? OPS.missionOf(S.ops, e.mid) : null, alert = [];
    if (c.err) alert.push('<span class="ops-pill t-warn">⚠ 오류 <span class="num">' + c.err + "</span></span>");
    if (mo && mo.paused) alert.push('<span class="ops-pill t-warn">⏸ 미션 자동 진행 꺼짐</span>');
    var ac = OPS.autoCount(its), nz = [["내 결정", c.decide], ["진행", c.run], ["직접", c.do]].filter(function (p) { return p[1]; }).map(function (p) { return p[0] + " " + p[1]; });   /* 접힌 머리 — 0 은 빼고 셋까지(오류는 위 경고에) */
    var sum = (nz.join(" · ") || "업무 " + c.all + "개") + " · 켠 일 " + (mo && mo.paused ? 0 : ac.on) + "/" + ac.all;
    var body = (pills ? '<p class="ops-mis-n" aria-label="' + esc("이 미션 업무 " + c.all + "개 — " + OPSM.tallyText(c)) + '">' + pills + "</p>" : "") + n +
      (typeof learnMisFold === "function" ? learnMisFold(e.ids, "ops:" + e.key) : "") + opsMisAutoHtml(e, its) +
      '<p class="small muted">아래 네 칸 · 목록은 이 미션 업무만이에요 — 줄을 누르면 자세히.' + hub + "</p>";
    return '<section class="ops-mis on" id="ops-mis" aria-label="고른 미션 요약"><div class="ops-mis-h"><p class="ops-mis-hd"><b>' + head + "</b>" + (proj ? ' <span class="small muted">' + esc(proj) + "</span>" : "") + "</p>" +
      '<button type="button" class="btn quiet ops-btn" data-act="opsmisclear">미션 거르기 풀기</button></div>' +
      (alert.length ? '<p class="ops-mis-al" role="status">' + alert.join("") + "</p>" : "") +
      '<div class="ops-mis-more">' + foldHtml("opsMisMore:" + e.key, '미션 상세 · 설정 <span class="small muted">' + esc(sum) + "</span>", body, { open: false, flat: true }) + "</div>" + msg + "</section>";
  }
  /* 고른 미션의 자동 진행 — 미션 스위치(서버 미션 id 가 있을 때) · 켠 일 수(미션 전체 기준) · 일별 스위치 */
  function opsMisAutoHtml(e, its) {
    var B = S.ops, can = opsCanWrite(), ac = OPS.autoCount(its), mo = e.mid ? OPS.missionOf(B, e.mid) : null, h = '<div class="ops-mis-auto">';
    h += '<p class="small"><b>자동 진행</b> 이 미션 전체 ' + ac.all + "개 중 <b>켠 일 " + (mo && mo.paused ? 0 : ac.on) + "개</b>" + (mo && mo.paused ? " — 미션이 꺼져 있어 모두 빠져요" + (ac.own ? "(그중 따로 끈 일 " + ac.own + "개는 미션을 켜도 꺼진 채)" : "") : ac.offOwn ? " · 따로 끈 일 " + ac.offOwn + "개" : "") +
      ' <span class="muted">— 거르기 · 찾기와 상관없이 이 미션 전체 기준이고, 자동 진행은 켠 일만 해요</span></p>';
    if (mo) h += '<div class="ops-acts">' + opsMisSw(mo, can) + "</div>" + opsMisSwNote(mo, can);
    else if (B.caps.missionPause) h += '<p class="small muted">이 묶음은 맥이 준 미션 id 가 없어 미션째 끄고 켤 수 없어요 — 일마다 끄고 켤 수 있어요.</p>';
    else if (e.kind === "mission" || e.kind === "arch") h += '<p class="small muted">맥 실행기가 아직 옛 판이라 미션째 끄고 켤 수 없어요 — 일마다 끄고 켤 수 있어요.</p>';
    if (B.caps.itemPause && its.length) h += foldHtml("opsMisSw:" + e.key, "일별 자동 진행 " + its.length + '개 <span class="small muted">켬 ' + its.filter(function (x) { return !x.paused; }).length + " · 끔 " + its.filter(function (x) { return x.paused; }).length + "</span>",
      '<ul class="ops-sw-l">' + its.map(function (x) { return opsSwRow(x, can); }).join("") + "</ul>", { open: false, flat: true });
    return h + "</div>";
  }
  /* 미션 스위치 — 서버 미션(id · rev)만. 옛 판 · id 없음 · 항목마다 다름 · 보내는 중 · 맥 대기 · 같은 판 중복은 OPS.can 이 막고 까닭을 단다 */
  function opsMisSw(M, can) {
    var act = M.paused ? "resumeMission" : "pauseMission", ck = opsCan(act, M), busy = S.opsBusy["M:" + M.id], on = !M.paused;
    return '<button type="button" class="btn ops-btn ops-sw' + (on ? " on" : "") + '" role="switch" aria-checked="' + on + '" data-act="opscmd" data-a="' + act + '" data-id="' + esc(M.id) + '"' + (can && ck.ok && !busy ? "" : " disabled") + (ck.ok ? "" : ' title="' + esc(ck.why) + '"') +
      ' aria-label="' + esc("미션 「" + (M.name || "이름 없음") + "」 자동 진행 — 지금 " + (on ? "켜짐 · 누르면 꺼요" : "꺼짐 · 누르면 켜요")) + '">' + (busy ? "보내는 중…" : '<span class="ops-sw-k" aria-hidden="true"></span>미션 자동 진행 <b>' + (on ? "켬" : "끔") + "</b>") + "</button>";
  }
  function opsMisSwNote(M, can) {
    var act = M.paused ? "resumeMission" : "pauseMission", ck = opsCan(act, M), now = Date.now();
    return (!ck.ok && can ? '<p class="small muted">' + esc(ck.why) + "</p>" : "") + opsMsgHtml("M:" + M.id) + opsCmdLines(OPS.cmdsFor(opsCmdsAll(), M.id, true), 2, now);
  }
  /* 일 한 줄 — 제목 · 상태 · 빠지는 까닭 · 이 일 스위치 */
  function opsSwRow(x, can) {
    var au = OPS.autoOf(x, null);
    return '<li class="ops-sw-r"><a class="ops-dg-a" href="' + opsHref(x.id) + '" data-act="opsopen" data-id="' + esc(x.id) + '"><b>' + esc(x.title) + '</b> <span class="small muted">' + esc(OPS.STATES[x.state].short) + "</span></a>" +
      (au.on ? '<span class="small muted">자동 진행 대상</span>' : '<span class="small ops-auto-why">빠짐 — ' + esc(au.why.join(" · ")) + "</span>") + opsItemSw(x, can, S.opsBusy[x.id]) + "</li>";
  }
  /* ⚙ 자동 진행 설정 — 위쪽 접는 칸. 미션(프로젝트별) 스위치 · 따로 끈 일. 판 전체 기준(거르기와 상관없음) */
  function opsAutoSet(B, now, can) {
    if (!B.caps.itemPause && !B.caps.missionPause) return "";
    var all = OPS.sort(B.items), ac = OPS.autoCount(all), I = opsMisIdx(), mids = {}, ms = [];
    all.forEach(function (x) { if (x.missionId && !mids[x.missionId]) { mids[x.missionId] = 1; ms.push(OPS.missionOf(B, x.missionId)); } });
    var offM = ms.filter(function (m) { return m.paused; }).length, own = all.filter(function (x) { return x.paused; });
    var head = "⚙ 자동 진행 설정 <span class=\"small muted\">켠 일 " + ac.on + " / 전체 " + ac.all + (offM ? " · 꺼 둔 미션 " + offM : "") + (own.length ? " · 따로 끈 일 " + own.length : "") + "</span>";
    var b = '<ul class="small ops-auto-rule"><li>끄면 「▶ 자동 진행」에서도, 맥의 평소 예약 실행에서도 빠져요.</li>' +
      "<li><b>미션 끔이 먼저</b> — 미션을 끄면 그 안 일은 모두 빠져요. 다시 켜도 따로 끈 일은 꺼진 채예요.</li>" +
      "<li>스위치를 누를 때만 맥에 보내요 — 맥이 5분마다 확인해 반영해요. 판 전체 기준(거르기와 상관없음).</li></ul>";
    if (B.paused) b += '<p class="small ops-auto-why">지금 전체 일시정지 중이라 켠 일도 진행하지 않아요.</p>';
    if (!B.caps.missionPause) b += '<p class="small muted">맥 실행기가 아직 옛 판이라 미션째 끄고 켜기는 못 해요 — 일 스위치만 써요.</p>';
    else if (!ms.length) b += '<p class="small muted">맥이 미션 id 를 붙인 일이 아직 없어요 — 일 스위치만 써요.</p>';
    else {
      var byG = {}, order = [];
      ms.forEach(function (m) {
        var x0 = OPS.itemOf(B, m.ids[0]), s = I && x0 ? I.of[x0.id] : null, g = (s && s.groupLabel) || (x0 && x0.project) || "프로젝트 없음";
        if (!byG[g]) { byG[g] = []; order.push(g); } byG[g].push(m);
      });
      b += order.map(function (g) {
        return '<p class="ops-auto-g small"><b>📁 ' + esc(g) + '</b></p><ul class="ops-sw-l">' + byG[g].map(function (m) {
          var its = m.ids.map(function (id) { return OPS.itemOf(B, id); }).filter(Boolean), c = OPS.autoCount(its), k = OPSM.key("mid", m.id);
          return '<li class="ops-sw-r"><button type="button" class="ops-dg-a ops-auto-m" data-act="opsmis" data-v="' + esc(k) + '"><b>' + esc((m.archived ? "🗄 " : "🎯 ") + (m.name || "이름 없는 미션")) + '</b> <span class="small muted">일 ' + c.all + "개 · 켠 일 " + (m.paused ? 0 : c.on) + (c.own ? " · 따로 끈 일 " + c.own : "") + "</span></button>" +
            opsMisSw(m, can) + opsMisSwNote(m, can) + "</li>";
        }).join("") + "</ul>";
      }).join("");
    }
    if (own.length && B.caps.itemPause) b += '<p class="ops-auto-g small"><b>따로 끈 일 ' + own.length + '</b> <span class="muted">— 켜면 다시 자동 진행에 들어가요(미션이 꺼져 있으면 미션을 켠 뒤)</span></p><ul class="ops-sw-l">' + own.map(function (x) { return opsSwRow(x, can); }).join("") + "</ul>";
    return '<section class="ops-auto">' + foldHtml("opsAuto", head, b, { open: false, flat: true }) + "</section>";
  }
  /* 자세히 머리 — 미션 이름 + 「이 미션 업무만 보기」(이미 그 미션이면 단추 없음) */
  function opsMisDetail(x) {
    var s = opsMisSlot(x), t = OPSM.shortLabel(s); if (!t) return "";
    var go = s.kind !== "wait" && S.opsF.mis !== s.key ? ' <button type="button" class="btn quiet ops-btn ops-mis-go" data-act="opsmis" data-v="' + esc(s.key) + '">이 ' + (s.kind === "mission" || s.kind === "arch" ? "미션" : "묶음") + " 업무만 보기</button>" : "";
    return '<p class="small ops-dmis"><span class="muted">' + (s.kind === "mission" || s.kind === "arch" ? "미션" : "미션 자리") + "</span> " + esc(t) + (s.groupLabel && s.cat !== "solo" ? ' <span class="muted">· ' + esc(s.groupLabel) + "</span>" : "") + go + "</p>";
  }
  /* 거르기 중 안내 — 판 전체 명령은 범위와 상관없이 전체(켠 일만). 고르기만으로는 아무것도 보내지 않는다 */
  function opsScopeNote(all) {
    var F = S.opsF; if (F.proj === "*" && !F.mis && !F.q && F.st === "all") return "";
    var ac = OPS.autoCount(all);
    return '<p class="small ops-scope-n" role="note">▶ 「자동 진행」 · ⏸ 전체 일시정지는 거르기와 상관없이 <b>판 전체 ' + ac.all + "개</b> 기준이고, 자동 진행은 그중 <b>켠 일 " + ac.on + "개</b>만 해요. 미션 · 프로젝트를 고르거나 보는 것만으로는 아무것도 보내지 않아요.</p>";
  }
  function opsMisAct(act, t) {
    if (act === "opsmis") { opsMisPick(t.getAttribute("data-v") || ""); render(); var L = document.getElementById("ops-mis"); if (L && L.scrollIntoView && !opsWide()) L.scrollIntoView({ block: "start" }); return true; }
    if (act === "opsmisclear") { opsMisPick(""); render(); return true; }
    return false;
  }
  function opsMisChange(el) {
    if (!el.getAttribute || !el.getAttribute("data-opsm")) return false;
    opsMisPick(el.value); render(); return true;
  }
  /* 프로젝트 고르기를 바꿈 — 고른 미션 업무가 그 프로젝트에 하나도 없으면 미션 거르기를 푼다(빈 목록에 갇히지 않게) */
  function opsMisProjChanged() {
    var e = opsMisOn(); if (!e || S.opsF.proj === "*" || !S.ops) return;
    var keep = e.ids.some(function (id) { var x = OPS.itemOf(S.ops, id); return x && (x.project || "") === S.opsF.proj; });
    if (!keep) { S.opsMisMsg = "고른 프로젝트에 미션 「" + (e.name || e.label) + "」 업무가 없어 미션 거르기를 풀었어요."; S.opsF.mis = ""; opsMisHashOff(); }
  }
