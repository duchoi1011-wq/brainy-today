/* 🛰 업무 판 「네 칸」 계산 (2026-12-25 — 동욱 승인: 자율 처리 강화 · 브레이니 홈 업무판 개편)
   맥 실행기(ops_runner.py)가 올리는 지금 판 그대로를 읽는다 — 새 필드에 기대지 않는다(state · reason · step · summary · text · kind · title 만).
   네 칸 = 동욱이 다음에 해야 할 것 기준 하나씩(겹치지 않음):
     decide 내 결정      — 판단 · 추천안 승인(조건 없는 「결정:」 줄 · 맥이 「동욱 결정」으로 표시한 단계 · AI 추천안)
     do     직접 할 일   — 오류 · 밖에서 할 일 남음 · 실습(학습) · 자료 필요 · 현장 · 실측 · 마무리
     ai     AI가 처리한 일 — 완료(확정) · 준비(내 몫 없이 쓰면 되는 자료) · 진행 · 대기
     ref    참고자료     — 다른 항목에서 보는 일 · 현황 정리
   결재로 몰지 않는다: 실습안 · 빈 표 · 참고 · 단순 대기는 내 결정이 아니다. 「…이면 / 점검 후 / 할 때」 처럼 앞일에 달린 결정도 지금 결정이 아니다.
   2026-12-25 후속(동욱 승인 · 실무 자율 처리 강화): 결정 조각을 셋으로 — 이름 · 제목 · ID 를 박지 않고 말의 꼴로만 가린다.
     own  동욱만 정할 것 — 사업 방향 · 정책 · 지출(비용 · 예산 · 가격 …) · 바깥 관문(고객 · 발송 · 게시 · 계약 · 방문 · 촬영 …) · 승인. 신호가 없으면 여기(안전 쪽).
     ai   Brainy가 정해 두고 가는 것 — 내부에서 되돌릴 수 있는 시험 · 검증 방법 · 기준 · 형식 · 예시 고르기. 「AI 준비」로 보이되 사람 승인 · 업무 완료로 적지 않는다.
     learn 배울 것 · 학습 항목 고르기 — 실습(직접).
     후보 고르기인데 초안에 후보 이름이 하나도 없으면(빈 표 · 빈칸) 고를 것이 아니므로 결정으로 올리지 않는다.
     새 초안 꼴: 글머리표 없는 「질문:」 줄 · 「1. 결정: …」 번호 줄 · 「A / B」 나눔도 읽는다(누락 없이).
   누락 막기: 오류 · 외부 보류 · 자료 필요는 어느 칸에 있든 딱지로 남기고 따로 센다.
   2026-12-25 flow(맥이 정한 다음 걸음 — 동욱 「보안 · 방향만 내 결정, 나머지는 자동 진행」): 항목에 flow { kind, why, next, needs } 가 있으면 글을 읽어 맞추기보다 그 말을 먼저 믿는다. 없거나 꼴이 틀리면 위 셈 그대로.
     security 보안 · direction 방향  → 내 결정(동욱만 정할 것)        human 사람 몫 → 직접 할 일(직접)
     wait 조건 대기 → 참고자료 「앞 일 기다림」(당장 직접 할 일이 아님)      ready 내부에서 진행 가능 → AI 「가능한 일」 · 검토 자료면 「AI 준비」
     done 끝난 일 → 확정된 항목이면 「확정」 · 확정 전 자료면 「AI 준비」(승인 · 완료 아님)
     상태가 먼저인 것 — 오류 · 처리 중 · 확정됨은 flow 가 있어도 자리를 안 옮긴다(오류는 다시 시도, 처리 중은 그대로). 밖에서 할 일 남음는 보류로 두되 보안 · 방향 결정이 걸렸으면 내 결정으로, 조건 대기면 앞 일 기다림로 옮긴다(보류 수는 그대로 센다).
     flow 때문에 칸이 바뀐 일은 글에서 읽은 「동욱만 정할 것」을 버리지 않고 「뒤에 정할 것」으로 남긴다(누락 없음). 대기를 다시 시작하거나 승인을 보내지 않는다 — 읽기만.
   읽는 글 꼴(ops_runner.py review_reason · local_material · 초안 「## 남은 결정·실행 (동욱)」 · 옛 초안 「## 동욱이 확인·결정할 것」)이 바뀌면 여기와 tests/home/ops-lane.cjs 를 같이.
   ⏱ 화면 체류(1주 시험) — 이 기기 localStorage 에만. 서버 · 개인정보 없음. 화면이 보이고 창에 초점이 있을 때만 잼(실제 업무 시간이 아님).
   순수 계산 — 브라우저(window.OPSL)와 Node 단위 시험 둘 다에서 돈다. */
(function (root) {
  "use strict";
  var LANES = [
    { id: "decide", label: "내 결정", short: "내 결정", icon: "🖊", help: "판단 · 추천안 승인이 필요한 일 — 이것만 정하면 맥이 이어 가요" },
    { id: "do", label: "직접 할 일", short: "직접", icon: "✋", help: "현장 · 실측 · 실습 · 로그인처럼 직접 해야 하는 일 — AI가 준비자료를 만들어 뒀어요" },
    { id: "ai", label: "AI가 처리한 일", short: "AI 처리", icon: "🤖", help: "지금 내 몫이 없는 일 — AI 준비(써도 되는 초안 · 승인 · 완료 아님) · 가능한 일(내부에서 진행) · 확정 · 진행 · 대기" },
    { id: "ref", label: "참고자료", short: "참고", icon: "📎", help: "볼 때 보면 되는 것 — 다른 항목에서 진행하거나 현황만 정리한 것 · 선행 조건을 기다리는 일(조건이 풀릴 때까지 할 일 없음)" }
  ];
  var LANE = {}; LANES.forEach(function (l, i) { LANE[l.id] = l; l.rank = i; });
  /* 칸 안의 작은 묶음 — 차례 = 먼저 볼 것 */
  var SUBS = {
    decide: [["security", "보안"], ["direction", "방향"], ["pick", "결정"]],
    do: [["error", "오류"], ["ext", "밖에서 할 일"], ["data", "자료 필요"], ["learn", "실습"], ["field", "현장"], ["check", "실측"], ["finish", "마무리"], ["hand", "직접"]],
    ai: [["prep", "AI 준비"], ["can", "가능한 일"], ["done", "확정"], ["run", "진행 중"], ["wait", "대기"]],
    ref: [["ref", "참고"], ["wait", "앞 일 기다림"]]
  };
  var SUB_LABEL = {}, SUB_RANK = {};
  Object.keys(SUBS).forEach(function (k) { SUBS[k].forEach(function (s, i) { SUB_LABEL[k + ":" + s[0]] = s[1]; SUB_RANK[k + ":" + s[0]] = i; }); });

  /* ---------- 글 읽기 ---------- */
  var ASK_HEAD = /^##\s*남은 결정[^\n]*$/m, OLD_HEAD = /^##\s*동욱이 확인[^\n]*$/m;
  function section(text, re) {
    var m = re.exec(text || ""); if (!m) return null;
    var body = String(text).slice(m.index + m[0].length);
    var nx = /^##\s/m.exec(body); if (nx) body = body.slice(0, nx.index);
    /* 글머리표(- *) · 번호(1. 1) ①) 줄 · 글머리표 없는 「결정: / 실행: / 질문:」 줄 · 물음표로 끝나는 줄을 읽는다. 괄호 안내 · 표 · 인용 · 소제목은 뺀다 */
    return body.split("\n").map(function (l) { return l.trim(); }).filter(function (l) {
      if (!l || /^(?:#|\||>|```|[(（])/.test(l)) return false;
      return /^(?:[-*•]\s|\d{1,2}[.)]\s|[①-⑳]\s?)/.test(l) || ROW.test(l.replace(/\*\*/g, "")) || /[?？]$/.test(l);
    }).map(function (l) { return l.replace(/^(?:[-*•]\s+|\d{1,2}[.)]\s+|[①-⑳]\s?)/, "").replace(/^(?:[-*•]\s+|\d{1,2}[.)]\s+)/, "").replace(/\*\*/g, "").trim(); }).filter(Boolean);
  }
  var NONE = /^(?:없음|해당 없음|none)[.。]?$/i;
  var ROW = /^(결정|실행|질문)\s*(?:\(([^)]{0,20})\))?\s*[:：]\s*(.*)$/;
  var DECIDE_W = /확정|정하|정해|정할|결정|고르|골라|선택|승인|할지|볼지|쓸지|갈지/;
  /* 앞일에 달린 결정 — 지금 정할 것이 아님 */
  var COND = /(?:점검|확인|대조|비교|실행|측정|시험)\s?(?:후|뒤)|본 뒤|보고 나서|결과를 보고|(?:이|라|으|하|나오|있으|없으|려)면(?=[\s,.]|$)|(?:없을|있을|할|일|될)\s?때|뒤에도|이후에/;
  /* 결정 조각 뒤에 붙는 설명(「제안은 …입니다」 · 「…하는 것이 좋습니다」) — 따로 세지 않고 앞 조각의 덧말로 */
  var NOTE_TAIL = /(?:입니다|좋습니다|합니다|좋아요|됩니다|있습니다|바랍니다)[.。]?$/, ASK_MARK = /할지|볼지|쓸지|갈지|둘지|인지|여부|정해 주|골라 주|선택해 주|알려 주|[?？]/;
  function isNote(p) { return NOTE_TAIL.test(p) && !ASK_MARK.test(p); }
  /* 초안의 「남은 결정·실행」 → { found, picks: 지금 정할 결정 조각, later: 앞일에 달린 결정, acts: [{ t, k: ext|data|plain }], qs: 답할 질문, notes } */
  function asks(text) {
    var L = section(text, ASK_HEAD), out = { found: !!L, picks: [], later: [], acts: [], qs: [], notes: [] };
    (L || []).forEach(function (l) {
      /* 「결정: A / 실행: B」 한 줄에 둘 — 맥 split_asks 와 같게 「 / 」 로 나눈다 */
      l.split(/\s+\/\s+(?=(?:결정|실행|질문)\s*(?:\([^)]{0,20}\))?\s*[:：])/).forEach(function (one) {
        var m = ROW.exec(one.trim()), body = (m ? m[3] : one).trim(), q = /[?？]$/.test(body);
        var kind = m ? m[1] : DECIDE_W.test(body) ? "결정" : q ? "질문" : "실행", tag = m ? m[2] || "" : "";
        if (!body || NONE.test(body)) return;
        if (kind === "질문" && !DECIDE_W.test(body)) { out.qs.push(body); return; }
        if (kind === "결정" || kind === "질문") {
          var ps = parts(body), prev = null;
          ps.forEach(function (p, i) {
            if (i && isNote(p)) { out.notes.push(p); return; }
            if (COND.test(p)) { out.later.push(p); return; }
            out.picks.push(p); prev = p;
          });
        } else out.acts.push({ t: body, k: /바깥/.test(tag) ? "ext" : /자료/.test(tag) ? "data" : "plain" });
      });
    });
    return out;
  }
  /* 결정 한 줄을 조각으로 — 「A, B, C」 · 「문장. 문장」 (괄호 안 쉼표는 그대로) */
  function parts(s) {
    var out = [], buf = "", depth = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if ("(（「『[".indexOf(ch) >= 0) depth++;
      else if (")）」』]".indexOf(ch) >= 0) depth = Math.max(0, depth - 1);
      if (!depth && (ch === "," || ch === ";" || ((ch === "." || ch === "。") && /\s/.test(s.charAt(i + 1) || " ")))) { if (buf.trim()) out.push(buf.trim()); buf = ""; continue; }
      buf += ch;
    }
    if (buf.trim()) out.push(buf.trim().replace(/[.。]$/, ""));
    return out;
  }
  function oldAsks(text) { return section(text, OLD_HEAD) || []; }

  /* ---------- 신호 ---------- */
  var PRACTICE_T = /실습|연습|강의|복습|배울|배우기|학습\s?(?:앱|고르|하기|부터)/;
  var PRACTICE_S = /(?:^|[\s(])(?:CH|Ch)\s?\d|(?:^|[\s(])P\d\b|Part\s?\d|복습|배울|학습\s?(?:앱|고르|하기|부터)/;
  /* 결정 조각 가르기 — 동욱만(사업 방향 · 정책 · 지출 · 바깥 관문) / 실습 / AI 준비(내부 · 되돌릴 수 있는 시험 · 검증 방법) */
  var OWN = /비용|예산|금액|가격|단가|요금|부가세|원가|인건비|지출|결제|구매|구입|유료|매출|수익|이익|계약|견적|거래처|고객|손님|납품|주문|방문|만날|만나|만남|연락|발송|보낼|보내|게시|공개|올릴|집행|광고비|촬영|녹화|얼굴|초상|친구|지인|초대|모집|대상|장소|출발지|배송|원본|정책|방향|계속\s?(?:할지|여부)|중단|그만|승인|대본|문구|약속|동의|개인정보|상한|하한|최소치|허용/;
  var SCHED = /날짜|일정|요일|시간|기한|마감|상대|곳|어디/;     /* 바깥 일이 걸린 항목에서만 동욱 몫(만날 날 · 갈 곳) */
  var LEARN = /배울|배우|학습|공부|복습|실습|연습|강의|교안/;
  var INTERNAL = /기준|판정|통과|시험|테스트|검증|검수|형식|양식|틀|예시|예제|샘플|분류|구분|볼지|간주|표기|제목|이름|순서|간격|시점|주기|자동|기본값|비교할|분석할|확인할|점검할|레퍼런스|스타일|방법|방식|도구|계산법|단위|범위/;
  function pickKind(p, ext) {
    if (OWN.test(p) || (ext && SCHED.test(p))) return "own";
    if (LEARN.test(p)) return "learn";
    if (INTERNAL.test(p)) return "ai";
    return "own";
  }
  /* 후보 고르기인데 후보 이름이 있나 — 「1. 이름」 · 「A안 이름」 · 「### 이름」 줄, 또는 표 몸통 첫 칸에 빈칸 · 자리표가 아닌 값 */
  var CAND = /후보|안 중|중에서|중 하나|어느 (?:것|곳|안)/;
  var BLANK = /^(?:[-–—…·.?？_\s]*|\(?(?:빈칸|미정|비어 ?있음|없음|확인 필요|TBD|TBA|예시|후보\s?\d*)\)?)$/i;
  function namedOptions(text) {
    var body = String(text || ""), m = /^##\s*초안[^\n]*$/m.exec(body), n = 0, rows = 0;
    if (m) { body = body.slice(m.index + m[0].length); var nx = /^##\s/m.exec(body); if (nx) body = body.slice(0, nx.index); }
    body.split("\n").forEach(function (raw) {
      var l = raw.trim().replace(/\*\*/g, "");
      if (/^\|/.test(l)) {
        if (/^\|[\s:|-]+\|?$/.test(l)) return;            /* 구분 줄 */
        rows++; if (rows === 1) return;                       /* 머리 줄 */
        var c = l.split("|")[1] || ""; c = c.trim().replace(/^\d{1,2}[.)]?\s*/, "");
        if (c && !BLANK.test(c)) n++;
        return;
      }
      rows = 0;
      var o = /^(?:#{3,4}\s*)?(?:\d{1,2}[.)]|[A-E]\s?안[:.)]?|후보\s?\d+[:.)]?)\s*(.+)$/.exec(l);
      if (o && !BLANK.test(o[1].replace(/[:：(（].*$/, "").trim())) n++;
    });
    return n;
  }
  var LACK = /(?:자료|원문|목록|기록|출처|이름|내용|결과|대본|녹음|파일|링크|코드|화면)[^.,。\n]{0,14}(?:없어|없고|없으니|없습니다|없음|붙어 있지 않|붙지 않)|못\s?했|미확인|확인 필요|보지 못했|붙여 주|알려 주|찾아 붙|준비해 주/;
  var FIELD = /방문|상담|대화하|통화|연락|만나|만남|촬영|녹음하|발송|게시|집행|결제|신청하|로그인|설치|🔑/;
  var CHECK = /확인|대조|측정|재기|재고|점검|시험|숫자|수치|채우|기록표|실측|조회/;
  var RECO = /권(?:합니다|하며|해요|장합니다)|제안합니다|추천합니다|추천해요/;
  var REF_STEP = /현황|요약|보고|조사|정리본|브리핑/;
  var FORM_DECIDE = /동욱 결정이 걸린/;          /* review_reason — 맥이 판단 단계로 본 것 */
  var FORM_ASKS = /동욱 몫은 「남은 결정·실행」/;   /* review_reason — 자료는 내부용 · 남은 결정·실행 N건 */
  var POINT = /태스크 항목에서|중복 방지|판정에서 봐요|남은 실습 칸 없음|할 단계가 없어요/;
  var FINISH = /동욱이 (?:노트에서 )?직접|완료 처리/;
  function practice(x) { return x.kind === "course" || PRACTICE_T.test(x.title || "") || PRACTICE_S.test(x.step || ""); }
  function first(re, list) { for (var i = 0; i < list.length; i++) if (list[i] && re.test(list[i])) return list[i]; return ""; }
  function cut(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  /* 「초안」이 들어간 단계는 AI가 만든 것 — 단계 글로 현장 · 실측을 정하지 않는다 */
  function stepSig(step) { return /초안/.test(step || "") ? "" : String(step || ""); }

  /* ---------- flow — 맥이 정한 다음 걸음(선택) ---------- */
  var FLOW_KIND = { ready: "내부 진행", wait: "조건 대기", security: "보안 결정", direction: "방향 결정", human: "사람 몫", done: "끝난 일" };
  var FLOW_LB = { ready: "진행 가능", wait: "대기 이유", security: "보안 결정", direction: "방향 결정", human: "직접 할 일", done: "끝난 일" };
  var FLOW_LINE = { security: "보안: ", direction: "방향: ", human: "직접: ", wait: "대기: ", ready: "", done: "" };
  var FLOW_STATE = { review: "준비된 자료", blocked: "밖에서 할 일 남음", error: "오류", running: "처리 중", ready: "시작 대기", waiting: "기다림", accepted: "확정됨" };
  /* 웹 읽기(OPS.norm)가 이미 다듬은 flow 도, 맥 판을 바로 넣은 시험 자료도 받는다 — 꼴이 틀리면 null */
  function oneLine(v, n) { return typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, n) : ""; }
  function flowOf(f) {
    if (!f || typeof f !== "object" || Array.isArray(f) || typeof f.kind !== "string" || !FLOW_KIND.hasOwnProperty(f.kind)) return null;
    var needs = [];
    (Array.isArray(f.needs) ? f.needs : []).forEach(function (n) { var t = oneLine(n, 80); if (t && needs.length < 6 && needs.indexOf(t) < 0) needs.push(t); });
    return { kind: f.kind, why: oneLine(f.why, 200), next: oneLine(f.next, 240), needs: needs };
  }
  /* 카드에 늘 보일 조건 줄 — [{ lb, t, tone, kind }]. 사유 · 재개 조건(대기) 또는 이어갈 행동 · 선행 태스크(판에 같은 이름 · 같은 id 가 있으면 지금 상태를 붙인다).
     withWhy=false 면 사유 줄은 뺀다(칸 줄이 이미 사유를 보일 때). items = 판 항목(없어도 됨) · stateLb = 상태 이름표(없으면 기본) */
  function flowRows(F, items, withWhy, stateLb) {
    if (!F) return [];
    var rows = [], lbOf = stateLb || FLOW_STATE, tone = F.kind === "security" ? "warn" : F.kind === "direction" ? "accent" : "";
    if (withWhy !== false && F.why) rows.push({ lb: F.kind === "done" && F.prep ? "준비 마침" : FLOW_LB[F.kind], t: F.why, tone: tone, kind: "why" });
    if (F.next) rows.push({ lb: F.kind === "wait" ? "재개 조건" : "이어갈 행동", t: F.next, tone: "", kind: "next" });
    if (F.needs.length) {
      var list = Array.isArray(items) ? items : [], task = [], other = [];
      F.needs.forEach(function (n) {
        var hit = null; for (var i = 0; i < list.length; i++) { var y = list[i]; if (y && (y.id === n || (y.title && y.title === n))) { hit = y; break; } }
        if (!hit) { other.push(n); return; }
        var hf = flowOf(hit.flow), sl = hf && hf.kind === "wait" ? "앞 일 기다림" : lbOf[hit.state];   /* 그 태스크도 앞일을 기다리면 「준비된 자료」가 아니라 앞 일 기다림 */
        task.push(sl ? n + " (" + sl + ")" : n);
      });
      /* 판 안 태스크(id · 제목 일치)만 「선행 태스크」 — 로그인 · 자료 · 날짜 같은 것은 「필요한 것」 */
      if (task.length) rows.push({ lb: "선행 태스크", tone: F.kind === "wait" ? "warn" : "", kind: "needs", t: task.join(" · ") });
      if (other.length) rows.push({ lb: "필요한 것", tone: F.kind === "wait" ? "warn" : "", kind: "needs", t: other.join(" · ") });
    }
    return rows;
  }

  /* 항목 하나 → { lane, sub, line, tags: [{ t, tone }], picks(동욱만), aiPicks, learnPicks, later, acts, qs, lack, prep, prepared, why } */
  function lane(x) {
    var st = x.state, text = x.text || "", reason = x.reason || "", step = x.step || "", sum = x.summary || "", F = flowOf(x.flow);
    if (F && F.kind === "done" && st === "review") F.prep = true;   /* 자료 준비만 끝남 — 태스크 완료로 읽히지 않게 이름표를 바꾸는 표시 */
    var A = asks(text), O = A.found ? [] : oldAsks(text);
    var actsT = A.acts.map(function (a) { return a.t; });
    var ext = A.acts.some(function (a) { return a.k === "ext"; }) || FIELD.test([stepSig(step)].concat(actsT).join(" "));
    var own = [], aiP = [], learnP = [];
    A.picks.forEach(function (p) { var k = pickKind(p, ext); (k === "own" ? own : k === "ai" ? aiP : learnP).push(p); });
    /* 후보 고르기인데 이름이 하나도 없는 빈 표 — 고를 것이 아니다 */
    var candAsk = own.concat(O).some(function (p) { return CAND.test(p); }) || (x.kind === "project" && /후보/.test(step));
    // 고르는 절차의 번호와 예시 행은 명단이 아니다. 요약에서 후보 부재를 명시하면 해당 선택과 그에 딸린 일정만 미룬다.
    var missingNames = /후보(?:자)?(?:의)?\s*(?:이름|명단|목록|정보|업체명)?(?:이|가|은|는)?\s*(?:없|비어|미정|미확인|빠져|제공되지 않)/.test(sum);
    var blankCand = missingNames || (candAsk && !namedOptions(text));
    if (missingNames) own = own.filter(function (p) {
      if (!/(?:상대|후보|한 곳|어느 곳|제안 날짜|방문일|방문 일정|연락일)/.test(p) || /금액|예산|승인|발송|비용|지출|계약/.test(p)) return true;
      A.later.push(p); return false;
    });
    if (blankCand && !missingNames) own = own.filter(function (p) { return !CAND.test(p); });
    var qs = A.qs.concat(O.filter(function (q) { return /[?？]$/.test(q) && !DECIDE_W.test(q); }));
    var lackSrc = [sum].concat(actsT, O, own), dataAct = A.acts.filter(function (a) { return a.k === "data"; })[0];
    var lackHit = (missingNames && sum) || first(LACK, lackSrc) || (dataAct ? dataAct.t : "") || (A.found && qs[0] ? "질문: " + qs[0] : "");
    var prepared = Array.isArray(x.prepared) ? x.prepared : [];
    var r = { lane: "ai", sub: "wait", line: "", tags: [], picks: own, aiPicks: aiP, learnPicks: learnP, later: A.later, acts: A.acts, qs: qs, notes: A.notes, old: O, lack: !!lackHit, blankCand: blankCand,
      prep: !!(sum || text) && (st === "review" || st === "blocked" || st === "error"), prepared: prepared, why: "", flow: F, flowLane: false };
    var tag = function (t, tone) { r.tags.push({ t: t, tone: tone || "" }); };
    var set = function (ln, sb, why, line) { r.lane = ln; r.sub = sb; r.why = why; r.line = cut(line, 140); };
    var sig = [stepSig(step)].concat(actsT, O).join(" \n ");
    /* flow 로 자리를 정한다 — 정했으면 true. 상태가 먼저인 일(오류 · 처리 중 · 확정됨)은 부르지 않는다 */
    var flowSet = function (ln, sb, why) {
      var w = F.why ? FLOW_LINE[F.kind] + F.why : "";
      set(ln, sb, why + (F.why ? " — " + F.why : ""), w); r.flowLane = !!w;
      if (ln !== "decide" && own.length) { r.later = r.later.concat(own); r.picks = own = []; }   /* 글에서 읽은 동욱 몫은 버리지 않고 뒤에 정할 것으로 */
      return true;
    };
    var flowRoute = function () {
      if (!F) return false;
      var k = F.kind, prac = practice(x) && st === "review";   /* ready 는 맥이 내부에서 준비하는 중 — 실습이어도 직접 칸(do:learn)이 아니라 AI 준비 · 실습은 human 일 때만 직접 */
      if (k === "security" || k === "direction") { flowSet("decide", k, FLOW_KIND[k] + " — 동욱만 정할 것"); if (!r.picks.length) r.picks = [F.why || FLOW_KIND[k]]; return true; }
      if (k === "wait") return flowSet("ref", "wait", "조건 대기 — 지금은 할 일 없음");
      if (st === "blocked") return k === "human" ? flowSet("do", "ext", "밖에서 할 일 남음 — 직접") : false;
      if (k === "human") return prac ? flowSet("do", "learn", "실습 — 직접 해 보는 일") : flowSet("do", "hand", "사람 몫 — 직접 할 일");
      if (k === "ready") return st === "review" ? flowSet("ai", "prep", "AI 준비 — 내부에서 진행 가능(승인 · 완료 아님)") : flowSet("ai", "can", "내부에서 진행할 수 있는 일");
      if (k === "done") return st === "review" ? flowSet("ai", "prep", "자료 준비 마침 — 확정 전 자료(승인 · 태스크 완료 아님)") : false;
      return false;
    };
    if (st === "error") set("do", "error", "오류", reason || step);
    else if (st === "blocked") { if (!flowRoute()) set("do", "ext", "밖에서 할 일 남음", "직접: " + (step || sum)); }
    else if (st === "accepted") set("ai", "done", "확정됨", sum || step);
    else if (st === "running") set("ai", "run", "처리 중", step || reason);
    else if (st === "ready" || st === "waiting") {
      if (flowRoute()) { /* flow 가 정한 자리 */ }
      else if (FINISH.test(reason)) set("do", "finish", "마무리는 직접", reason);
      else if (POINT.test(reason)) set("ref", "ref", "다른 항목에서 봄", reason);
      else set("ai", "wait", /^판정 대기/.test(reason) ? "판정 대기" : /^멈춤/.test(reason) ? "멈춤" : "AI 차례 대기", reason || step);
    } else if (st === "review") {
      var formD = FORM_DECIDE.test(reason), formA = FORM_ASKS.test(reason);
      var oldReco = !A.found && RECO.test(sum) && !blankCand;
      if (x.ask && !x.ask.ok && (!F || F.kind === "direction")) set("ref", "wait", "아직 결재로 올리지 않음", x.ask.why || "");   /* 2026-12-27 — 맥락 · 원문이 모자란 물음은 내 결정에 올리지 않는다 */
      else if (flowRoute()) { /* flow 가 정한 자리 — 아래 글 읽기 갈래는 건너뛴다 */ }
      else if (practice(x)) set("do", "learn", "실습 — 직접 해 보는 일", step || sum);
      else if (own.length) set("decide", "pick", "동욱만 정할 것 " + own.length + "개(사업 방향 · 정책 · 지출 · 바깥 관문)", "결정: " + own.join(" · "));
      else if (learnP.length) set("do", "learn", "실습 — 배울 것 고르기", "실습: " + learnP.join(" · "));
      else if (formD && !A.found && !blankCand && DECIDE_W.test(step)) set("decide", "pick", "맥이 판단 단계로 표시", step);
      else if (oldReco) set("decide", "pick", "AI 추천안 — 승인 또는 수정", sum);
      else if (lackHit) set("do", "data", qs.length && lackHit.indexOf("질문: ") === 0 ? "답할 질문" : "자료가 없어 AI가 멈춘 곳", lackHit);
      else if (FIELD.test(sig)) set("do", "field", "현장 · 바깥 확인", first(FIELD, actsT.concat(O)) || step);
      else if (CHECK.test(sig)) set("do", "check", "실측 · 대조", first(CHECK, actsT.concat(O)) || step);
      else if (((formD || formA) && !A.found) || A.acts.length) set("do", "hand", "직접 할 몫이 남음", actsT[0] || step);
      else if (REF_STEP.test(step)) set("ref", "ref", "현황 정리", sum || step);
      else if (aiP.length) set("ai", "prep", "AI 준비 — 내부 시험 · 검증 방법은 AI 담당(승인 · 완료 아님)", "AI 담당 · " + aiP.join(" · "));
      else set("ai", "prep", "AI 준비 — 내 몫 없이 써도 되는 자료(승인 · 완료 아님)", sum || step);
      if (aiP.length && r.sub !== "prep") tag("AI 담당 " + aiP.length);
      if (blankCand) tag("빈 후보 표 · 고를 것 없음");
      if (r.later.length) tag("뒤에 정할 것 " + r.later.length);
      if (qs.length && r.sub !== "data") tag("답할 질문 " + qs.length, "warn");
      if (/^⚠/.test(reason)) tag("노트가 바뀜", "warn");
    }
    if (r.lack && r.sub !== "data") tag("자료 필요", "warn");
    if (prepared.length) tag("다음 초안 " + prepared.length + " · 확정 전");
    if (r.prep && r.lane !== "ai") tag(st === "blocked" ? "준비만 함 · 실행 안 함" : "AI 준비자료", "");
    if (!r.line) r.line = cut(sum || step || reason, 140);
    return r;
  }

  /* 판 전체 → { by: { decide: [항목…] … }, n, sub: { "do:ext": n … }, lack, ext, err, prep, prepMine } — 항목마다 x.lane 을 붙인 얕은 사본 */
  function board(items) {
    var by = { decide: [], do: [], ai: [], ref: [] }, n = { all: 0, decide: 0, do: 0, ai: 0, ref: 0 }, sub = {}, c = { lack: 0, ext: 0, err: 0, prep: 0, prepMine: 0 };
    (items || []).forEach(function (x) {
      var L = lane(x), y = Object.assign({}, x, { lane: L });
      by[L.lane].push(y); n[L.lane]++; n.all++;
      var k = L.lane + ":" + L.sub; sub[k] = (sub[k] || 0) + 1;
      if (L.lack) c.lack++; if (x.state === "blocked") c.ext++; if (x.state === "error") c.err++;
      if (L.prep || x.state === "accepted") { c.prep++; if (L.lane === "decide" || L.lane === "do") c.prepMine++; }
    });
    Object.keys(by).forEach(function (k) { by[k].sort(function (a, b) { return (SUB_RANK[k + ":" + a.lane.sub] - SUB_RANK[k + ":" + b.lane.sub]) || (b.updatedAt || 0) - (a.updatedAt || 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); }); });
    return { by: by, n: n, sub: sub, lack: c.lack, ext: c.ext, err: c.err, prep: c.prep, prepMine: c.prepMine };
  }
  function subsOf(B, laneId) {
    return SUBS[laneId].map(function (s) { return { id: s[0], label: s[1], n: B.sub[laneId + ":" + s[0]] || 0 }; }).filter(function (s) { return s.n; });
  }

  /* ---------- ⏱ 화면 체류 — 1주 시험(이 기기만) ----------
     rec = { v: 1, days: { "YYYY-MM-DD": { vis: ms, act: ms, open: { decide, do, ai, ref }, cmd: { accept, revise, retry, other }, ses: n } } }
     vis = 업무 화면이 보이고(탭 앞 · 창 초점) 있던 시간 · act = 그중 마지막 손길(누름 · 입력 · 스크롤) 60초 안 — 둘 다 「실제 업무 시간」이 아니다. */
  var DW = { KEEP: 14, IDLE: 60 * 1000, STEP_MAX: 15 * 1000, KEY: "brainy-ops-dwell" };
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function dwNorm(rec) {
    var out = { v: 1, days: {} };
    if (!rec || typeof rec !== "object" || rec.v !== 1 || !rec.days || typeof rec.days !== "object") return out;
    Object.keys(rec.days).filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k); }).sort().slice(-DW.KEEP).forEach(function (k) {
      var d = rec.days[k] || {}, num = function (v) { return typeof v === "number" && isFinite(v) && v > 0 ? v : 0; };
      out.days[k] = { vis: num(d.vis), act: num(d.act), ses: num(d.ses),
        open: { decide: num(d.open && d.open.decide), do: num(d.open && d.open.do), ai: num(d.open && d.open.ai), ref: num(d.open && d.open.ref) },
        cmd: { accept: num(d.cmd && d.cmd.accept), revise: num(d.cmd && d.cmd.revise), retry: num(d.cmd && d.cmd.retry), other: num(d.cmd && d.cmd.other) } };
    });
    return out;
  }
  function dwDay(rec, k) {
    if (!rec.days[k]) rec.days[k] = { vis: 0, act: 0, ses: 0, open: { decide: 0, do: 0, ai: 0, ref: 0 }, cmd: { accept: 0, revise: 0, retry: 0, other: 0 } };
    return rec.days[k];
  }
  /* 시간 더하기 — dt 는 마지막 잰 때부터(잠자기 · 탭 뒤로 간 틈은 STEP_MAX 까지만) */
  function dwTick(rec, now, dt, lastInput) {
    dt = Math.max(0, Math.min(dt, DW.STEP_MAX)); if (!dt) return rec;
    var d = dwDay(rec, dayKey(now)); d.vis += dt; if (lastInput && now - lastInput <= DW.IDLE) d.act += dt;
    return rec;
  }
  function dwCount(rec, now, kind, key) {
    var d = dwDay(rec, dayKey(now));
    if (kind === "ses") d.ses++;
    else if (kind === "open" && d.open.hasOwnProperty(key)) d.open[key]++;
    else if (kind === "cmd") d.cmd[d.cmd.hasOwnProperty(key) && key !== "other" ? key : "other"]++;
    var keys = Object.keys(rec.days).sort(); while (keys.length > DW.KEEP) delete rec.days[keys.shift()];
    return rec;
  }
  /* 지난 7일(오늘 포함) 줄과 합계 */
  function dwWeek(rec, now) {
    var rows = [], tot = { vis: 0, act: 0, ses: 0, opens: 0, cmds: 0, days: 0 };
    for (var i = 6; i >= 0; i--) {
      var k = dayKey(now - i * 864e5), d = rec.days[k];
      var opens = d ? d.open.decide + d.open.do + d.open.ai + d.open.ref : 0, cmds = d ? d.cmd.accept + d.cmd.revise + d.cmd.retry + d.cmd.other : 0;
      rows.push({ day: k, vis: d ? d.vis : 0, act: d ? d.act : 0, ses: d ? d.ses : 0, open: d ? d.open : null, opens: opens, cmds: cmds, cmd: d ? d.cmd : null });
      if (d) { tot.vis += d.vis; tot.act += d.act; tot.ses += d.ses; tot.opens += opens; tot.cmds += cmds; if (d.vis) tot.days++; }
    }
    return { rows: rows, tot: tot };
  }
  function mins(ms) { var m = Math.round(ms / 60000); return m < 1 ? (ms > 0 ? "1분 미만" : "0분") : m < 60 ? m + "분" : Math.floor(m / 60) + "시간 " + (m % 60) + "분"; }
  /* 복사용 글 — 날짜 · 시간 · 수만(항목 이름 없음) */
  function dwText(rec, now) {
    var W = dwWeek(rec, now);
    return ["Brainy 홈 업무 화면 체류 (이 기기 · 7일) — 화면이 보인 시간이며 실제 업무 시간이 아님"].concat(W.rows.map(function (r) {
      return r.day + " · 보임 " + mins(r.vis) + " · 조작 " + mins(r.act) + " · 열기 " + r.ses + "번 · 항목 연 수 " + r.opens + (r.open ? " (결정 " + r.open.decide + " · 직접 " + r.open.do + " · AI " + r.open.ai + " · 참고 " + r.open.ref + ")" : "") + " · 보낸 명령 " + r.cmds;
    }), ["합계 · 보임 " + mins(W.tot.vis) + " · 조작 " + mins(W.tot.act) + " · 쓴 날 " + W.tot.days + "일 · 항목 연 수 " + W.tot.opens + " · 보낸 명령 " + W.tot.cmds]).join("\n");
  }

  var api = { LANES: LANES, LANE: LANE, SUBS: SUBS, SUB_LABEL: SUB_LABEL, flowOf: flowOf, flowRows: flowRows, FLOW_KIND: FLOW_KIND, asks: asks, parts: parts, oldAsks: oldAsks, practice: practice, lane: lane, board: board, subsOf: subsOf, pickKind: pickKind, namedOptions: namedOptions,
    DW: DW, dayKey: dayKey, dwNorm: dwNorm, dwTick: dwTick, dwCount: dwCount, dwWeek: dwWeek, dwText: dwText, mins: mins,
    RE: { COND: COND, LACK: LACK, FIELD: FIELD, CHECK: CHECK, RECO: RECO, OWN: OWN, INTERNAL: INTERNAL } };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.OPSL = api;
})(typeof window !== "undefined" ? window : globalThis);
