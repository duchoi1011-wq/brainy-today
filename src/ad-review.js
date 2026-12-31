  /* ---------- 광고 실습 · 내 검수와 업무 방식별 다음 대화
     ad.html 함수 안에 끼워져 TASKS · PLAN · WT · SEENS · adSt · adTalk · adMedia 등을 같이 쓴다. 계산은 ad-room.js(ADRV) 한 곳.
     · 내 검수: 과 대화(ad.talk/<과>) · 업무 대화(ad.talk/wk-<과>-<방>) 한 대화에 한 건 — 실제 승인 › 질문 › 미확인 결과. 열기 · 보기만으로 보내기 · 체크 · 승인 · 「봤어요」를 하지 않는다.
       주소: 목록 #review · 과 #book/<과>/review · 업무 대화 #book/<과>/wk/<방>/review. 화면 위 띠(#ad-rvbar)에 왜 · 몇 번째 · 다음 · 목록.
     · 다음 대화(과 대화 칸 아래 접힌 「🧭」): 고른 문장 → 개선할 업무 방식 · 상위(전체 절차 · 순서 · 인계 · 최종 검수)/세부(작업 하나의 입력 · 판정 · 출력) · 이번 수정/반복 개선 ·
       다음 검수 기준 · 방(담당 부서는 보조) · 보완 후보 스킬(후보일 뿐). 「기존 방에서 이어 쓰기 / 새 업무 대화 열기」는 그 대화로 바꾸고 한 줄을 쓰던 글 뒤에 붙이기만 —
       첫 말을 직접 보내기 전에는 문서를 만들지 않는다. 「기존 스킬 보완 제안」은 이 과 입력칸에 제안 요청을 붙이기만(실제 스킬은 안 바꿈).
       (12-29) 이번 결과 검수 · 기존 스킬 보완은 원래 과에서 바로 — 같은 과에 업무방이 이미 있으면 「기존 업무방 대화 바로가기」가 맨 앞.
       다른 업무방 열기는 별도 산출물 · 독립 검수 기준일 때만 — 접힌 「다른 업무방」 안에 둔다. 업무방 안의 「기존 스킬 보완 제안」은 그 방 초안 뒤에만(같은 일 키 wk-<과>-<방>).
     · 업무 대화에서는 승인 카드를 쓰지 않는다 — 광고 변경은 원래 과 대화에서만. 세부 방은 「↑ 상위로 재검증」으로 상위 방(없으면 과 대화)에 돌아간다. ---------- */
  var LASTLINE = {}, ROOMDOCS = {}, adRvReady = false, OPENED = {}, GOAL = {}, CARDOPEN = {};
  function adCut(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function adClean(s) { return String(s || "").replace(/[*_`]/g, "").replace(/[「」]/g, "").trim(); }
  function adRoomTalk(k) { return WT.cur() === k && WT.turns().length ? { turns: WT.turns() } : ROOMDOCS[k] || null; }
  function adRoomTask(t) {
    var ch = isCh(t.track) && PLAN.channels[t.track] ? (PLAN.channels[t.track].short || PLAN.channels[t.track].name) : "";
    return { name: name(t), crit: (t.crit || []).map(function (k) { return adClean(adCheckText(t, k)); }), recurring: !!t.recurring, channel: ch,
      products: (t.products || []).map(function (p) { var x = PLAN.products && PLAN.products[p]; return x ? { name: x.name, goal: x.goal, metric: x.metric } : null; }).filter(Boolean) };
  }
  /* 이 과의 업무 대화 — 문서가 있는 방(첫 말을 보낸 방) + 이 화면에서 연 방. 조작 없이 방이 늘지 않는다 */
  function adRoomsOf(t) {
    return ADRV.ROOMS.map(function (r) { var k = ADRV.key(t.id, r.id), d = k && adRoomTalk(k), has = !!(d && (d.turns || []).length); return k && (has || OPENED[k]) ? { r: r, key: k, has: has } : null; }).filter(Boolean);
  }
  function adGoalStore(k, g) { try { if (g) localStorage.setItem("adrm:" + k, JSON.stringify(g)); return JSON.parse(localStorage.getItem("adrm:" + k) || "null"); } catch (e) { return null; } }
  /* 방의 목표 — 이 기기에서 고친 값 › 첫 말에 적힌 값 › 없음 */
  function adGoalOf(t, r) {
    var k = ADRV.key(t.id, r.id), g = adGoalStore(k);
    if (g && g.method) return g;
    var d = adRoomTalk(k), first = d && (d.turns || []).filter(function (x) { return x.role === "user"; })[0], c = first ? String(first.content || "") : "";
    if (!/^\[업무 대화/.test(c)) return null;
    var pick = function (re) { return (re.exec(c) || [])[1] || ""; };
    return { level: /단계 상위/.test(c) ? "up" : "down", method: pick(/개선할 업무 방식: 「([^」]{1,200})」/), once: /이번 수정만/.test(c), crit: pick(/다음 검수 기준: 「([^」]{1,200})」/), src: pick(/출처 문장: 「([^」]{1,200})」/) };
  }
  /* 방 이름 — 「새 업무 방식 설계」 방만 사용자가 정한 이름(ADRV.roomName 으로 좁힘) */
  function adRoomLabel(t, r) { var g = r && r.free ? adGoalOf(t, r) : null; return (g && g.name) || (r ? r.label : ""); }
  /* 과 대화 머리 — 🎯 업무스킬 대화 열기/이어가기 + 지금 과 · 사업/매체 · 담당. 누르면 아래 접힌 선택기를 펼쳐 그 자리로 */
  function adRoomTop(t) {
    var picker = PracticeSkill.button({ teamOnly: true, scope: "ad.talk/" + t.id });
    if (!PLAN || !ADRV.key(t.id, "conv")) return picker;
    var c = adCard(t), has = adRoomsOf(t).length, team = PracticeSkill.teamChoice("ad.talk/" + t.id);
    return '<span class="adrm-top">' + picker + '<button type="button" class="btn sm" data-adrm-top="' + esc(t.id) + '"><span class="adrm-wide">🎯 업무스킬 대화 ' + (has ? "이어가기" : "열기") + '</span><span class="adrm-short">업무 대화</span></button>' +
      '<span class="small muted">' + esc(t.id) + " · " + esc(c.rec.scope) + " / " + esc(c.rec.medium) + (team ? "" : " · 담당 " + esc(c.r ? ADRV.deptName(c.r) : "자동 추천")) + "</span></span>";
  }
  var LV = { up: "상위 · 전체 절차", down: "세부 · 작업 하나" };
  /* 카드 값 — 과 대화의 후보 문장(실습 → 일로와 같은 뽑기) · 추천 · 고른 값 */
  function adCard(t) {
    var x = adTalk(t.id), E = window.PWK ? PWK.extract((x && x.turns) || []) : { learn: [], do: [], way: [] };
    var C = E.way.concat(E.do, E.learn).slice(0, 6), G = GOAL[t.id] || {};
    var si = G.si != null && C[G.si] ? G.si : C.length ? 0 : -1, src = si >= 0 ? C[si] : null, st = src ? adClean(src.text) : "";
    var it = ADRV.intent((x && x.turns) || [], t);   // 이번만 · 기존 스킬 보완 · 새 업무스킬 후보 — 근거 없으면 null(직접 고르기)
    var rec = ADRV.recommend(adRoomTask(t), st), rid = G.room && ADRV.room(G.room) ? G.room : rec.room ? rec.room.id : it.kind === "new" ? "new" : "", r = ADRV.room(rid);
    var nx = firstOpenCrit(t), critDef = it.crit || (nx ? adClean(adCheckText(t, nx)) : rec.metric ? "판단 지표 " + rec.metric : "");
    var level = G.level || (rid === "week" || /전체|흐름|절차|순서|인계|최종|보고 전체/.test(st) ? "up" : "down");
    return { C: C, si: si, src: src, st: st, rec: rec, it: it, rid: rid, r: r, level: level, once: G.once != null ? G.once : it.kind ? it.kind === "once" : !(src && src.kind === "way"),
      method: G.method != null ? G.method : st || (r ? r.label + " 진행 방식" : ""), crit: G.crit != null ? G.crit : critDef, skill: ADRV.skillFor(rid, src && src.kind),
      sep: G.sep != null ? !!G.sep : it.kind === "new" };   // 다른 업무방 — 별도 산출물 · 독립 검수 기준일 때만 펼침(새 업무스킬 후보면 처음부터 펼침)
  }
  /* 이 과의 기존 업무방 중 바로가기 하나 — 추천 방 › 대화 있는 방 › 이 화면에서 연 방 */
  function adRoomExisting(t, c) {
    var R = adRoomsOf(t);
    return R.filter(function (x) { return c.r && x.r.id === c.r.id; })[0] || R.filter(function (x) { return x.has; })[0] || R[0] || null;
  }
  /* 업무방 안의 카드 값 — 그 방 목표에서(같은 일 키) */
  function adRoomCardOf(t, r) {
    var g = adGoalOf(t, r) || {};
    return { st: g.src || "", level: g.level === "up" ? "up" : "down", method: g.method || r.label, once: !!g.once, crit: g.crit || "",
      rec: ADRV.recommend(adRoomTask(t), g.src || ""), skill: ADRV.skillFor(r.id, "") };
  }
  /* 이번 결과 검수 — 원래 과(또는 그 업무방) 입력칸 쓰던 글 뒤에만. 보내기 · 체크 · 승인 없음 */
  function adCheckLine(t, c, r) {
    var ev = adEvidence(t);
    return "[이번 결과 검수 요청 — " + (r ? adRoomLabel(t, r) + " 업무방" : t.id + " 과") + "에서 바로 · 체크 · 승인 · 스킬 변경 없이 대조만] 대상: 이번 결과" + (ev ? " · 근거 파일 「" + ev + "」" : "") +
      (c.crit ? " · 검수 기준: 「" + adCut(c.crit, 100) + "」" : "") + " · 완료 기준과 맞는 것 · 다른 것 · 고칠 것을 나눠 줘" + (c.once ? "" : " · 반복해서 고칠 점은 기존 스킬 보완 후보로만 따로 적어 줘") + ".";
  }
  function adEvidence(t) { var L = adMedia(t).filter(function (m) { return !WM.isLog(m); }); var m = L[L.length - 1]; return m ? String(m.p || "").split("/").pop() : ""; }
  function adRoomLine(t, c) {
    var r = c.r; if (!r) return "";
    return "[업무 대화 · 단계 " + (c.level === "up" ? "상위" : "세부") + " · " + adRoomLabel(t, r) + " · 담당 " + ADRV.deptName(r) + "] 출처: " + t.id + " 과" + (c.st ? " · 출처 문장: 「" + adCut(c.st, 120) + "」" : "") +
      " · 개선할 업무 방식: 「" + adCut(c.method || r.label, 120) + "」 · " + (c.once ? "이번 수정만" : "반복 개선") + (c.crit ? " · 다음 검수 기준: 「" + adCut(c.crit, 120) + "」" : "") +
      " · 범위: " + c.rec.scope + " · 매체: " + c.rec.medium + " — 이 방에서 이어서 정리해 줘.";
  }
  function adPicked(t, r) {
    return r ? PracticeSkill.selected("ad.talk/" + ADRV.key(t.id, r.id)) : null;
  }
  function adSkillLine(t, c, r) {   // r: 업무방 안에서 — 근거는 그 방 · 같은 일 키
    var chosen = adPicked(t, r);
    var label = chosen ? chosen.team.label + " · " + (chosen.skill || "새 스킬 후보") : ADRV.skillName(c.skill);
    var ev = adEvidence(t);
    return (chosen?.fresh ? "[새 스킬 초안 요청 — 기존 절차부터 대조하고 제안만] 대상: " : "[기존 스킬 보완 제안 요청 — 실제 스킬 파일은 바꾸지 말고 제안만] 보완 후보: ") + label + " — 있는지 · 내용은 맥에서 먼저 확인 · 단계: " + (c.level === "up" ? "상위(전체 절차 · 순서 · 인계 · 최종 검수)" : "세부(작업 하나의 입력 · 판정 · 출력)") +
      " · 개선할 업무 방식: 「" + adCut(c.method, 120) + "」 · " + (c.once ? "이번 수정만" : "반복 개선") + " · 범위: " + c.rec.scope + " · 근거: " + t.id + " 과" + (r ? " · " + adRoomLabel(t, r) + " 업무방 대화(같은 일 키 " + ADRV.key(t.id, r.id) + ")" : " 대화") + (c.st ? " 「" + adCut(c.st, 100) + "」" : "") + (ev ? " · 근거 파일 「" + ev + "」" : "") +
      " · 기존 지침과 겹치는지 대조 · 내가 검수한 뒤에만 반영 · 새 자료로 다시 시험할 방법까지" + (c.crit ? " · 다음 검수 기준: 「" + adCut(c.crit, 100) + "」" : "");
  }
  function adRecommendedSkill(c) {
    return (c.r || c.src?.kind === "learn") && ADRV.SKILL[c.skill] ? c.skill : "";
  }
  /* 과 대화 칸 아래 접힌 「🧭 다음 대화」 — 상세는 접어 두어 입력칸 · 첫 화면을 가리지 않는다 */
  function adRoomCard(t) {
    if (!PLAN || !ADRV.key(t.id, "conv")) return "";
    var team = PracticeSkill.teamChoice("ad.talk/" + t.id);
    var c = adCard(t), R = adRoomsOf(t), r = c.r, rec = c.rec, k = r ? ADRV.key(t.id, r.id) : "", have = R.some(function (x) { return x.key === k; });
    var suggested = adRecommendedSkill(c);
    var skill = suggested ? "추천 스킬 · " + ADRV.SKILL[suggested] : "대화를 시작하면 스킬을 추천해요";
    var ex = adRoomExisting(t, c), exG = ex && adGoalOf(t, ex.r);
    var one = (ex ? "기존 업무방 바로가기 · " : "이 과에서 바로 · ") + (ex ? (exG && exG.level === "up" ? "상위" : "세부") + " · " + adRoomLabel(t, ex.r) + " · " + ADRV.deptName(ex.r)
      : r ? LV[c.level].split(" · ")[0] + " · " + r.label + " · " + (team?.uLabel || team?.dLabel || ADRV.deptName(r)) : rec.ambiguous ? "방 후보 " + rec.tied.length + "개 — 고르기 전" : "추천 보류 — 단서 부족");
    var opt = function (v, l, on) { return '<option value="' + esc(v) + '"' + (on ? " selected" : "") + ">" + esc(l) + "</option>"; };
    var rooms = (rec.ambiguous ? rec.tied.map(ADRV.room).concat([ADRV.room("new")]) : ADRV.ROOMS).filter(Boolean);
    var same = r ? TASKS.filter(function (x) { if (x.archived || x.id === t.id || /완료|보류/.test(stateOf(x.id))) return false; var q = ADRV.recommend(adRoomTask(x), ""); return q.room && q.room.id === r.id && !q.ambiguous; })[0] : null;
    var h = '<details class="adrm" data-adrm="' + esc(t.id) + '"' + (CARDOPEN[t.id] ? " open" : "") + '><summary><span>🧭 다음 대화</span> <b>' + esc(one) + '</b><span class="adrm-skill-name">' + esc(skill) + "</span></summary><div class=\"adrm-in\">" +
      '<p class="small muted">' + (suggested ? "요청을 보내면 이 스킬을 쓸 수 있는지 먼저 확인해요." : "부서나 팀을 고르지 않아도 바로 진행할 수 있어요.") + '</p>' +
      (R.length ? '<p class="small"><b>이 과의 업무 대화</b> ' + R.map(function (x) { var g = adGoalOf(t, x.r); return '<a href="#book/' + esc(t.id) + "/wk/" + x.r.id + '">' + esc((g && g.level === "up" ? "상위" : "세부") + " · " + adRoomLabel(t, x.r)) + "</a>" + (x.has ? "" : ' <span class="muted">(저장 전)</span>'); }).join(" · ") + "</p>" : "") +
      '<details class="adrm-settings"><summary>업무 방식과 검수 기준</summary><div class="adrm-in">' +
      '<p class="small adrm-it"><b>이번 건 추천</b> ' + (c.it.kind ? esc(ADRV.INTENT_LABEL[c.it.kind]) + ' <span class="muted">· 근거 ' + esc(c.it.why) + " · 다음 검수 「" + esc(c.it.crit) + "」</span>" : '<span class="muted">' + esc(c.it.why) + "</span>") + "</p>" +
      (c.C.length ? '<label class="adrm-f"><span>출발 문장</span><select data-adrm-f="si">' + c.C.map(function (x, i) { return opt(i, ({ way: "반복 후보 · ", do: "이번 할 일 · ", learn: "배운 것 · " })[x.kind] + adCut(x.text, 60), i === c.si); }).join("") + "</select></label>"
        : '<p class="small muted">대화에서 고를 문장이 아직 없어요 — 과 이름 · 완료 기준으로만 추천해요.</p>') +
      '<label class="adrm-f"><span>개선할 업무 방식</span><input data-adrm-f="method" value="' + esc(c.method) + '" maxlength="200" autocomplete="off"></label>' +
      '<div class="adrm-2"><label class="adrm-f"><span>단계</span><select data-adrm-f="level">' + opt("up", "상위 — 전체 절차 · 순서 · 인계 · 최종 검수", c.level === "up") + opt("down", "세부 — 작업 하나의 입력 · 판정 · 출력", c.level === "down") + "</select></label>" +
      '<label class="adrm-f"><span>이번 건</span><select data-adrm-f="once">' + opt("1", "이번 수정만", c.once) + opt("0", "반복 개선(업무 방식)", !c.once) + "</select></label></div>" +
      '<label class="adrm-f"><span>다음 검수 기준</span><input data-adrm-f="crit" value="' + esc(c.crit) + '" maxlength="200" autocomplete="off"></label>' +
      '<p class="small muted">' + (r ? "왜: " + esc(rec.room && rec.room.id === r.id ? rec.why : "직접 고름") + " · " : esc(rec.why) + " · ") + "범위 " + esc(rec.scope) + " · 매체 " + esc(rec.medium) +
        (rec.goal ? " · 목표 " + esc(rec.goal) : "") + "</p></div></details>" +
      /* 이번 결과 검수 · 기존 스킬 보완 — 원래 과에서 바로. 같은 과에 업무방이 있으면 그 방 바로가기가 맨 앞 */
      '<div class="adrm-b adrm-here">' + (ex ? '<a class="btn primary" data-adrm-go="' + esc(ex.key) + '" href="#book/' + esc(t.id) + "/wk/" + ex.r.id + '">기존 업무방 대화 바로가기 →</a>' : "") +
        '<button type="button" class="btn' + (ex ? "" : " primary") + '" data-adrm-check="' + esc(t.id) + '">이번 결과 검수 — 이 과에서</button>' +
        (suggested ? '<button type="button" class="btn" data-adrm-skill="' + esc(t.id) + '">기존 스킬 보완 제안</button>' : "") + '</div>' +
      '<p class="small muted">검수 · 보완은 이 과 입력칸 쓰던 글 뒤에 붙이기만 해요' + (ex ? " · 바로가기는 그 방 대화와 초안을 그대로 열어요" : "") + " — 보내기 · 체크 · 승인 · 태스크 등록 · /log · 스킬 변경은 하지 않아요. 스킬 반영은 광고 승인과 별도로 /log에서 결정해요.</p>" +
      /* 다른 업무방 — 별도 산출물 · 독립 검수 기준일 때만. 접어 두어 위 길과 구분 */
      '<details class="adrm-sep" data-adrm-sep="' + esc(t.id) + '"' + (c.sep ? " open" : "") + '><summary class="small">다른 업무방 열기 — 별도 산출물 · 독립 검수 기준일 때만</summary><div class="adrm-in">' +
        '<label class="adrm-f"><span>방' + (rec.ambiguous ? " (후보 — 골라 주세요)" : "") + '</span><select data-adrm-f="room">' + (r ? "" : opt("", rec.ambiguous ? "고르기 전" : "추천 없음 — 직접 고르기", true)) + rooms.map(function (x) { return opt(x.id, x.label + " · 담당 " + ADRV.deptName(x) + " · " + x.stage, r && r.id === x.id); }).join("") + "</select></label>" +
        (same ? '<p class="small">같은 업무의 기존 과: <a href="#book/' + esc(same.id) + '" data-adrm-lesson="' + esc(t.id) + "|" + esc(same.id) + '">' + esc(same.id + " " + name(same)) + " — 그 과 대화에 이어 쓰기</a></p>" : "") +
        '<div class="adrm-b">' + (r ? '<button type="button" class="btn" data-adrm-open="' + esc(t.id) + "|" + r.id + '">' + (have ? "기존 방에서 이어 쓰기 →" : "새 업무 대화 열기 →") + "</button>" : "") + "</div>" +
        '<p class="small muted">누르면 그 대화로 바꾸고 한 줄을 쓰던 글 뒤에 붙이기만 해요 — 첫 말을 직접 보내기 전에는 아무것도 저장하지 않아요.</p></div></details></div></details>';
    return h;
  }
  /* 업무 대화 칸 설정 — 같은 공용 칸(WT) · 같은 모음(ad.talk) · 다른 열쇠 */
  function adRoomRules(t, r) {
    var chosen = adPicked(t, r);
    var g = adGoalOf(t, r) || {}, rec = ADRV.recommend(adRoomTask(t), g.src || ""), H = window.BRAINY_HOOK || {}, up = g.level === "up";
    return ["[광고 실습 — 과에서 연 업무 대화] 사용자는 광고 실습 앱 「" + t.id + " " + name(t) + "」 과에서 갈라져 연 업무 대화 「" + adRoomLabel(t, r) + "」에 있다(폰일 수 있음). 위치: #book/" + t.id + "/wk/" + r.id + " · 원래 과 대화 #book/" + t.id + " · 담당: " + ADRV.deptName(r) + (r.free ? " — 기존 6개 방에 없는 새 업무 방식을 설계하는 방이다. 사용자가 정한 이름 · 목표 범위 안에서만 절차 초안을 쓰고, 스킬 설치 · 등록 · 결재 · 전송은 하지 않는다" : "") + ". 이 대화는 등록된 태스크가 아니다 — 태스크 노트 · /log · 새 스킬 · 자동 실행을 만들지 않는다.",
      "- 이 대화의 목표(사용자가 고름): 개선할 업무 방식 「" + (g.method || r.label) + "」 · 단계 " + (up ? "상위 — 전체 절차 · 순서 · 단계 사이 인계 · 최종 검수를 본다" : "세부 — 작업 하나의 입력 · 판정 · 출력만 본다") + " · " + (g.once ? "이번 수정만(반복 방식으로 굳히지 않는다)" : "반복 개선 — 다음에도 쓰는 업무 방식으로 다듬는다") + (g.crit ? " · 다음 검수 기준 「" + g.crit + "」 — 답마다 이 기준에 맞는지 먼저 대조한다" : ""),
      "- 담당 부서(보조): " + ADRV.deptName(r) + " · " + r.stage + ". 보완 후보 스킬: " + (chosen ? chosen.team.label + " · " + chosen.label : ADRV.skillName(ADRV.skillFor(r.id, ""))) + " — 후보일 뿐이다. 맥에 있는지 · 내용을 확인하기 전에는 있는 스킬처럼 말하지 않고, 스킬 파일을 바꾸거나 설치하지 않는다. 보완을 말할 때는 대상 · 범위(이번 변경만 · " + rec.scope + ") · 근거 · 기존 지침과 겹침 · 검수 방법 · 새 자료로 다시 시험할 것을 제안으로만 쓴다.",
      "- 출처: 과 " + t.id + " 대화" + (g.src ? "의 문장 「" + g.src + "」" : "") + ". 범위: " + rec.scope + " · 매체: " + rec.medium + ". 과 대화 원문을 다른 방에 옮기지 않는다 — 필요한 근거만 이 방 첫 말에 있다.",
      "- 광고 계정 변경 · 승인 블록(```approve)은 이 방에서 쓰지 않는다. 바꿀 것이 생기면 report decide 로 「원래 과 대화에서 승인 요청하기」를 묻고 멈춘다. 문자 · 메일 · 게시 · 업로드 · 결제도 하지 않는다.",
      up ? "- 상위 방이다: 세부 방에서 보완한 것이 오면 전체 절차에 넣어 순서 · 인계 · 최종 검수를 다시 검증하고 결과를 보고한다." : "- 세부 방이다: 이 작업이 끝나면 「상위 절차에 넣어 다시 검증할까요?」를 decide 로 묻는다(사용자가 ↑ 상위로 재검증을 누른다).",
      "- 만든 것은 볼트 「" + adPath(t) + "/」에 둔다. 글은 이 폴더 바로 아래 「업무 " + r.label + " - 이름.md」로 두고 review.file에는 앞말까지 포함한 파일 이름을 쓴다. 사진·영상·PDF는 「업무 " + r.label + "/」 안에 둔다. 과의 완료 기준 체크 · 과정.md · 보고서.md 는 바꾸지 않는다.",
      "- 답은 한국어 해요체로 짧게. 일을 했거나 정할 것 · 검토할 파일이 있으면 맨 끝에 아래 블록을 붙인다.\n```report\n{\"say\":\"한 줄\",\"done\":[],\"review\":[{\"file\":\"파일 이름\",\"look\":\"볼 것\"}],\"ways\":[{\"go\":\"요청한 결과물을 완성하거나 문제를 해결할 방법\",\"gain\":\"무엇이 풀리나\"}],\"next\":\"\",\"decide\":[{\"q\":\"정할 것\",\"pick\":[\"고를 것\"]}]}\n```\n정할 것 · 검토할 것은 앱 첫 화면 「내 검수」에 오른다.",
      adWorkLog.capture, TTR.SOLVE.join("\n"), TALK_WAYS.rule, "- [이 방] 승인이 필요한 일은 위 규칙의 승인 블록 대신 decide 로 「원래 과 대화에서 승인 요청하기」를 묻는다.",
      H.ctx ? H.ctx() : ""].filter(Boolean).join("\n");
  }
  function adRoomDeco(text, last, t, r) {   // 승인 블록이 와도 단추 없이 — 원래 과로 안내
    if (!TTR.wait(text)) return text ? adRich(text, t, r) : null;
    var m = TTR.APV.exec(text);
    return adRich(text.slice(0, m.index).trim(), t, r) + '<div class="ad-ok rm-no" role="note"><p class="h">⚠ 광고 변경 요청 — 이 방에서는 승인하지 않아요</p><p class="small">승인과 광고 계정 변경은 원래 과 대화에서만 해요.</p><div class="b"><a class="btn" href="#book/' + esc(t.id) + '">← ' + esc(t.id) + " 과 대화로</a></div></div>";
  }
  function adRoomSide(t, r) {
    var g = adGoalOf(t, r) || {}, k = ADRV.key(t.id, r.id), d = adRoomTalk(k), has = !!(d && (d.turns || []).length);
    var opt = function (v, l, on) { return '<option value="' + v + '"' + (on ? " selected" : "") + ">" + esc(l) + "</option>"; };
    return '<div class="adrm-side" data-adrm-room="' + esc(k) + '"><h3>🧭 ' + esc(r.label) + ' <span class="pill plain">업무 대화 · 등록된 태스크 아님</span></h3>' +
      '<p class="small">출처: <a href="#book/' + esc(t.id) + '">' + esc(t.id + " " + name(t)) + "</a> 과" + (g.src ? " · 「" + esc(adCut(g.src, 80)) + "」" : "") + "<br>담당(보조): " + esc(ADRV.deptName(r)) + " · " + esc(r.stage) +
        "<br>결과: 과 결과 폴더 · 「업무 " + esc(r.label) + "」로 시작하는 파일과 폴더<br>상태: " + (has ? "대화 있음" : "아직 저장 전 — 첫 말을 보내면 생겨요") + "</p>" +
      (r.free ? '<label class="adrm-f"><span>방 이름(직접)</span><input data-adrm-g="name" value="' + esc(g.name || "") + '" maxlength="30" autocomplete="off" placeholder="예: 새 점검 순서"></label>' : "") +
      '<label class="adrm-f"><span>개선할 업무 방식</span><input data-adrm-g="method" value="' + esc(g.method || "") + '" maxlength="200" autocomplete="off"></label>' +
      '<label class="adrm-f"><span>단계</span><select data-adrm-g="level">' + opt("up", "상위 — 전체 절차", g.level === "up") + opt("down", "세부 — 작업 하나", g.level !== "up") + "</select></label>" +
      '<label class="adrm-f"><span>이번 건</span><select data-adrm-g="once">' + opt("1", "이번 수정만", !!g.once) + opt("0", "반복 개선", !g.once) + "</select></label>" +
      '<label class="adrm-f"><span>다음 검수 기준</span><input data-adrm-g="crit" value="' + esc(g.crit || "") + '" maxlength="200" autocomplete="off"></label>' +
      '<p class="small muted">고친 목표는 이 기기에만 두고 다음에 보내는 말부터 Brainy 규칙에 들어가요.</p>' +
      '<div class="adrm-b">' + (g.level === "up" ? "" : '<button type="button" class="btn" data-adrm-up="' + esc(t.id) + "|" + r.id + '">↑ 상위로 재검증</button>') +
        '<button type="button" class="btn" data-adrm-check="' + esc(t.id) + "|" + r.id + '">이번 결과 검수</button><button type="button" class="btn" data-adrm-skill="' + esc(t.id) + "|" + r.id + '">' + (adPicked(t, r)?.fresh ? "새 스킬 초안 요청" : "기존 스킬 보완 제안") + '</button>' +
        '<a class="btn" href="#book/' + esc(t.id) + '">← 실습 과 대화</a></div>' +
      '<p class="small muted">검수 · 보완 제안은 이 방 초안 뒤에 붙이기만 해요(같은 일 키 ' + esc(k) + ") — 새 방 · 보내기 · 스킬 바꾸기 없음.</p></div>";
  }
  function adRoomCfg(t, r) {
    var k = ADRV.key(t.id, r.id);
    return { cls: "panel", title: r.label, who: function () { return "Brainy"; }, rules: function () { askId = t.id; return adRoomRules(t, r); },
      head: function () { var g = adGoalOf(t, r) || {}; return '<span class="wt-k">🧭 업무 대화 · <a href="#book/' + esc(t.id) + '">← ' + esc(t.id) + " 과</a></span><b class=\"wt-t\">" + esc((g.level === "up" ? "상위 · " : "세부 · ") + adRoomLabel(t, r)) + '</b><span class="pill plain">담당 ' + esc(ADRV.deptName(r)) + "</span>"; },
      ...practiceTalk, steps: false,
      deco: function (tx, last) { return adRoomDeco(tx, last, t, r); }, wait: function () { return false; }, expect: function () { return "답 끝에 바로 갈 길 · 볼 것 · 정할 것 카드가 와요 — 과 체크는 바뀌지 않아요"; }, tool: adToolName,
      prog: function () { return adRoomSide(t, r); }, extra: function () { return ""; },
      folder: adPath(t) + "/", reportHint: "「업무 " + r.label + "」로 시작하는 파일과 폴더를 봐요",
      chips: function () { return [["지금 어디까지?", "이 업무 대화 지금 어디까지 왔고 무엇이 남았는지 3줄로 알려 줘.", "", false]]; },
      sideName: "진행",
      turnLog: adWorkLog.turn,
      made: function () { return adMedia(t, r); },
      hello: "<p><b>" + esc(t.id) + " 과에서 연 업무 대화예요 — 등록된 태스크가 아니에요.</b></p><p>첫 말을 보내기 전에는 아무것도 저장되지 않아요. 승인 · 광고 변경은 원래 과 대화에서만 해요. 정할 것 · 볼 것이 오면 첫 화면 「내 검수」에 떠요.</p>",
      foot: "업무 대화 · 열쇠 " + k + " · 원래 과로는 위 「대화」에서 바꿔요." };
  }

  /* ---------- 내 검수 목록 ---------- */
  function adRvList() {
    var L = [];
    TASKS.forEach(function (t) {
      if (t.archived) return;
      var hold = stateOf(t.id) === "보류";
      var c = ADRV.classify(adSt(t), { seen: SEENS[t.id], hold: hold, report: WM.report(adMedia(t)) });
      if (c) L.push(Object.assign(c, { key: t.id, t: t, href: "#book/" + t.id + "/review", title: t.id + " " + name(t), area: "실습 · 공통" }));
      ADRV.ROOMS.forEach(function (r) {
        var k = ADRV.key(t.id, r.id), d = k && adRoomTalk(k); if (!d || !(d.turns || []).length) return;
        var s = WT.state(d, null), apx = !!(s.ai && !s.ai.wait && !s.ai.err && TTR.wait(s.ai.content || "")), g = adGoalOf(t, r) || {};
        var c2 = ADRV.classify(s, { seen: SEENS[k], hold: hold, roomAp: apx && (s.k === "done" || s.k === "mine") });
        if (c2) L.push(Object.assign(c2, { key: k, t: t, r: r, href: "#book/" + t.id + "/wk/" + r.id + "/review", title: t.id + " · " + r.label + " 업무 대화", area: (g.level === "up" ? "상위" : "세부") + " · " + r.label + " · " + ADRV.deptName(r) }));
      });
    });
    return ADRV.sort(L);
  }
  var RVK = { ap: ["실제 승인", "승인 카드 열기 →"], dec: ["질문", "질문 보기 →"], rv: ["미확인 결과", "결과 보기 →"], todo: ["할 것", "할 것 보기 →"] };
  function rvK(x) { return RVK[x.todo ? "todo" : x.kind]; }
  function adRvWhy(x) {
    if (x.kind === "ap") { var s = adSt(x.t), m = TTR.APV.exec((s.ai && s.ai.content) || ""), n = m ? m[1].split("\n").filter(function (l) { return l.trim() && !/^제목\s*[:：]/.test(l.trim()); }).length : 0;
      return "광고 계정을 바꾸는 요청이라 내가 「승인」을 눌러야만 바뀌어요" + (n ? " · 바꿀 줄 " + n + "개" : ""); }
    if (x.todo) return "막힌 것을 풀려면 내가 할 것 — 「" + adCut(x.q[0], 60) + "」" + (x.q.length > 1 ? " 외 " + (x.q.length - 1) + "개" : "");
    if (x.kind === "dec") return "Brainy가 내 판단을 기다려요 — 「" + adCut(x.q[0], 60) + "」" + (x.q.length > 1 ? " 외 " + (x.q.length - 1) + "개" : "");
    var f = x.files[0] || {}; return "아직 안 본 결과 — 「" + adCut(String(f.file).split("/").pop(), 40) + "」" + (f.look ? ": " + adCut(f.look, 60) : "") + (x.files.length > 1 ? " 외 " + (x.files.length - 1) + "개" : "");
  }
  function adRvPanel(stops) {
    var st = (stops || []).length ? '<details class="adrv-stop"><summary class="small muted">멈춘 대화 ' + stops.length + "개 — 검수 아님 · 이어서 맡길지 정하기</summary>" + stops.map(function (x) { return x.h; }).join("") + "</details>" : "";
    if (!adRvReady) return '<section class="adrv0" id="ad-review" aria-label="내 검수"><p class="small muted"><b>✋ 내 검수</b> 대화를 불러오는 중이에요…</p>' + st + "</section>";
    var L = adRvList();
    if (!L.length) return '<section class="adrv0" id="ad-review" aria-label="내 검수"><p class="small muted"><b>✋ 내 검수</b> 지금 내가 볼 대화가 없어요. 승인 · 질문 · 안 본 결과가 생기면 여기 맨 위에 떠요.</p>' + st + "</section>";
    return '<section class="panel adrv on" id="ad-review" aria-labelledby="ad-rv-h"><h2 id="ad-rv-h" tabindex="-1">✋ 내 검수 · ' + L.length + '</h2><p class="small muted">한 대화에 한 건 — 누르면 그 대화의 그 자리가 열려요. 여는 것만으로는 아무것도 보내거나 체크하지 않아요.</p><ol class="adrv-l">' +
      L.map(function (x) { var k = rvK(x); return '<li class="rvi" data-rvkey="' + esc(x.key) + '"><p class="rvh"><span class="rvk ' + x.kind + '">' + k[0] + "</span> <b>" + esc(x.title) + '</b> <span class="small muted">' + esc(x.area) + (x.at ? " · " + esc(WM.at(x.at)) : "") + "</span></p>" +
        '<p class="rvw small">' + esc(adRvWhy(x)) + '</p><a class="btn' + (x.kind === "ap" ? " primary" : "") + '" href="' + esc(x.href) + '">' + k[1] + "</a></li>"; }).join("") + "</ol>" + st + "</section>";
  }

  /* ---------- 과 화면 위 띠 — 지금 검수 · 대화 전환 ---------- */
  function adRvCur() { var t = taskBy(ui.lesson); if (!t) return ""; return ui.wk ? ADRV.key(t.id, ui.wk) : t.id; }
  function adRvBar() {
    var B = $("ad-rvbar"); if (!B) return;
    var h = "";
    if (view() === "book" && ui.lesson && ui.lesson !== "memo" && !ui.text) {
      var t = PLAN ? taskBy(ui.lesson) : null, r = ui.wk ? ADRV.room(ui.wk) : null;
      if (!PLAN) h = (ui.rv || ui.wk) ? '<p class="small muted">과 목록을 불러오는 중이에요…</p>' : "";
      else if (!t) h = (ui.rv || ui.wk) ? '<p class="small warn">「' + esc(ui.lesson) + '」 과를 찾지 못했어요. <a href="#review">내 검수 목록으로</a></p>' : "";
      else {
        if (ui.wk && !r) h += '<p class="small warn">없는 업무 대화 주소예요 — ' + esc(t.id) + ' 과 대화를 보여요.</p>';
        if (ui.rv) {
          var L = adRvList(), cur = adRvCur(), i = -1; L.forEach(function (x, k) { if (x.key === cur) i = k; });
          var me = L[i], nx = ADRV.next(L, cur);
          var acts = (me && me.kind === "rv" ? '<button type="button" class="btn" data-rvseen="' + esc(cur) + '">봤어요 ✓</button>' : "") + (nx ? '<a class="btn" href="' + esc(nx.href) + '">다음 검수 →</a>' : "") + '<a class="btn" href="#review">목록</a>';
          h += '<div class="rvbar-top"><p class="rvbar-h">' + (!adRvReady ? "✋ 내 검수 — 대화를 불러오는 중이에요…" : me ? '✋ 내 검수 ' + (i + 1) + "/" + L.length + ' · <span class="rvk ' + me.kind + '">' + rvK(me)[0] + "</span> " + esc(adRvWhy(me))
            : "✋ 이 대화에는 지금 내 검수가 없어요 — 이미 답했거나 다른 기기에서 처리했어요" + (L.length ? " · 남은 검수 " + L.length + "개" : "")) + '</p><div class="rvbar-a">' + acts + "</div></div>";
          if (me && me.files.length) {
            var media = adMedia(t, r);
            var previews = me.files.map(function (f) {
              var file = String(f.file).normalize("NFC"), name = file.split("/").pop();
              var matches = media.filter(function (m) { return String(m.p).normalize("NFC").split("/").pop() === name; });
              var card = matches.length === 1 ? WM.cards(matches, "adrv|" + cur, 1, media)
                : "<b>「" + esc(name) + "」</b> · " + (matches.length ? "같은 이름의 파일이 여럿이에요" : "미리보기 준비 중");
              return "<li>" + card + (f.look ? "<p>" + esc(f.look) + "</p>" : "") + "</li>";
            }).join("");
            h += '<details class="rvbar-files"' + (me.kind === "rv" ? " open" : "") + '><summary>결과 열기 · ' + me.files.length + '</summary><ul class="rvbar-f small">' + previews + "</ul></details>";
          }
        }
        var R = adRoomsOf(t);
        if (R.length || r) {
          var o = function (v, l, on) { return '<option value="' + esc(v) + '"' + (on ? " selected" : "") + ">" + esc(l) + "</option>"; };
          h += '<label class="rvbar-sw"><span>대화</span><select data-adrm-switch="' + esc(t.id) + '">' + o("", "실습 · 공통 — " + t.id + " 과 대화", !r) +
            R.map(function (x) { var g = adGoalOf(t, x.r); return o(x.r.id, (g && g.level === "up" ? "상위" : "세부") + " · " + x.r.label + " · " + ADRV.deptName(x.r) + (x.has ? "" : " (저장 전)"), r && r.id === x.r.id); }).join("") + "</select></label>" +
            (r ? '<span class="small muted">업무 대화 · 등록된 태스크 아님</span>' : "");
        }
      }
    }
    B.hidden = !h; if (B._h !== h) { B.innerHTML = h; B._h = h; }
  }
  /* 고른 검수의 자리로 — 대화를 다 받은 뒤 마지막 답 안의 승인 카드 · 질문 · 검토할 것으로 칸 안에서만 내린다(보내기 · 체크 없음) */
  var rvFocusRun = 0;
  function adRvFocus() {
    var run = ++rvFocusRun, n = 0, key = adRvCur();
    if (!key) return;
    (function tick() {
      if (run !== rvFocusRun || !ui.rv) return;
      var m = $("wt-msgs"), it = adRvList().filter(function (x) { return x.key === key; })[0];
      if (WT.cur() === key && m && m.querySelector(".tm.ai") && adRvReady) {
        var A = m.querySelectorAll(".tm.ai"), a = A[A.length - 1], el = null;
        if (it && it.kind === "ap") el = a.querySelector(".ad-ok");
        else if (it && it.kind === "dec") el = a.querySelector(".rm-no, .practice-question.work, .wr.nx, .wt-cho");
        else if (it) el = Array.prototype.filter.call(a.querySelectorAll(".wr"), function (w) { return /검토할 것/.test(w.textContent); })[0] || a.querySelector(".wt-made, .fcs");
        el = el || a;
        var W = $("wt"); if (W && W.dataset.tab !== "chat") { W.dataset.tab = "chat"; WT.paint(); }
        setTimeout(function () {
          if (run !== rvFocusRun) return;
          m.scrollTop += el.getBoundingClientRect().top - m.getBoundingClientRect().top - 8; m._pin = false;
          document.querySelectorAll(".rv-focus").forEach(function (x) { x.classList.remove("rv-focus"); }); el.classList.add("rv-focus");
          var top = W ? W.getBoundingClientRect().top : 0; if (top < 0 || top > innerHeight * 0.5) W.scrollIntoView({ block: "start" });
        }, 120);
        return;
      }
      if (++n < 60) setTimeout(tick, 120);
    })();
  }
  /* ---------- 누름 ---------- */
  function adGoalSet(t, f, v) { var G = GOAL[t.id] = GOAL[t.id] || {}; if (f === "si") { G.si = +v; delete G.method; delete G.level; delete G.once; delete G.room; } else if (f === "once") G.once = v === "1"; else G[f] = v; if (f === "room") G.sep = true; }
  document.addEventListener("change", function (e) {
    var f = e.target.closest && e.target.closest("[data-adrm-f]");
    if (f) { var box = f.closest("[data-adrm]"), t = box && taskBy(box.getAttribute("data-adrm")); if (t) { adGoalSet(t, f.getAttribute("data-adrm-f"), f.value); CARDOPEN[t.id] = true; WT.paint(); } return; }
    var g = e.target.closest && e.target.closest("[data-adrm-g]");
    if (g) { var sd = g.closest("[data-adrm-room]"), k = sd && sd.getAttribute("data-adrm-room"), p = ADRV.parseKey(k), t2 = p && taskBy(p.lesson); if (!t2) return;
      var cur = adGoalOf(t2, ADRV.room(p.room)) || {}, fld = g.getAttribute("data-adrm-g"); cur[fld] = fld === "once" ? g.value === "1" : fld === "name" ? ADRV.roomName(g.value) : g.value; if (!cur.method) cur.method = ADRV.room(p.room).label; adGoalStore(k, cur); WT.paint(); adRvBar(); return; }
    var sw = e.target.closest && e.target.closest("[data-adrm-switch]");
    if (sw) { var id = sw.getAttribute("data-adrm-switch"); location.hash = "#book/" + id + (sw.value ? "/wk/" + sw.value : ""); }
  });
  document.addEventListener("toggle", function (e) { var d = e.target; if (!d || !d.matches) return; if (d.matches("details.adrm")) CARDOPEN[d.getAttribute("data-adrm")] = d.open;
    else if (d.matches("details.adrm-sep")) { var id = d.getAttribute("data-adrm-sep"); (GOAL[id] = GOAL[id] || {}).sep = d.open; } }, true);
  /* 같은 일 키에 같은 줄은 한 번만 — 쓰던 초안 뒤에만 붙이고 보내지 않는다 */
  function adFillOnce(k, kind, line) {
    // WT.fill은 입력칸에 남은 글과 대조한다. 전송·삭제한 뒤에는 같은 검수를 다시 요청할 수 있다.
    WT.fill(k, line, { send: false, append: true });
  }
  function adRoomGo(t, rid, line, sig) {
    var k = ADRV.key(t.id, rid); if (!k) { adToast("이 과 번호로는 업무 대화를 열 수 없어요."); return; }
    OPENED[k] = true; sig = sig || line;   // sig: 이름 · 문구가 달라도 같은 제안(출처 문장 · 방식 · 기준 · 단계)이면 한 번만
    if (line && LASTLINE[k] !== sig) { LASTLINE[k] = sig; WT.fill(k, line, { append: true }); }   // 같은 제안을 두 번 붙이지 않는다 — 쓰던 초안은 그대로
    else if (line) adToast("같은 제안은 이미 붙였어요 — 그 방에서 이어 써요.");   // 그 방 칸이 붙을 때 쓰던 글 뒤에 — 보내지 않는다
    location.hash = "#book/" + t.id + "/wk/" + rid;
  }
  document.addEventListener("click", function (e) {
    var tp = e.target.closest("[data-adrm-top]");
    if (tp) { var tid = tp.getAttribute("data-adrm-top"); CARDOPEN[tid] = true; WT.paint();
      setTimeout(function () { var d = document.querySelector('details.adrm[data-adrm="' + tid + '"]'); if (!d) return; d.open = true; d.scrollIntoView({ block: "nearest" }); var f = d.querySelector(".adrm-here .btn"); if (f) f.focus({ preventScroll: true }); }, 0); return; }
    var o = e.target.closest("[data-adrm-open]");
    if (o) { var p = o.getAttribute("data-adrm-open").split("|"), t = taskBy(p[0]); if (!t) return; var c = adCard(t);
      if (!adGoalStore(ADRV.key(t.id, p[1]))) adGoalStore(ADRV.key(t.id, p[1]), { level: c.level, method: c.method, once: c.once, crit: c.crit, src: c.st });
      adRoomGo(t, p[1], adRoomLine(t, c), [c.st, c.method, c.crit, c.level, c.once].join("|")); return; }
    var sk = e.target.closest("[data-adrm-skill]");
    var ck = !sk && e.target.closest("[data-adrm-check]"), hb = sk || ck;
    if (hb) {   // 과 카드: 이 과 입력칸 · 업무방 옆칸: 그 방 입력칸(같은 일 키) — 쓰던 초안 뒤에만
      var hp = hb.getAttribute(sk ? "data-adrm-skill" : "data-adrm-check").split("|"), t3 = taskBy(hp[0]), r3 = hp[1] ? ADRV.room(hp[1]) : null; if (!t3 || (hp[1] && !r3)) return;
      var k3 = r3 ? ADRV.key(t3.id, r3.id) : t3.id, c3 = r3 ? adRoomCardOf(t3, r3) : adCard(t3);
      adFillOnce(k3, sk ? "skill" : "check", sk ? adSkillLine(t3, c3, r3) : adCheckLine(t3, c3, r3)); return; }
    var ls = e.target.closest("[data-adrm-lesson]");
    if (ls) { e.preventDefault(); var q = ls.getAttribute("data-adrm-lesson").split("|"), from = taskBy(q[0]), to = taskBy(q[1]); if (!from || !to) return; var cc = adCard(from);
      WT.fill(to.id, "[" + from.id + " 과에서 이어 옴] 개선할 업무 방식: 「" + adCut(cc.method, 120) + "」 · " + (cc.once ? "이번 수정만" : "반복 개선") + (cc.crit ? " · 다음 검수 기준: 「" + adCut(cc.crit, 100) + "」" : "") + " — 이 과에서 이어서 정리해 줘.", { send: false, append: true });
      location.hash = "#book/" + to.id; return; }
    var up = e.target.closest("[data-adrm-up]");
    if (up) { var u = up.getAttribute("data-adrm-up").split("|"), t4 = taskBy(u[0]), r4 = ADRV.room(u[1]); if (!t4 || !r4) return; var g4 = adGoalOf(t4, r4) || {};
      var line = "[상위 절차 재검증] 세부 「" + adCut(g4.method || r4.label, 100) + "」(" + r4.label + ") 보완 결과를 전체 절차(순서 · 단계 사이 인계 · 최종 검수)에 넣어 다시 검증해 줘" + (g4.crit ? " · 기준: 「" + adCut(g4.crit, 100) + "」" : "") + ".";
      var top = adRoomsOf(t4).filter(function (x) { var g = adGoalOf(t4, x.r); return x.r.id !== r4.id && g && g.level === "up"; })[0];
      if (top) adRoomGo(t4, top.r.id, line); else { WT.fill(t4.id, line, { send: false, append: true }); location.hash = "#book/" + t4.id; }
      return; }
    var sn = e.target.closest("[data-rvseen]");
    if (sn) { adSeen(sn.getAttribute("data-rvseen")); adRvBar(); return; }
  });
