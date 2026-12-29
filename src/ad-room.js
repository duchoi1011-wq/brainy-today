/* ---------- 광고 실습 · 내 검수와 추천 업무방 계산
   화면을 모르는 순수 계산만 — ad-review.js(화면)가 부르고, node 시험(tests/ad/review.cjs)이 require 로 부른다.
   · 방(ROOMS): 광고 실습 과에서 갈라져 여는 업무 대화의 종류 · 담당 부서 · 관련 기존 스킬 후보. 스킬 이름은 「후보」일 뿐 — 설치 · 내용은 맥에서 확인 전(단정 금지).
   · 방 대화 문서 열쇠: wk-<과>-<방> — 글자 · 숫자 · 「-」만(「/」 · 「_」로 시작하는 예약 이름 없음 → WT docPath 가 다른 경로로 읽지 않는다). 과 하나 · 방 종류 하나에 대화 하나.
   · 검수 판정(classify): 실제 승인(ap) › 질문(dec) › 미확인 결과(rv). 진행 중 · 일반 완료 · 보류 · 단순 중단 · 이미 답한 질문은 검수가 아니다. ---------- */
(function (root) {
  "use strict";
  var DEPT = { practice: "실습 · 공통", mk: "마케팅팀", sales: "영업팀", dev: "개발팀" };
  var SKILL = {
    "course-practice": "실습 절차", "learn-log": "학습 기록", "marketing-campaign": "캠페인 기획"
  };
  /* 단계 — 실습(공통) 다음에 어느 부서 대화로 넘기나. words 는 과 이름 · 완료 기준 · 고른 문장에서 찾는 말(사업 · 브랜드 이름은 넣지 않는다) */
  var ROOMS = [
    { id: "acct", label: "광고 계정 준비", dept: "mk", stage: "광고 운영", skill: "course-practice", words: ["광고 계정", "계정", "비즈니스 관리자", "권한", "결제 수단", "광고 관리자", "가입", "사업자 인증"] },
    { id: "conv", label: "전환 측정", dept: "dev", stage: "측정 시스템 구현", skill: "course-practice", words: ["전환", "픽셀", "태그", "추적", "측정", "애널리틱스", "GA4", "전환 스크립트", "이벤트 설정"] },
    { id: "lead", label: "문의 기록", dept: "sales", stage: "문의 대응", skill: "course-practice", words: ["문의", "상담", "리드", "계약", "고객 기록", "기록표", "CRM", "예약"] },
    { id: "camp", label: "매체별 캠페인", dept: "mk", stage: "광고 운영", skill: "marketing-campaign", words: ["캠페인", "광고 그룹", "광고그룹", "광고 세트", "키워드", "소재", "입찰", "타깃", "타겟", "집행"] },
    { id: "perf", label: "성과 판정", dept: "mk", stage: "광고 운영", skill: "marketing-campaign", words: ["성과", "판정", "ROAS", "CPA", "CPC", "손익", "전환율", "결과당", "효율", "끄기"] },
    { id: "week", label: "주간 검토", dept: "mk", stage: "광고 운영", skill: "marketing-campaign", words: ["주간", "매주", "통합 리뷰", "리뷰", "회고"] },
    /* 6개 방 밖의 새 업무 방식 — 말로 추천하지 않고(words 없음) 직접 고를 때만. 이름 · 목표는 사용자가 정한다(name 함수로 좁힘). 설치 · 등록 · 결재 없음 */
    { id: "new", label: "새 업무 방식 설계", dept: "practice", stage: "업무 방식 설계", skill: "course-practice", words: [], free: true }
  ];
  function nfc(s) { s = String(s == null ? "" : s); return s.normalize ? s.normalize("NFC") : s; }
  function low(s) { return nfc(s).toLowerCase().replace(/\s+/g, " "); }
  function room(id) { return ROOMS.filter(function (r) { return r.id === id; })[0] || null; }
  function deptName(r) { return r ? DEPT[r.dept] || "" : DEPT.practice; }
  function skillName(id) { return SKILL[id] ? id + "(" + SKILL[id] + ")" : ""; }

  /* 방 대화 열쇠 — 과 번호가 안전한 글자일 때만. 아니면 "" (방을 열지 않는다) */
  var LESSON_OK = /^[A-Za-z0-9]{1,6}(?:-[A-Za-z0-9]{1,4})?$/;
  function key(lesson, roomId) {
    lesson = String(lesson || ""); if (!LESSON_OK.test(lesson) || !room(roomId)) return "";
    return "wk-" + lesson + "-" + roomId;
  }
  function parseKey(k) {
    var m = /^wk-(.+)-([a-z]{3,5})$/.exec(String(k || "")); if (!m || !LESSON_OK.test(m[1]) || !room(m[2])) return null;
    return { lesson: m[1], room: m[2] };
  }

  /* 과 하나에 맞는 방 — t { name, crit[글], recurring, channel(매체 짧은 이름 · 공통이면 "") , products[{name, goal, metric}] }, src 고른 문장.
     점수: 과 이름 3 · 고른 문장 2 · 완료 기준 1 (말마다 한 번) · 매주 되풀이 과는 주간 검토 +2. 가장 높은 방이 2점 미만이면 단정하지 않는다(room null).
     첫째 둘째가 같으면 ambiguous — 화면은 둘을 고르게만 하고 하나로 정하지 않는다 */
  function recommend(t, src) {
    t = t || {};
    var F = [[low(t.name), 3], [low(src), 2], [low((t.crit || []).join(" ")), 1]];
    var S = ROOMS.map(function (r, i) {
      var sc = 0, hits = [];
      r.words.forEach(function (w) { var lw = low(w); F.forEach(function (f) { if (f[0] && f[0].indexOf(lw) >= 0) { sc += f[1]; if (hits.indexOf(w) < 0) hits.push(w); } }); });
      if (r.id === "week" && t.recurring) { sc += 2; hits.push("매주 되풀이 과"); }
      return { r: r, sc: sc, hits: hits, i: i };
    }).sort(function (a, b) { return b.sc - a.sc || a.i - b.i; });
    var top = S[0], P = (t.products || []).filter(function (p) { return p && p.name; });
    var biz = P.length === 1 ? P[0] : null;
    var out = { room: null, ambiguous: false, tied: [], hits: [], why: "", business: biz ? biz.name : "", goal: biz ? biz.goal || "" : "", metric: biz ? biz.metric || "" : "",
      scope: biz ? "사업 「" + biz.name + "」 한정" : P.length > 1 ? "여러 사업 공통" : "공통", medium: t.channel || "공통" };
    if (!top || top.sc < 2) { out.why = "과 이름 · 완료 기준 · 고른 문장에 업무를 가를 말이 없어요"; return out; }
    var tied = S.filter(function (x) { return x.sc === top.sc; });
    if (tied.length > 1) { out.ambiguous = true; out.tied = tied.slice(0, 3).map(function (x) { return x.r.id; }); out.why = "「" + tied.slice(0, 3).map(function (x) { return x.r.label; }).join("」 · 「") + "」 단서가 같아요 — 하나로 정하지 않았어요"; return out; }
    out.room = top.r; out.hits = top.hits.slice(0, 4); out.why = "「" + out.hits.join("」 「") + "」"; return out;
  }
  /* 기존 스킬 보완 후보 — 배운 것 문장이면 학습 기록, 캠페인 · 성과 · 주간이면 캠페인 기획, 그 밖은 실습 절차 */
  function skillFor(roomId, srcKind) { if (srcKind === "learn") return "learn-log"; var r = room(roomId); return r ? r.skill : "course-practice"; }

  /* 검수 판정 — s: WT.state 결과 · o { seen 본 시각, hold 보류인가, report 새 보고서 {at} 또는 null, roomAp 방 답에 승인 블록(방에서는 승인 금지 — 원래 과로) }
     반환 null(검수 아님) 또는 { kind ap|dec|rv, at, n 같이 있는 볼 것 수, q 질문들, files [{file, look}] } */
  function toDate(v) { if (!v) return null; var d = new Date(typeof v === "number" ? v : String(v)); return isNaN(d) ? null : d; }
  function classify(s, o) {
    o = o || {}; if (!s || o.hold || s.k === "run") return null;   // 보류 · 진행 중은 검수가 아니다
    var talk = s.k === "mine" || s.k === "done";   // 대화 없음 · 단순 중단(맥에 안 닿음 · 오류 · 내가 멈춤)은 승인 · 질문 · 대화 속 결과를 올리지 않는다(결과 폴더의 새 보고서만)
    var at = talk && s.ai && s.ai.at || "", seen = toDate(o.seen), aiD = toDate(at);
    var fresh = !seen || (aiD && aiD > seen);
    var rv = talk && fresh ? (s.rv || []).map(function (v) { return { file: String(v.file || ""), look: String(v.look || "") }; }).filter(function (v) { return v.file; }) : [];
    var rep = o.report, repD = rep && toDate(rep.at), fromRep = false;
    if (rep && repD && (!seen || repD > seen) && !rv.some(function (v) { return /보고서/.test(v.file); })) { rv.push({ file: String(rep.p || "보고서.md").split("/").pop(), look: "과를 끝낸 보고서 — 완료 기준 대조와 바꾼 광고 설정을 봐요", report: true }); fromRep = rv.length === 1; }
    var dec = talk ? (s.dec || []).map(function (d) { return String(d.q || ""); }).filter(Boolean) : [];
    if (talk && s.k === "mine" && s.ap) return { kind: "ap", at: at, q: dec, files: rv };
    if (talk && o.roomAp) return { kind: "dec", at: at, q: ["광고 변경 요청이 왔어요 — 승인은 원래 과 대화에서만 해요"].concat(dec), files: rv, roomAp: true };
    if (talk && s.k === "mine" && dec.length) return Object.assign({ kind: "dec", at: at, q: dec, files: rv }, s.dec[0].do ? { todo: true } : {});   // todo: 판단이 아니라 직접 할 것(막힌 것 카드 · 2026-12-29)
    if (rv.length) return { kind: "rv", at: fromRep ? String(rep.at) : at, q: [], files: rv };
    return null;   // 일반 완료 · 이미 답한 질문(마지막 내 말 뒤 새 결정 없음)
  }
  var ORDER = { ap: 0, dec: 1, rv: 2 };
  /* 한 대화 한 건 — 같은 열쇠는 하나만(늦게 온 같은 대화가 두 번 오면 앞의 것). 승인 › 질문 › 결과, 같은 칸 안에서는 새것 먼저 */
  function sort(items) {
    var seen = {}, out = [];
    (items || []).forEach(function (x) { if (!x || !x.key || seen[x.key]) return; seen[x.key] = 1; out.push(x); });
    return out.sort(function (a, b) { return ORDER[a.kind] - ORDER[b.kind] || String(b.at).localeCompare(String(a.at)); });
  }
  /* 다음 검수 — 지금 것 뒤, 없으면 맨 앞(지금 것 빼고) */
  function next(items, key) {
    var i = -1; (items || []).forEach(function (x, k) { if (x.key === key) i = k; });
    var L = (items || []).filter(function (x) { return x.key !== key; }); if (!L.length) return null;
    return i >= 0 && items[i + 1] ? items[i + 1] : L[0];
  }
  /* 직접 정한 방 이름 — 글자 · 숫자 · 공백 · 「-·」만, 30자. 경로 · 표시 · 꺾쇠 글자는 뺀다 */
  function roomName(v) { return nfc(v).replace(/<[^>]*>/g, "").replace(/[^\p{L}\p{N} \-·]/gu, "").replace(/\s+/g, " ").trim().slice(0, 30); }

  /* 이번 건을 어떻게 다룰지 — 최근 사용자 발화(AI 발화 · 인용 · 부정 · 취소 · 명령 · 자동으로 붙인 [ ] 줄 제외)와 과 흐름(매주 되풀이)으로.
     kind once(이번만) | improve(기존 스킬 보완) | new(새 업무스킬 후보) | null(근거 부족 — 직접 고르기). why 는 찾은 말, crit 은 다음 검수 기준 제안 */
  var INTENT = [
    ["new", /새 ?(업무 ?스킬|방식|스킬)|새로 스킬로 만들/],
    ["improve", /앞으로|매번|항상|다음에도|반복(해서|할|되는)|늘 (이렇게|하는)|틀로 만들|기존 ?(스킬|방식|절차)|스킬 ?(개선|보완|고도화)|다음엔|다음부터/],
    ["once", /이번만|이번 한 ?번|한 ?번만|일단 이번|지금만|이번 건만/]
  ];
  function userLines(turns, n) {
    var out = [];
    (turns || []).forEach(function (x) {
      if (!x || x.role !== "user" || x.err || x.gen || x.auto || x.wait || x.sys || x.draft) return;
      nfc(x.content).split(/\n+/).forEach(function (l) {
        l = l.trim(); if (!l) return;
        if (/^(>|\/|\[|```|「[^」]*」\s*$)/.test(l)) return;   // 인용 · 명령 · 앱이 붙인 줄
        if (/^(?:그거|방금 ?(?:거|말))?\s*(?:취소|없던 걸로|그만)[.! ]*$/.test(l)) { out.length = 0; return; }
        if (/[?？]$|해\s*볼까[요]?$|취소|그만|됐어|안 ?할래|필요 ?없|아니야|아니요/.test(l)) return;
        if (/말고/.test(l)) l = l.split("말고").pop().trim();
        if (/하지 ?마/.test(l) && !/앞으로|다음부터|다음에도/.test(l)) return;   // 부정 · 취소
        out.push(l.replace(/「[^」]*」/g, " "));   // 따옴표 안 인용은 근거로 안 씀
      });
    });
    return out.slice(-(n || 6));
  }
  function intent(turns, t) {
    var L = userLines(turns, 6), hit = {}, why = {};
    L.forEach(function (l, i) { INTENT.forEach(function (it) { var m = it[1].exec(l); if (m) { hit[it[0]] = (hit[it[0]] || 0) + 1 + i / 10; why[it[0]] = m[0]; } }); });
    if (L.length && INTENT[2][1].test(L[L.length - 1])) hit = { once: 1 };
    if (L.length && !INTENT.some(function (a) { return a[1].test(L[L.length - 1]); }) && /(고쳐|개선|바꿔|보완|수정)/.test(L[L.length - 1])) return { kind: "once", why: "반복 요청 없이 결과만 수정", crit: "지금 결과의 수정 전후를 대조" };
    var K = Object.keys(hit).sort(function (a, b) { return hit[b] - hit[a]; });
    if (!K.length || hit[K[0]] < 1 || (K[1] && hit[K[0]] - hit[K[1]] < 0.5)) return { kind: null, why: K.length ? "단서가 엇갈려요 — 직접 골라요" : "최근 내 말에 근거가 없어요 — 직접 골라요", crit: "" };
    var k = K[0];
    return { kind: k, why: "「" + why[k] + "」", crit: k === "once" ? "이번 결과가 완료 기준과 맞는지" : k === "improve" ? "보완 전후를 같은 자료로 비교해 나아졌는지" : "새 자료 하나로 처음부터 따라 해 같은 결과가 나오는지" };
  }
  var INTENT_LABEL = { once: "이번만", improve: "기존 스킬 보완", new: "새 업무스킬 후보" };
  var api = { INTENT_LABEL: INTENT_LABEL, intent: intent, userLines: userLines, roomName: roomName, ROOMS: ROOMS, DEPT: DEPT, SKILL: SKILL, room: room, deptName: deptName, skillName: skillName, key: key, parseKey: parseKey, recommend: recommend, skillFor: skillFor, classify: classify, sort: sort, next: next };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ADRV = api;
})(typeof window !== "undefined" ? window : globalThis);
