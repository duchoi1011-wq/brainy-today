/* 🧾 결산 → 오늘 추천 · 직접 지정 · 아침 제안 잇기 (2026-12-25 동욱 「할일제안도 직접지정도 이제 결산하는 것들과 오프라인 행동 단계를 포함한 태스크 미션들을 제안하도록 해」)
   최근 하루 · 주간 · 월간 결산(reports/<id>.context[] — home-settle-ctx.js SCTX.norm 과 같은 모양)의 「다음」 · 「남은 문제」를
   지금 열린 태스크에 **task 열쇠가 똑같을 때만** 잇는다 — 제목 · 낱말이 비슷하다고 잇지 않는다(단순 언급 오매칭 막기).
     · 출처(src)가 없는 항목은 쓰지 않는다(출처 불명). 끝 · 보류(isOpen=false) · 목록에 없는 태스크는 버린다(새 일로 바꾸지도 않음).
     · 태스크 없는 항목은 가장 최근 하루 결산의 「다음」만, 활성 프로젝트(projOf 가 돌려준 것)일 때만 「결산 다음 행동」 후보로 — 최대 FREE_MAX.
       미션은 그 프로젝트의 미션 목록에 있을 때만(같은 이름 미션이 다른 프로젝트에 있어도 섞지 않음) · 보관 미션 · 보관 프로젝트는 뺀다.
     · task 가 이어져도 결산 항목의 프로젝트 · 미션이 태스크의 지금 자리와 다르면(둘 다 적혀 있을 때) · 보관 미션 항목이면 버린다(samePlace).
     · 행동은 결산에 적힌 글 그대로 — 새로 지어내지 않는다. 🚶 현장 · 🙋 직접 · 🤖 AI 준비 · ▶ 다음 행동으로 글에서 가려 표시만 한다(kindOf — 모르면 ▶ 다음 행동).
   아침 제안 줄(morning/main rows · final · skipped)의 새 칸(선택) project · mission · action · offline · basis 도 같은 모양으로 읽는다(moExtra) — 옛 줄은 빈 값.
   순수 계산 — 브라우저(window.DAYSET, home-settle-ctx.js 뒤에 include)와 Node 시험(tests/day/settle.cjs) 둘 다에서 돈다. 저장 · 우선순위 · 승인 · 일정은 바꾸지 않는다. */
(function (root) {
  "use strict";
  var SC = root.SCTX || (typeof require === "function" ? require("./home-settle-ctx.js") : null);
  /* 결산 종류 — 얼마나 지난 것까지 · 추천 점수 가산(수동 중요도 A 30 · B 15 차이 − 다음 걸음 · 프로젝트 가산 4 보다 작게 — 내가 놓은 중요도 순서를 뒤집지 않음) */
  /* 유효기간은 맥(아침 계획 · 결산 읽기)과 같게 — 하루 3 · 주간 9 · 월간 35일 */
  var KIND = { daily: { days: 3, w: 10, label: "하루 결산", icon: "🧭" }, weekly: { days: 9, w: 7, label: "주간 결산", icon: "📅" }, monthly: { days: 35, w: 4, label: "월간 결산", icon: "🗓" } };
  var ORDER = ["daily", "weekly", "monthly"], FREE_MAX = 3;
  var CAP = { act: 200, basis: 160, proj: 120 };
  /* 행동 가르기(2026-12-25 검수 — 「촬영실 앱 오류 수정」 「웹 방문자 통계」 「전화번호 정리」가 🚶 현장, 「납품 조건 상담」 「식당에 가서 메뉴판」 「직접 로그인」이 🤖 AI 준비로 뜸)
     site 🚶 현장 = 확실히 몸이 그곳에 가는 일만 · self 🙋 직접 = 사람이 해야 한다고 글에 적힌 일(상담 · 전화 · 로그인 · 결제 · 촬영 …)
     ai 🤖 AI 준비 = AI 가 맡는다고 글에 적힌 일만 · next ▶ 다음 행동 = 누가 할지 글에 없는 일(단정하지 않음).
     NOISE — 낱말은 들어 있지만 화면 일인 묶음말(앱 이름 · 통계 · 번호 · 기록 정리 …)을 먼저 지우고 본다 */
  var NOISE = new RegExp([
    "비대면", "촬영\\s*실", "(?:화면|스크린)\\s*(?:촬영|녹화)", "방문\\s*(?:자|객|수|율|기록|통계|로그|경로|페이지|분석|데이터)",
    "(?:웹|웹사이트|사이트|홈페이지|페이지|블로그|온라인|스토어|쇼핑몰|앱|링크|url|유튜브|채널|설정|화면|탭|메뉴|폴더|단계|목록)\\s*(?:에|으로|로)?\\s*(?:방문|접속|들어가|가서|가기|가고|가\\s?보)\\S*",
    "전화\\s*번호", "연락처", "계약\\s*서",
    /* 데이터 일 — 기록 · 대조 · 판정 대상으로 쓴 말(2026-12-25 운영 검수) */
    "(?:계약|주문|매입|매출|견적|유입|이익|보류|거절|취소)\\s*[·,/]\\s*(?:계약|주문|매입|매출|견적|유입|이익|보류|거절|취소)",
    "계약\\s*(?:률|율|건수|금액|전환|단가|현황|이력|내역|여부|상태|기록)",
    "(?:리뷰|후기|문의|상담|댓글)\\s*(?:나|이나|와|과|랑|및|또는)\\s*(?:리뷰|후기|문의|상담|댓글)",
    "상담\\s*(?:을|를|이|가|도|은|는)?\\s*(?:대조|비교|분석|분류|집계|구분|검토|요약|조회)",
    "(?:모의|시뮬레이션)\\s*(?:촬영|상담|통화|미팅|면담|인터뷰)",
    "(?:ai|gpt|챗\\s*gpt|챗봇|클로드|claude|코덱스|codex|제미나이|gemini|에이전트)\\s*(?:와|과|랑|하고)?\\s*(?:모의\\s*)?(?:상담|통화|미팅|면담|인터뷰)",
    "(?:직접\\s*)?(?:촬영|찍)(?:한|했던|해\\s*둔|된)\\s*(?:사진|영상|컷|자료|이미지|소스|파일|결과)", "(?:직접\\s*)?찍은\\s*(?:사진|영상|컷|자료|이미지|소스|파일)",
    "(?:촬영|상담|미팅|면담|통화|전화|인터뷰|계약|현장|방문)\\s*(?:본|분|기록|노트|메모|내용|자료|요약|정리|일지|결과|녹음|녹취|준비|리스트|목록|일정|계획|대본|콘티|기획|스크립트|멘트|질문지|안내문|문구|템플릿|양식|문서|서류|사진|보고서?|후기|소스|파일|편집|영상|컷|구성|순서)"
  ].join("|"), "gi");
  var SITE = /((?:^|[\s에])(?:가서|가기|가고|가\s?보(?:기|고|자|며)?|들러|들르)|다녀오|다녀와|방문|답사|실측|치수\s*재|현장\s*(?:방문|확인|점검|조사|미팅|답사|에\s*가|에서)|찍으러|촬영하러|찍어\s*오|구매하러|사러|(?:^|\s)장\s*보(?:기|러)|픽업|받으러|(?:물건|물품|샘플|자재|상품|제품|장비|택배|재료|부품|실물|현물|짐|도구)\s*(?:을|를|도)?\s*(?:직접\s*)?가져(?:오|와|가))/;
  var SELF_HARD = /(직접(?!\s*지정)|로그인|본인\s*인증|결제|서명|송금|이체)/;
  var SELF = /(상담|전화|통화|미팅|면담|협의|협상|계약|인터뷰|문의(?:하|해|드)|연락(?:하|해|드)|만나|만남|대면|촬영|(?:사진|영상)\s*찍|녹음하|수령)/;
  var AI = /((?:^|[^a-z])(?:ai|gpt|chatgpt|llm)(?![a-z])|챗\s*gpt|클로드|claude|codex|코덱스|제미나이|gemini|에이전트)\s*(?:가|이|와|과|랑|에게|한테|으로|로|에\s*맡|맡|준비|초안|작성|요약|정리|분석|조사|생성|만들|돌려)/i;
  function line(v, n) {
    var s = typeof v === "string" ? v : typeof v === "number" && isFinite(v) ? String(v) : "";
    s = s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
    return n && s.length > n ? s.slice(0, n - 1) + "…" : s;
  }
  /* "site" | "self" | "ai" | "next" — 빈 글은 "next" */
  function kindOf(text) {
    var s = String(text || "").replace(NOISE, " ");
    if (SITE.test(s)) return "site";
    if (SELF_HARD.test(s)) return "self";
    if (AI.test(s)) return "ai";
    return SELF.test(s) ? "self" : "next";
  }
  function direct(text) { var k = kindOf(text); return k === "site" || k === "self"; }
  var LABEL = { site: "🚶 현장", self: "🙋 직접", ai: "🤖 AI 준비", next: "▶ 다음 행동" };
  function md(d) { var m = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(d || "")); return m ? +m[1] + "/" + +m[2] : ""; }
  function dayDiff(a, b) { var x = Date.parse(a + "T00:00:00Z"), y = Date.parse(b + "T00:00:00Z"); return isFinite(x) && isFinite(y) ? Math.round((y - x) / 864e5) : NaN; }
  function normTx(s) { return String(s || "").replace(/^T-/, "").replace(/[\s.,·!?~…'"“”‘’()\[\]「」—–-]+/g, "").toLowerCase(); }
  /* 종류마다 가장 최근 보고서 하나(보관 · 처분 · 오늘 뒤 · 너무 지난 것 · context 없는 옛 보고서는 뺌) */
  function latest(reports, today) {
    var out = {};
    (Array.isArray(reports) ? reports : []).forEach(function (r) {
      if (!r || typeof r !== "object" || r.archivedAt || r.disposition || r.disposedAt || !KIND[r.kind] || !Array.isArray(r.context)) return;   /* 보관 · 처분한 결산은 안 씀 */
      var d = line(r.date, 10), gap = dayDiff(d, today);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !(gap >= 0) || gap > KIND[r.kind].days) return;
      var o = out[r.kind];
      if (!o || d > o.date || (d === o.date && String(r.createdAt || "") > String(o.createdAt || ""))) out[r.kind] = r;
    });
    return out;
  }
  /* 결산 항목의 프로젝트 · 미션이 태스크의 지금 자리와 맞는지 — 둘 다 적혀 있을 때만 대조(task 이름만 같고 다른 프로젝트 · 다른 미션이면 버림).
     프로젝트는 띄어쓰기 없이 · 또는 projOf 가 돌려준 정식 이름으로 같으면 같음. 보관 미션 항목은 늘 버림 */
  function samePlace(it, t, o) {
    if (it.missionArchived) return false;
    var w = typeof o.whereOf === "function" ? o.whereOf(t) || {} : {}, tp = [w.project, w.group].map(normTx).filter(Boolean);
    if (it.project && tp.length) {
      var ip = normTx(it.project), p = typeof o.projOf === "function" ? o.projOf(it.project) : null, pn = p ? normTx(p.name) : "";
      if (tp.indexOf(ip) < 0 && !(pn && tp.indexOf(pn) >= 0)) return false;
    }
    if (it.mission && w.mission && normTx(it.mission) !== normTx(w.mission)) return false;
    return true;
  }
  /* o = { today, taskOf(name) → 태스크 | null (열쇠가 똑같을 때만), isOpen(t) → bool, projOf(name) → { name, missions[] } | null (활성만),
         whereOf(t) → { project, group, mission } (태스크의 지금 자리 — 없으면 자리 대조 안 함) }
     → { byTask: { key: link }, free: [link], used: [{ kind, date, id }] }
     link = { kind, date, rid, label, icon, task, project, mission, action, offline, basis, w, also[] } */
  function build(reports, o) {
    o = o || {};
    var R = latest(reports, o.today), byTask = {}, free = [], used = [], seenFree = {};
    ORDER.forEach(function (k) {
      var r = R[k]; if (!r) return;
      used.push({ kind: k, date: r.date, id: r.id || "" });
      var K = KIND[k], items = SC && SC.norm ? SC.norm(r.context) : [];
      items.forEach(function (it) {
        if (!it.src || !it.src.length) return;   /* 출처 불명 */
        var act = line(it.next, CAP.act), left = line(it.limit, CAP.act);
        if (!act && !left) return;
        var basis = K.icon + " " + K.label + " " + md(r.date) + (act ? " 「다음」" : " — 남은 문제: " + left);   /* 행동 글은 따로 보이니 근거엔 어디서 왔는지만 */
        var L = { kind: k, date: r.date, rid: r.id || "", label: K.label + " " + md(r.date), icon: K.icon, task: "", project: "", mission: "",
          action: act, offline: act && direct(act) ? act : "", basis: line(basis, CAP.basis), left: left, w: K.w, also: [] };
        if (it.task) {
          var t = typeof o.taskOf === "function" ? o.taskOf(it.task) : null;
          if (!t || (typeof o.isOpen === "function" && !o.isOpen(t))) return;   /* 목록에 없음 · 끝 · 보류 — 버림(새 일로 바꾸지 않음) */
          if (!samePlace(it, t, o)) return;   /* 이름만 같고 다른 프로젝트 · 다른 미션 · 보관 미션 */
          L.task = t.key;
          var B0 = byTask[t.key];
          if (B0) { if (L.label !== B0.label && B0.also.indexOf(L.label) < 0) B0.also.push(L.label); return; }   /* 더 최근 · 짧은 결산이 먼저 · 같은 결산은 한 번만 */
          byTask[t.key] = L; return;
        }
        if (k !== "daily" || !act || it.missionArchived || free.length >= FREE_MAX) return;
        var p = it.project && typeof o.projOf === "function" ? o.projOf(it.project) : null;
        if (!p) return;   /* 프로젝트가 없거나 보관 · 모르는 이름 — 어디에 붙일지 근거가 없으니 안 권함 */
        var nk = normTx(act); if (!nk || seenFree[nk]) return; seenFree[nk] = 1;
        L.project = p.name; L.mission = it.mission && (p.missions || []).indexOf(it.mission) >= 0 ? it.mission : "";
        free.push(L);
      });
    });
    return { byTask: byTask, free: free, used: used };
  }
  /* 아침 제안 줄의 새 칸(선택) — 옛 줄은 모두 "". action 이 현장 일인데 offline 이 비었으면 offline 으로도(같은 글 · 지어내지 않음) */
  function moExtra(r) {
    r = r && typeof r === "object" ? r : {};
    var a = line(r.action, CAP.act), off = line(r.offline, CAP.act);
    if (!off && a && direct(a)) { off = a; a = ""; }
    if (a && off && normTx(a) === normTx(off)) a = "";
    return { project: line(r.project, CAP.proj), mission: line(r.mission, CAP.proj), action: a, offline: off, basis: line(r.basis, CAP.basis) };
  }
  /* 화면에 보일 행동 둘 — { off: 사람이 할 글 · offKind site|self, prep: 그 밖의 다음 행동 · prepKind ai|next } (link 든 moExtra 든 같은 모양).
     offline 칸에 적힌 글은 사람이 할 일로 받되, 현장 말이 없으면 🙋 직접(🚶 현장이라 단정하지 않음) */
  function acts(x) {
    x = x || {};
    var off = line(x.offline, CAP.act), a = line(x.action, CAP.act);
    if (!off && a && direct(a)) { off = a; a = ""; }
    if (a && off && normTx(a) === normTx(off)) a = "";
    return { prep: a, off: off, offKind: off ? (kindOf(off) === "site" ? "site" : "self") : "", prepKind: a ? (kindOf(a) === "ai" ? "ai" : "next") : "" };
  }
  var api = { KIND: KIND, FREE_MAX: FREE_MAX, LABEL: LABEL, kindOf: kindOf, direct: direct, latest: latest, build: build, moExtra: moExtra, acts: acts, normTx: normTx, samePlace: samePlace };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.DAYSET = api;
})(typeof window !== "undefined" ? window : globalThis);
