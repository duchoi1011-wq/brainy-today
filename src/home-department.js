  /* 태스크의 개선 목표와 담당 전환 (2026-12-29).
     · 한 줄(접힘): 🎯 개선 목표(상위 = 전체 절차 · 순서 · 단계 사이 인계 · 최종 검수 / 세부 = 작업 하나의 입력 · 판정 · 출력) · 이번 수정 / 반복 개선 · 담당 전문방.
       펼치면 목표(무엇 · 어떤 스킬 · 왜 · 다음 검수 기준)를 고르거나 고치고, 다음에 하려는 말로 담당 한 곳을 제안, 모든 부서는 「모든 부서 ▸」를 펼칠 때만.
     · 같은 일이면 원래 대화 그대로 담당만 바꾼다 — 대화 문서 · 첨부 · 초안 · 일 번호 · 프로젝트 · 실습/광고 승인 · Slack/T3 연결은 안 건드린다.
       바뀌는 것은 이름표와 다음 AI 요청의 규칙 글(ttCfg.rules → dpRules · dpCtx)뿐. 전환은 발송 · 중지 · 승인 · 자동 실행이 아니고, 담당 에이전트가 실제로 돌았다고 보이지 않는다.
     · 다른 결과물의 기존 일이 같은 프로젝트에 또렷이 하나 있으면 그 일의 원래 대화(#work/talk/id/wk-…)로 가는 길을 먼저(기존 방 먼저) · 여럿이면 후보만 · 돌아오는 길(↩ 출발 일).
       대화 내용은 옮기지 않는다(링크만) · 새 대화 문서를 만들지 않는다.
     · 고른 것은 이 기기에만(localStorage brainy-dept:<wk>) — 일 번호(프로젝트 + 제목)로 묶여 다른 일 · 다른 프로젝트에 섞이지 않는다. 서버 · 설정은 쓰지 않는다.
     · 막는 때: 답하는 중 · 이 대화의 진짜 승인 카드 대기(WT.state().ap — 바꾸기만 막음 · 그 카드로 가는 단추) / 같은 이름 다른 프로젝트 · 보관 · 보류 · 끝 · 과제 연결 부족(원래 담당으로 — 전환이 적용되지 않음).
       안 막는 때(2026-12-30 동욱 「이 승인카드 이오류도 잡고」): 대화의 일반 「정할 것」(WT.state().dec) · 업무판 결정 건(r.state.mine) — 「정할 것이 있어요 · 답하러 가기」만 보이고 다음 작업용 담당 · 스킬은 고를 수 있다(원래 카드 · 승인 · 전송은 그대로).
     · 순수 계산(DEPT)은 node 시험에서도 돈다(tests/home/department.cjs). 화면 · 이벤트는 아래 dp*(홈 안에서만). ---------- */
  var DEPT = (function (root) {
    var NODE = typeof module === "object" && module.exports && typeof require === "function";
    var TH = NODE ? require("./talk-hub.js") : root.TALKHUB;
    var LEVEL = { up: "상위", detail: "세부" }, MODE = { once: "이번 수정", repeat: "반복 개선" };
    var LEVEL_HOW = { up: "전체 절차 · 순서 · 단계 사이 인계 · 최종 검수", detail: "작업 하나의 입력 · 판정 · 출력" };
    /* 분류표(work-kinds.json) 낱말이 안 맞을 때만 보는 보조 낱말 — 표는 고치지 않는다(듀엣 분류와 한 표). 「조회값을 고쳐야 돼」 = 앱 값 고치기 */
    var HINT = { dev: ["조회값", "값이 틀", "값이 안", "안 떠", "안 보여", "안 열려", "깨져", "오류", "에러", "고쳐야", "수정해야"], sales: ["응대", "답장", "회신"], subtitle: ["싱크"], script: ["다듬어"] };
    var UP_W = ["전체 흐름", "전체 절차", "흐름 전체", "전 과정", "절차", "순서", "파이프라인", "단계 사이", "인계", "최종 검수", "전체"];
    var DETAIL_W = ["누락", "대조", "판정", "입력값", "출력값", "조회값", "한 칸", "하나만", "특정"];
    var REPEAT_W = ["다음에도", "항상", "매주", "매번", "매일", "매달", "반복", "자동화", "다음부터", "앞으로", "루틴", "템플릿", "양식", "체계"];
    var ONCE_W = ["이번만", "이번", "한 번만", "지금만", "오늘만"];
    var CUT = /\s*(?:→|->|=>|그\s?다음(?:에는|엔|에)?|다음(?:에는|엔|에)?\s|고\s?나서|끝나면|뒤에|후에|하다가|\s중(?:에)?\s)\s*/;
    function nfc(s) { return TH.nfc(s); }
    function str(s, n) { s = nfc(String(s == null ? "" : s)).replace(/\s+/g, " ").trim(); return n && s.length > n ? s.slice(0, n) : s; }
    function has(text, words) { var best = ""; (words || []).forEach(function (w) { if (w.length > best.length && text.indexOf(w) >= 0) best = w; }); return best; }

    /* 다음 담당 제안 — 말을 「→ · 다음 · 중」 마디로 나눠 끝 마디부터 본다(「광고 실습 중 문의 응대」는 문의 응대 · 「대본→자막」은 자막). 한 곳만 */
    function suggest(text, cur, T) {
      text = str(text); if (!text) return null;
      var seg = text.split(CUT).map(function (x) { return x.trim(); }).filter(Boolean);
      for (var i = seg.length - 1; i >= 0; i--) {
        var ids = TH.kindsIn(seg[i], T), id = ids[0] || "", word = "";
        if (!id) Object.keys(HINT).forEach(function (k) { var w = has(seg[i], HINT[k]); if (w.length > word.length && TH.isKind(k, T)) { word = w; id = k; } });
        if (id) return { id: id, same: id === cur, from: seg[i].slice(0, 40) };
      }
      return null;
    }
    function levelGuess(text) { text = str(text); var u = has(text, UP_W), d = has(text, DETAIL_W); return u && !d ? "up" : d && !u ? "detail" : ""; }   /* 둘 다 · 아무것도 아니면 "" — 후보로 */
    function modeGuess(text) { text = str(text); var r = has(text, REPEAT_W), o = has(text, ONCE_W); return r && !o ? "repeat" : o && !r ? "once" : ""; }

    /* 저장 모양 — { v:1, wk, proj, title, from, to, level, mode, what, skill, why, check, recheck:{what,at}|null, at } · 이 일 번호 · 프로젝트 · 제목이 다 맞을 때만 */
    function norm(rec, ctx, T) {
      if (!rec || typeof rec !== "object" || rec.v !== 1 || !ctx) return null;
      if (rec.wk !== ctx.wk || str(rec.proj) !== str(ctx.proj) || TH.key(rec.title) !== TH.key(ctx.title)) return null;
      var to = TH.isKind(rec.to, T) ? rec.to : ctx.from;
      return { v: 1, wk: ctx.wk, proj: str(ctx.proj), title: TH.key(ctx.title), from: ctx.from, to: to,
        level: LEVEL[rec.level] ? rec.level : "", mode: MODE[rec.mode] ? rec.mode : "",
        what: str(rec.what, 120), skill: str(rec.skill, 60), why: str(rec.why, 200), check: str(rec.check, 200),
        team: /^[\w-]{1,40}(?:\/[\w-]{1,40})?$/.test(String(rec.team || "")) ? String(rec.team) : "",
        recheck: rec.recheck && typeof rec.recheck === "object" && str(rec.recheck.what) ? { what: str(rec.recheck.what, 120), at: String(rec.recheck.at || "") } : null, at: String(rec.at || ""),
        pre: rec.pre && typeof rec.pre === "object" ? { to: TH.isKind(rec.pre.to, T) ? rec.pre.to : ctx.from, skill: str(rec.pre.skill, 60), mode: MODE[rec.pre.mode] ? rec.pre.mode : "" } : null };   /* 부서 · 팀을 고르기 전 담당 · 스킬 · 방식 — 「원래대로」가 되돌린다(talk-open 팀 고르기) */
    }
    function blank(ctx) { return { v: 1, wk: ctx.wk, proj: str(ctx.proj), title: TH.key(ctx.title), from: ctx.from, to: ctx.from, level: "", mode: "", what: "", skill: "", why: "", check: "", team: "", recheck: null, at: "" }; }
    function touched(s) { return !!s && (s.to !== s.from || !!(s.level || s.mode || s.what || s.skill || s.why || s.check || s.recheck || s.team)); }
    /* 상위 ↔ 세부 — 세부에서 상위로 돌아오면 그 세부를 전체 절차에 다시 대조하라는 줄(recheck)을 남긴다 */
    function setLevel(s, lv) {
      var o = Object.assign({}, s); if (!LEVEL[lv] && lv !== "") return o;
      if (lv === "up" && s.level === "detail") o.recheck = { what: s.what || s.title, at: new Date().toISOString() };
      if (lv === "detail") o.recheck = null;
      o.level = lv; return o;
    }

    /* 막기 — hard: 전환을 적용하지 않음(원래 담당) · soft: 지금 것은 두고 바꾸기만 막음 · info: 막지 않고 알리기만(정할 것)
       c.ap = 이 대화의 진짜 승인 카드 · c.dec = 이 대화의 일반 정할 것 수 · c.mine = 업무판 결정 건 수 · c.waitMine(옛 값) = 정할 것으로 본다 */
    function lock(c) {
      c = c || {};
      var hard = !c.linked ? "과제 연결이 부족해요 — 이 일의 작업실 방 · 분류를 찾지 못해 원래 담당으로 둬요."
        : c.twin ? "같은 이름의 일이 다른 프로젝트에도 있어요 — 섞이지 않게 담당을 바꾸지 않아요."
        : c.arch ? "보관한 허브의 일이에요 — 원래 담당으로 둬요."
        : c.base === "hold" ? "보류한 일이에요 — 다시 열기 전에는 원래 담당으로 둬요."
        : c.base === "done" ? "끝난 일이에요 — 원래 담당으로 둬요." : "";
      var soft = hard ? "" : c.busy ? "답하는 중이에요 — 끝난 뒤 바꿀 수 있어요."
        : c.ap ? "이 대화에 승인 카드가 기다리는 중이에요 — 그 카드에서 먼저 답해요. 담당을 바꿔 건너뛰지 않아요." : "";
      var n = (+c.dec || 0) + (c.waitMine ? 1 : 0), m = +c.mine || 0;
      var info = hard || soft ? "" : n || m ? "정할 것이 있어요" + (n ? " — 이 대화 " + n + "건" : "") + (m ? (n ? " · " : " — ") + "업무판 " + m + "건" : "") + ". 담당과 스킬은 지금 바꿀 수 있어요." : "";
      return { hard: hard, soft: soft, info: info, ap: !hard && !!c.ap && !c.busy, dec: hard ? 0 : n, mine: hard ? 0 : m };
    }
    function effective(s, c) { return s && !lock(c).hard ? s : null; }

    /* 같은 프로젝트 · 그 전문방의 기존 일(다른 결과물) — 하나면 또렷 · 여럿이면 후보만. 보류 · 끝 · 보관 · 프로젝트 없는 일은 고르지 않음 */
    function candidates(rows, cur, to) {
      var list = [], skip = 0, p = str(cur && cur.proj);
      if (!p) return { one: null, list: [], skip: 0 };
      (rows || []).forEach(function (r) {
        if (!r || r.src !== "task" || r.wk === cur.wk || str(r.proj) !== p) return;
        if ((r.kindId || TH.kindOf(r).id) !== to) return;
        var b = (r.state || TH.stateOf(r)).base; if (r.arch || b === "hold" || b === "done") { skip++; return; }
        list.push({ wk: r.wk, title: TH.key(r.title) });
      });
      return { one: list.length === 1 ? list[0] : null, list: list, skip: skip };
    }
    /* 스킬이 맥 목록에 있나 — 받아 둔 목록(#today/ops/skills 에서 받은 것)이 있을 때만 안다. 여기서 받지 않는다 */
    function skillMark(name, cat) {
      if (!name) return "none";
      if (!cat || !cat.ok || !Array.isArray(cat.items)) return "unknown";
      return cat.items.some(function (x) { return x && x.k === "skill" && str(x.n) === str(name); }) ? "listed" : "missing";
    }
    var MARK = { listed: "맥 목록에 있음", missing: "맥 목록에 없음 — 후보", unknown: "설치 확인 안 함", none: "" };

    /* 다음 AI 요청에 붙는 규칙 — s: 적용할 고른 것(effective) · o: { from, to(kindInfo), wk, mark(스킬 → 표시), soft } */
    function rules(s, o) {
      if (!touched(s)) return [];
      var F = o.from, K = o.to, sw = s.to !== s.from, L = ["[담당 · 개선 목표 — 이 일(" + s.wk + ") 하나에만 · 사용자가 이 기기에서 고름 · 이번 요청부터 적용]"];
      if (sw) {
        L.push("- 원래 담당: " + F.icon + " " + F.label + " → 지금 담당: " + K.icon + " " + K.label + " — 같은 대화 · 같은 일이다. 이번 답부터 지금 담당의 방식 · 스킬 · 검수 기준으로 진행한다.");
        L.push("- 원래 담당이 만든 초안 · 결과는 지우거나 덮지 않는다. 지금 담당 결과는 따로(새 초안) 낸다. 원래 담당 일을 끝났다고 적지 않는다.");
      } else L.push("- 담당: " + K.icon + " " + K.label + "(원래 담당 그대로)");
      /* 🏢 맡을 부서 · 팀(조직도) — 사람이 고른 것만(talk-open.js). 원래 방 · 일 번호는 그대로, 이 부서 · 팀의 방식으로 */
      if (s.team && o.team) L.push("- 맡을 부서 · 팀: " + o.team.label + (o.teamFrom && o.teamFrom !== o.team.label ? " (원래 소속 " + o.teamFrom + ")" : "") + " — 같은 대화 · 같은 일 번호다. 이 부서 · 팀의 일하는 방식 · 스킬로 진행하고, 개선은 방향 결정까지(스킬 · 지침 변경은 제안만 · 사용자가 「넣어」 한 뒤 /log).");
      if (s.level || s.what) L.push("- 개선 목표: " + (s.level ? LEVEL[s.level] + "(" + LEVEL_HOW[s.level] + ")" : "상위 · 세부 안 정함") + (s.what ? " — 「" + s.what + "」" : ""));
      if (s.skill) L.push("- 보완할 스킬 · 절차: " + s.skill + " (" + (o.markText ? o.markText(s.skill) : MARK[o.mark ? o.mark(s.skill) : "unknown"] || "설치 확인 안 함") + ")");
      if (s.why) L.push("- 왜: " + s.why);
      L.push("- 다음 검수 기준: " + (s.check || (K.review && K.review.label ? "「" + K.review.label + "」에서 사람이 검수" : "사람이 검수")) + " — 이 기준으로 결과를 스스로 대조해 보고 블록에 맞음 · 안 맞음을 적는다.");
      if (s.recheck) L.push("- 상위 재검증: 방금 세부 「" + s.recheck.what + "」를 다뤘다 — 그 변경을 전체 절차(순서 · 단계 사이 인계 · 최종 검수)에 대조해 다시 검증하고, 어긋나는 단계를 적는다. 재검증 전에는 반복 개선으로 확정하지 않는다.");
      if (s.mode === "repeat") L.push("- 반복 개선: 같은 일을 다음에도 이렇게 하도록 무엇을 어떻게 바꿀지 제안(바꿀 줄 · 이유 · 검수 기준)까지만 — 스킬 파일 · 지침 · 자동화를 직접 고치거나 설치 · 등록하지 않는다(사용자 확인 뒤 /log).");
      else if (s.mode === "once") L.push("- 이번 수정: 이 태스크의 이번 결과에만 — 스킬 · 절차 · 지침 · 다른 일은 바꾸지 않는다.");
      else L.push("- 이번 수정인지 반복 개선인지 안 정함 — 이번 결과만 다루고, 반복할 만한 점은 후보로만 적는다.");
      L.push((s.team ? "- " + (NODE ? require("./talk-open.js") : root.TOPEN).scopeRule : "- 스킬 이름은 분류표 이름이다.") + " 실제로 읽어 확인하기 전에는 그 스킬이 설치돼 있다 · 썼다고 말하지 않는다. 없으면 「없음 — 후보」로 적는다. 담당 에이전트를 실제로 불렀다고 말하지 않는다." + (o.markText ? " 괄호 안 설치 표시는 맥이 폴더를 확인한 것이다 — 「모름」이면 한 번만 적고 답마다 되풀이하지 않는다." : ""));
      var g = [K.gate ? K.icon + " " + K.label + ": " + K.gate : ""].concat(sw && F.gate ? [F.icon + " " + F.label + "(원래 담당 · 계속 지킴): " + F.gate] : []).filter(Boolean);
      if (g.length) L.push("- 지킬 선(둘이 부딪치면 더 엄격한 쪽): " + g.join(" / "));
      L.push("- 전환은 발송 · 중지 · 승인 · 자동 실행이 아니다. 기존 게시 · 결제 · 광고 · 실습 승인 카드, 초안과 결과를 나누는 절차, 대화 · 첨부 · 일 번호 · 프로젝트 · Slack/T3 연결은 그대로다. 운영 설정을 바꾸지 않는다.");
      L.push("- 다른 결과물의 기존 일로 넘어가야 하면 그 일 번호를 적어 제안만 한다 — 이 대화에서 그 일을 대신 진행하거나 내용을 옮기지 않는다.");
      if (o.rec && REC[o.rec.cls]) L.push("- 업무스킬 추천(제안만 · 자동 적용 금지): " + REC[o.rec.cls] + " — " + o.rec.why + " / " + o.rec.check);
      if (o.soft) L.push("- 지금 막힘: " + o.soft);
      else if (o.info) L.push("- 남은 정할 것(승인 아님): 담당 전환과 따로다 — 그 카드 · 질문은 그대로 두고 사용자가 답한다.");
      return L;
    }
    /* 원래 분류 맥락(TALKHUB.ctxLines — 원래 전문방 기준)을 지금 담당 것으로 바꿔 끼운다. 「자리」 줄은 원래 방 그대로(대화가 사는 곳) — 두 담당의 스킬 · 흐름이 한 글에 같이 서지 않게 */
    function ctxSwap(ctx, origLines, newLines) {
      ctx = String(ctx || ""); var a = (origLines || []).join("\n"); if (!a || ctx.indexOf(a) < 0) return ctx;
      var place = (origLines || []).filter(function (l) { return l.indexOf("- 자리:") === 0; })[0];
      var b = (newLines || []).map(function (l) { return place && l.indexOf("- 자리:") === 0 ? place + " (대화가 사는 원래 방 — 담당만 바뀜)" : l; }).join("\n");
      return ctx.split(a).join(b);
    }
    /* 업무스킬 추천 — 근거: 태스크 · 지금 담당 · 이 대화에서 사용자가 직접 보낸 최근 말(최대 3). 다른 대화 · AI · 명령(/) · 인용(>) · 취소/부정은 뺀다.
       fb: 기존 피드백 신호([{kind, text}]) — 지금 담당과 같은 것만 센다(검수 · 주간 피드백 실제 담당 대조). 결과는 제안만 · 자동 적용 없음. */
    var REC = { once: "이번 수정", patch: "기존 스킬 보완", "new": "새 업무스킬 후보", thin: "근거 부족" };
    var NEG = /(?:취소|하지\s?마|하지\s?말|안\s?해도|아니(?:야|에요|요)?$|말고|그만|됐어|없던\s?일)/;
    function usable(m, talk) { return m && m.role === "user" && (m.direct !== false) && (!talk || m.talk === talk) && typeof m.text === "string" && !/^\s*[\/>]/.test(m.text) && !NEG.test(str(m.text)); }
    function skillRec(o) {
      o = o || {}; var K = o.kind || {}, sk = K.skills || [], msgs = (o.msgs || []).filter(function (m) { return usable(m, o.talk); }).slice(-3);
      var said = msgs.map(function (m) { return str(m.text, 200); }), text = [str(o.task, 120)].concat(said).filter(Boolean).join(" ");
      var fb = (o.fb || []).filter(function (f) { return f && f.kind === K.id; }).length;
      var who = K.label ? K.label + " 담당" : "지금 담당", chk = "검수: " + (K.review && K.review.label ? "「" + K.review.label + "」에서 " : "") + who + "의 결과를 직접 확인";
      if (!said.length && fb < 2) return { cls: "thin", why: "이 대화에서 직접 보낸 말이 없어요", check: chk, auto: false };
      var last = said[said.length - 1] || "";
      if (modeGuess(last) === "once" || /이번만|이번 건만/.test(last)) return { cls: "once", why: "이번 결과만 수정해 달라는 요청", check: chk, auto: false };
      if (/새\s*(업무\s*)?스킬|기존에\s*없는\s*(일|절차)/.test(last)) return { cls: "new", why: "별도 절차 요청 · 기존 스킬로 가능한지 먼저 확인", check: chk, auto: false };
      var rep = modeGuess(last) === "repeat" || /기존\s*(스킬|절차).*보완/.test(last) || fb >= 2 || o.repeat, hit = sk.filter(function (n) { return text.indexOf(n) >= 0; })[0] || "";
      if (!rep) return { cls: "once", why: "반복 신호 없음 — 이 태스크 결과만", check: chk, auto: false };
      if (hit || sk.length) return { cls: "patch", skill: hit || sk[0], why: (fb >= 2 ? "같은 담당 피드백 " + fb + "번" : "반복 요청") + " — 「" + (hit || sk[0]) + "」 보완", check: chk, auto: false };
      return { cls: "new", why: (fb >= 2 ? "같은 담당 피드백 " + fb + "번" : "반복 요청") + " — 이 담당에 맞는 스킬 없음", check: chk, auto: false };
    }
    /* 상단 이름표 — 프로젝트 · 지금 담당이 먼저, 원래 방은 「대화 자리」로만(현재 담당처럼 보이지 않게) */
    function head(proj, F, K) { var p = str(proj, 40); return (p ? "📁 " + p + " · " : "") + "지금 담당 " + K.icon + " " + K.label + (F && F.id !== K.id && F.label !== K.label ? " · 대화 자리: " + F.label + " 방" : ""); }
    var api = { REC: REC, skillRec: skillRec, head: head, LEVEL: LEVEL, MODE: MODE, LEVEL_HOW: LEVEL_HOW, HINT: HINT, suggest: suggest, levelGuess: levelGuess, modeGuess: modeGuess, norm: norm, blank: blank, touched: touched, setLevel: setLevel,
      lock: lock, effective: effective, candidates: candidates, skillMark: skillMark, MARK: MARK, rules: rules, ctxSwap: ctxSwap };
    if (NODE) module.exports = api;
    if (root) root.DEPT = api;
    return api;
  })(typeof window !== "undefined" ? window : globalThis);

  /* ---------- 화면 · 이벤트 (홈 안에서만 — S · ttBox · thRows · WT 를 쓴다) ---------- */
  if (typeof S === "object" && S) { S.dpOpen = S.dpOpen || {}; S.dpAll = S.dpAll || {}; S.dpPick = S.dpPick || {}; }   /* node 시험(require)에는 S 가 없다 */
  var DP_LS = "brainy-dept:", DP_BACK = "brainy-dept-back";
  function dpGet(k, d, ss) { try { var v = (ss ? sessionStorage : localStorage).getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function dpPut(k, v, ss) { try { var st = ss ? sessionStorage : localStorage; if (v == null) st.removeItem(k); else st.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* 이 태스크의 맥락 — 원래 분류(thRowOf = 업무 대화와 같은 대조: 광고 과 · 강의 자료 이름 › 제목 › 다음 걸음 › 프로젝트) · 막을 까닭 */
  function dpCtx0(name) {
    var r = typeof thRowOf === "function" ? thRowOf(name) : null, p = pwByName(name), t = taskByKey(name);
    /* 이 대화의 마지막 답 — 진짜 승인(ap)만 막고, 일반 정할 것(dec)은 알리기만. 업무판 결정 건(r.state.mine)도 알리기만 */
    var ws = null; try { if (WT.cur() && p && WT.cur() === TTR.doc(p)) ws = WT.state({ turns: WT.turns() }, TTR.adId(p.ad) ? hprWait : TTR.wait); } catch (e) {}
    // 실습 자료를 묻는 ask는 일반 질문이고 approve만 승인 대기다.
    var approve = !!(ws && ws.k === "mine" && ws.ap && ws.ai && TTR.wait(String(ws.ai.content || "")));
    var busy = false; try { busy = !!(WT.busy() && p && WT.cur() === TTR.doc(p)); } catch (e) {}
    return { r: r, p: p, t: t, wk: r ? r.wk : "", proj: r ? r.proj : "", title: r ? r.title : name, from: r ? r.kindId : "general",
      lk: { linked: !!(r && p && t), twin: dpTwin(name), arch: !!(r && r.arch), base: r ? r.state.base : "", busy: busy, ap: approve, dec: ws && ws.k === "mine" && !approve ? ((ws.dec || []).length || (ws.ap ? 1 : 0)) : 0, mine: r ? r.state.mine : 0 } };
  }
  /* 같은 이름 · 다른 프로젝트 — 태스크 목록(tasksAll)은 이름 하나로 합치므로 받은 원재료(밤 목록 · 허브 · 작업실)에서 프로젝트를 센다. 줄임 이름은 같은 프로젝트(sameProj) · 프로젝트 없는 줄은 안 셈 */
  function dpTwin(name) {
    var k = nfKey(name), ps = [], add = function (raw) { raw = String(raw || "").trim(); if (raw && !ps.some(function (q) { return sameProj(q, raw); })) ps.push(raw); };
    ((S.main && S.main.tasks) || []).forEach(function (t) { if (nfKey(t.title) === k) add(t.project); });
    Object.keys(S.proj || {}).forEach(function (id) { var P = S.proj[id] || {}; (P.tasks || []).concat(P.done || []).forEach(function (t) { if (nfKey(t.title) === k) add(P.name); }); });
    if (S.pw && S.pw.by) Object.keys(S.pw.by).forEach(function (y) { var x = S.pw.by[y]; if (x && nfKey(x.name || y) === k) add(x.project); });
    return ps.length > 1;
  }
  function dpSel(c) {
    if (!c.wk) return null;
    var s = DEPT.norm(dpGet(DP_LS + c.wk, null), c) || DEPT.blank(c);
    if (s.team && s.skill && !TOPEN.scoped(thOrgD(), s.team, s.skill)) s.skill = "";
    return s;
  }
  function dpScopedKind(s) {
    var k = TALKHUB.kindInfo(s.to);
    return s.team ? Object.assign({}, k, { skills: TOPEN.teamSkills(thOrgD(), s.team).map(function (x) { return x.id; }) }) : k;
  }
  function dpSave(c, s, explicit) {
    s = Object.assign({}, s, { at: new Date().toISOString() });
    var saved = s;
    if (s.team && !s.skill && !explicit && TOPEN.unavailable(thOrgD(), s.team)) {
      var prior = DEPT.norm(dpGet(DP_LS + c.wk, null), c);
      if (prior && prior.team === s.team && prior.skill) saved = Object.assign({}, s, { skill: prior.skill });
    }
    dpPut(DP_LS + c.wk, DEPT.touched(saved) ? saved : null);
    return s;
  }
  /* 스킬 있는 곳 — 맥 org.skillSt(skill-make.js) · 이 일의 팀(고른 팀 › 원래 소속) 먼저. 칸마다 「설치 확인 안 함」을 되풀이하지 않는다 */
  function dpTeamPath(c, s) { var org = typeof thOrgD === "function" ? thOrgD() : null; if (!org || typeof TOPEN === "undefined") return ""; return (s && s.team && TOPEN.team(org, s.team) ? s.team : "") || (c && c.r ? TOPEN.ownTeam(org, c.r) : "") || ""; }
  function dpMark(n, team) { return typeof skmMark === "function" ? skmMark(n, team) : DEPT.skillMark(n, S.abCat); }
  /* 새 스킬 · 합치기 칸에 넘길 맥락 — 이 일 번호 · 팀 · 대화 문서만 */
  function dpSkm(c, s, K, L) {
    var tm = dpTeam(c, s), team = dpTeamPath(c, s);
    return { where: (c.proj ? c.proj + " › " : "") + noT(c.title) + " (" + c.wk + ")" + (tm.team ? " · " + tm.team.label : ""), team: team, doc: c.p ? TTR.doc(c.p) : "",
      skills: (K.skills || []).slice(), check: s.check || (K.review && K.review.label ? "「" + K.review.label + "」에서 사람이 검수" : ""), kindLabel: K.label, lock: L, base: c.lk.base };
  }
  /* ttCfg.rules 가 보낼 때마다 부른다 — 지금 값으로 */
  function dpRecommend(c, K) {
    var doc = c.p && TTR.doc(c.p), msgs = [], repeat = false, fb = [];
    if (doc && !DEPT.lock(c.lk).hard && WT.cur() === doc) {
      var turns = (WT.turns() || []).filter(function (x) { return !FB.turnSkip(x); }).slice(-3);
      var hits = FB.detect(turns, { wk: c.wk, proj: c.proj, skills: K.skills }).cands;
      var ti = turns.length - 1, last = ti >= 0 ? turns[ti].content.trim() : "";
      var hit = hits.filter(function (h) { return h.ti === ti; }).pop();
      if (hit) {
        last = hit.text;
        repeat = hit.cls !== "once";
        if (repeat && hit.n > 1) fb = [{kind: K.id}, {kind: K.id}];
      } else if (/^[\/>\[]|[?？"“”「」]|필요\s*없|안\s*해도|취소|없던\s*걸로|하지\s*마/.test(last) || last.includes(FB.MARK) || last.includes("\x60")) last = "";
      if (last) msgs.push({ role: "user", text: last, talk: doc });
    }
    return DEPT.skillRec({ task: c.title, kind: K, talk: doc, msgs: msgs, repeat: repeat, fb: fb });
  }
  function dpRecHtml(c, s, K) {
    var a = dpRecommend(c, K);
    var purpose = c.r && c.r.state.mine ? "결과 검수 대기" : s.mode === "repeat" ? "스킬 개선 검토" : "검수 기준 확인";
    return '<b>' + esc(purpose) + ' · ' + esc(DEPT.REC[a.cls]) + '</b><br>' + esc(a.why) +
      '<br>' + esc(s.check ? "검수 기준 · " + s.check : a.check);
  }
  function dpLkSig(L) { return [L.hard ? 1 : 0, L.soft ? 1 : 0, L.ap ? 1 : 0, L.dec, L.mine].join("."); }
  function dpRefresh() {
    var box = document.querySelector(".dept-d[open] .dept-rec"); if (!box) return;
    var e = dpWhere(box), c = e && dpCtx0(e.name); if (!c || e.wk !== c.wk) return;
    var dv = box.closest(".dept"); if (dv && dv.getAttribute("data-dept-lk") !== dpLkSig(DEPT.lock(c.lk))) { dpRe(); return; }   /* 그린 뒤 대화가 와서 승인 · 정할 것이 바뀌었으면 — 막 펼친 때라 쓰던 글 없음 */
    var s = DEPT.effective(dpSel(c), c.lk) || DEPT.blank(c);
    var html = dpRecHtml(c, s, dpScopedKind(s));
    if (box.innerHTML !== html) box.innerHTML = html;
  }
  function dpRules(name) {
    var c = dpCtx0(name), s = DEPT.effective(dpSel(c), c.lk); if (!s) return "";
    var rec = dpRecommend(c, dpScopedKind(s));
    if (!DEPT.touched(s) && (rec.cls === "patch" || rec.cls === "new")) return "이전 대화 기준 제안만 · 이번 지시 우선 · 자동 적용 금지: " + DEPT.REC[rec.cls] + " — " + rec.why + " / " + rec.check;
    var tm = dpTeam(c, s);
    var team = dpTeamPath(c, s), LK = DEPT.lock(c.lk);
    var L = DEPT.rules(s, { rec: rec, from: TALKHUB.kindInfo(s.from), to: dpScopedKind(s), mark: function (n) { return dpMark(n, team); }, markText: typeof skmMarkText === "function" ? function (n) { return skmMarkText(n, team); } : null, soft: LK.soft, info: LK.info, team: tm.team, teamFrom: tm.from });
    return L.join("\n");
  }
  /* 🏢 고른 부서 · 팀(조직도에 있을 때만)과 원래 소속 이름 — talk-open.js */
  function dpTeam(c, s) {
    var org = typeof thOrgD === "function" ? thOrgD() : null; if (!org || typeof TOPEN === "undefined") return { team: null, from: "" };
    var own = c && c.r ? TOPEN.team(org, TOPEN.ownTeam(org, c.r)) : null;
    return { team: s && s.team ? TOPEN.team(org, s.team) : null, from: own ? own.label : "", own: own };
  }
  function dpCtx(name, ctx) {
    var c = dpCtx0(name), s = DEPT.effective(dpSel(c), c.lk); if (!s || s.to === s.from || !c.r) return ctx;
    return DEPT.ctxSwap(ctx, TALKHUB.ctxLines(c.r), TALKHUB.ctxLines(Object.assign({}, c.r, { kindId: s.to })));
  }
  /* 지금 쓰는 말(대화 칸이 이 일일 때만) › 다음 걸음 */
  function dpSay(c) { var e = document.getElementById("wt-in"); try { if (e && c.p && WT.cur() === TTR.doc(c.p) && e.value.trim()) return e.value; } catch (x) {} return (c.t && c.t.next) || (c.r && c.r.next) || ""; }
  function dpSugHtml(c, cur) {
    var g = DEPT.suggest(dpSay(c), cur);
    if (!g) return '<span class="small muted">다음에 할 일을 입력칸에 쓰면 맞는 담당 한 곳을 제안해요.</span>';
    var K = TALKHUB.kindInfo(g.id);
    if (g.same) return '<span class="small muted">「' + esc(g.from) + '」 — 지금 담당(' + K.icon + " " + esc(K.label) + ")이 맞아요.</span>";
    return '<button type="button" class="chip dept-sugb" data-dept="pick" data-to="' + esc(g.id) + '" title="「' + esc(g.from) + '」 에서 찾은 담당 — 누르면 고를 수 있어요">제안 · ' + K.icon + " " + esc(K.label) + " ▸</button>";
  }
  function dpLine(s, F, K) {
    var g = s.level ? DEPT.LEVEL[s.level] + (s.what ? " 「" + clip(s.what, 24) + "」" : "") : "개선 목표 안 정함";
    return '<span class="dept-head">' + esc(DEPT.head(s.proj, null, K)) + (s.to !== s.from ? ' <span class="dept-who">(원래 ' + F.icon + ")</span>" : "") + '</span><span>🎯 ' + esc(g) + (s.mode ? " · " + DEPT.MODE[s.mode] : "") + (s.recheck ? " · ↺ 상위 재검증" : "") + "</span>";
  }
  /* 담당을 골랐을 때 — 같은 프로젝트에 다른 결과물의 기존 일이 있으면 그 원래 대화 먼저, 여기서 바꾸기는 다음 */
  function dpPickHtml(c, s, to) {
    var K = TALKHUB.kindInfo(to), C = DEPT.candidates(typeof thRows === "function" ? thRows() : [], { wk: c.wk, proj: c.proj }, to), h = '<div class="dept-pick" role="group" aria-label="' + esc(K.label) + ' 담당 고르기">';
    if (C.one) h += '<a class="btn" href="' + esc(thIdHref(C.one.wk)) + '" data-dept="go" data-wk="' + esc(C.one.wk) + '">↗ 같은 프로젝트의 기존 일 「' + esc(clip(C.one.title, 30)) + '」 원래 대화로</a><span class="small muted">다른 결과물이면 그 일 대화에서 해요 · 내용은 옮기지 않아요.</span>';
    else if (C.list.length) h += '<p class="small">같은 프로젝트에 ' + esc(K.label) + " 일이 " + C.list.length + '개 — 어느 일인지 또렷하지 않아 후보만 보여요.</p><div class="dept-cands">' + C.list.slice(0, 6).map(function (x) { return '<a class="chip" href="' + esc(thIdHref(x.wk)) + '" data-dept="go" data-wk="' + esc(x.wk) + '">' + esc(clip(x.title, 28)) + " ↗</a>"; }).join("") + "</div>";
    h += '<button type="button" class="btn primary" data-dept="set" data-to="' + esc(to) + '">같은 일 — 이 대화에서 ' + K.icon + " " + esc(K.label) + ' 담당으로</button><button type="button" class="btn quiet" data-dept="unpick">그만</button>';
    return h + "</div>";
  }
  function dpBody(c, s, F, K, L) {
    var dis = L.hard || L.soft ? " disabled" : "", h = "";
    if (L.hard || L.soft) h += '<p class="small dept-lock" role="status">🔒 ' + esc(L.hard || L.soft) + (L.ap ? ' <button type="button" class="btn quiet" data-dept="card">승인 카드로 가기</button>' : "") + "</p>";
    else if (L.info) h += '<p class="small dept-info" role="status">✋ ' + esc(L.info) + (L.dec ? ' <button type="button" class="btn quiet" data-dept="card">답하러 가기</button>' : "") +
      (L.mine && c.r && c.r.opsId && typeof opsHref === "function" ? ' <a class="btn quiet" href="' + esc(opsHref(c.r.opsId)) + '">업무판에서 답하기</a>' : "") + "</p>";
    /* 담당 바꾸기 — 펼치면 맨 먼저(2026-12-29 「담당 변경 조작 명확히」) · 제안 한 곳 · 모든 부서는 펼칠 때만 */
    h += '<div class="dept-who-b"><span class="small"><b>담당 바꾸기</b> · 지금 ' + K.icon + " " + esc(K.label) + (s.to !== s.from ? " · 원래 " + F.icon + " " + esc(F.label) : " · 원래 분류") + '</span><span class="dept-sug" aria-live="polite">' + (dis ? "" : dpSugHtml(c, s.to)) + "</span></div>";
    if (!dis && S.dpPick[c.wk]) h += dpPickHtml(c, s, S.dpPick[c.wk]);
    if (!dis) h += '<details class="dept-all" data-dept-all="' + esc(c.wk) + '"' + (S.dpAll[c.wk] ? " open" : "") + "><summary>" + (S.dpAll[c.wk] ? "모든 부서 접기 ▴" : "모든 부서 ▸") + "</summary>" + '<div class="dept-list">' + TALKHUB.table().order.map(function (id) { var X = TALKHUB.kindInfo(id); return '<button type="button" class="chip" data-dept="pick" data-to="' + esc(id) + '" aria-pressed="' + (id === s.to) + '">' + X.icon + " " + esc(X.label) + (id === s.from ? " · 원래" : "") + "</button>"; }).join("") + "</div>" + "</details>";
    var acts = [];
    if (!dis && s.to !== s.from) acts.push('<button type="button" class="btn" data-dept="back">↩ 원래 담당(' + F.icon + " " + esc(F.label) + ")으로</button>");
    if (!dis && DEPT.touched(s)) acts.push('<button type="button" class="btn quiet" data-dept="reset">처음대로(목표 · 담당 지우기)</button>');
    h += acts.length ? '<div class="row dept-acts">' + acts.join("") + "</div>" : "";
    h += '<div class="small"><b>' + esc(c.proj || "단독 업무") + ' › ' + esc(noT(c.title)) + '</b><br>원래 방 ' + esc(F.label) + ' · 지금 담당 ' + esc(K.label) +
      '<br>절차 · ' + esc(K.how || K.out || "결과 확인") + '<br>스킬 후보 · ' + esc(s.skill || (K.skills || []).join(" · ") || "아직 없음") +
      (c.r && c.r.next ? '<br>다음 · ' + esc(noT(c.r.next)) : "") + '</div><div class="dept-rec small">' + dpRecHtml(c, s, K) + '</div>';
    h += '<p class="small muted dept-note">추천 · 담당은 다음 요청의 기준만 바꿔요 — 같은 대화 · 초안 · 일 번호 · 승인 그대로, 보내기 · 승인 · 자동 실행 아님. 그 부서 에이전트가 실제로 맡아 돈 것은 아니에요.</p>';
    /* 개선 목표 — 업무 방식이 먼저 */
    var guess = DEPT.levelGuess([c.title, c.t && c.t.next].join(" ")), mg = DEPT.modeGuess([c.title, c.t && c.t.next].join(" "));
    h += '<fieldset class="dept-goal"' + dis + '><legend>🎯 무엇을 개선하나</legend><div class="dept-seg" role="group" aria-label="상위 · 세부">' +
      ["up", "detail"].map(function (v) { return '<button type="button" class="chip" data-dept="level" data-v="' + v + '" aria-pressed="' + (s.level === v) + '" title="' + esc(DEPT.LEVEL_HOW[v]) + '">' + DEPT.LEVEL[v] + (guess === v && !s.level ? " · 추천" : "") + "</button>"; }).join("") +
      '<span class="small muted">' + esc(s.level ? DEPT.LEVEL_HOW[s.level] : guess ? "추천은 후보예요 — 눌러야 정해져요" : "상위 = 전체 절차 · 인계 · 최종 검수, 세부 = 작업 하나") + "</span></div>" +
      '<div class="dept-seg" role="group" aria-label="이번 수정 · 반복 개선">' + ["once", "repeat"].map(function (v) { return '<button type="button" class="chip" data-dept="mode" data-v="' + v + '" aria-pressed="' + (s.mode === v) + '">' + DEPT.MODE[v] + (mg === v && !s.mode ? " · 추천" : "") + "</button>"; }).join("") + "</div>";
    h += '<label class="dept-f"><span>무엇(절차 · 작업 이름)</span><input data-ime="1" data-dept-f="what" maxlength="120" value="' + esc(s.what) + '" placeholder="예: 주간 광고 보고 전체 흐름 · 문의 접수 누락 대조"></label>';
    var sk = K.skills || [], team = dpTeamPath(c, s), skl = function (n) { var tg = typeof skmTag === "function" ? skmTag(n, team) : DEPT.MARK[dpMark(n, team)]; return (typeof skmName === "function" ? skmName(n) : n) + (tg ? " — " + tg : ""); };
    h += '<label class="dept-f"><span>보완할 스킬</span><select data-dept-f="skill"><option value="">스킬 없음 · 절차만</option>' + sk.map(function (n) { return '<option value="' + esc(n) + '"' + (s.skill === n ? " selected" : "") + ">" + esc(skl(n)) + "</option>"; }).join("") +
      (s.skill && sk.indexOf(s.skill) < 0 ? '<option value="' + esc(s.skill) + '" selected>' + esc(skl(s.skill)) + " · 이 담당 표에 없음</option>" : "") + "</select></label>" + (typeof skmNote === "function" && sk.length ? skmNote() : "");
    h += '<label class="dept-f"><span>왜</span><input data-ime="1" data-dept-f="why" maxlength="200" value="' + esc(s.why) + '" placeholder="예: 문의가 보고에서 빠짐"></label>';
    h += '<label class="dept-f"><span>다음 검수 기준</span><input data-ime="1" data-dept-f="check" maxlength="200" value="' + esc(s.check) + '" placeholder="' + esc(K.review && K.review.label ? "「" + K.review.label + "」에서 사람이 검수" : "사람이 검수") + '"></label>';
    if (s.recheck) h += '<p class="small dept-re">↺ 세부 「' + esc(clip(s.recheck.what, 40)) + '」 뒤 상위 재검증 — 다음 요청에 전체 절차 대조를 붙여요. <button type="button" class="btn quiet" data-dept="redone">재검증 줄 지우기</button></p>';
    h += "</fieldset>";
    /* 🔗 합치기 추천(고침 · 실패 신호가 있을 때만) · ＋ 새 스킬 만들기 — home-skillmake.js. 끝 · 보류 · 보관 · 연결 부족엔 없음 */
    if (!L.hard && typeof skmBoxHtml === "function") { var so = dpSkm(c, s, K, L); h += skmMergeHtml(c.wk, so) + (L.soft ? "" : skmBoxHtml(c.wk, so)); }
    return h;
  }
  /* 승인 카드 · 정할 것으로 — 이 일 대화 칸의 마지막 답(카드가 있는 곳)으로 옮기기만. 누르기 · 승인은 거기서 직접 */
  function dpGoCard() {
    var w = document.getElementById("wt"), ms = w ? w.querySelectorAll(".wt-msgs > *") : [], last = ms.length ? ms[ms.length - 1] : null;
    if (!last) { dpToast("대화 칸을 열어 마지막 답의 카드를 봐 주세요."); return; }
    try { last.scrollIntoView({ block: "center" }); } catch (e) {}
    last.classList.add("th-hl"); setTimeout(function () { last.classList.remove("th-hl"); }, 1600);
  }
  /* ttBox 안 한 줄 — 펼친 칸(.tt.on)에서만 보임(home-department.css). 업무 · 강의 칸(태스크 없는 것)은 없음 */
  function dpBar(name) {
    var c = dpCtx0(name); if (!c.wk) return "";
    var s0 = dpSel(c), L = DEPT.lock(c.lk), s = L.hard ? DEPT.blank(c) : s0, F = TALKHUB.kindInfo(s.from), K = dpScopedKind(s), open = !!S.dpOpen[c.wk];
    var back = dpGet(DP_BACK, null, true), bk = back && back.to === c.wk && back.from && back.from.wk !== c.wk ? '<a class="btn quiet dept-ret" href="' + esc(thIdHref(back.from.wk)) + '" data-dept="ret">↩ 출발 일 「' + esc(clip(back.from.title, 24)) + "」로</a>" : "";
    return '<div class="dept" data-dept-wk="' + esc(c.wk) + '" data-dept-n="' + esc(name) + '" data-dept-lk="' + dpLkSig(L) + '">' + bk + '<details class="dept-d" data-dept-open="' + esc(c.wk) + '"' + (open ? " open" : "") + '><summary class="dept-s">' + dpLine(s, F, K) + (L.ap ? '<span class="pill">승인 대기</span>' : "") + (L.hard && DEPT.touched(s0) ? ' <span class="small muted">· 원래 담당으로 둠</span>' : "") + '<span class="dept-fx">' + (open ? "접기 ▴" : "담당·목표 바꾸기 ▾") + "</span></summary>" + '<div class="dept-b">' + dpBody(c, s, F, K, L) + "</div>" + "</details></div>";
  }
  function dpToast(m) { if (typeof ttToast === "function") ttToast(m); }
  function dpRe() { if (typeof softRender === "function") softRender(); else render(); }
  function dpWhere(t) { var e = t.closest(".dept"); return e ? { wk: e.getAttribute("data-dept-wk"), name: e.getAttribute("data-dept-n") } : null; }
  function dpAct(t) {
    var a = t.getAttribute("data-dept"), w = dpWhere(t); if (!w) return;
    var c = dpCtx0(w.name); if (c.wk !== w.wk) return;
    if (a === "ret") { dpPut(DP_BACK, null, true); return; }   /* 링크가 옮긴다 */
    if (a === "card") { if (t.closest(".wt-ib") && typeof wtRevealChat === "function") wtRevealChat(w.name); dpGoCard(); return; }   /* 잠겨 있어도 카드로 가는 길은 연다 */
    if (a === "go") { dpPut(DP_BACK, { from: { wk: c.wk, title: c.title }, to: t.getAttribute("data-wk"), at: Date.now() }, true); S.dpPick[c.wk] = ""; return; }   /* 출발 일 기억 — 이 탭에만 · 대화 내용은 안 옮김 */
    var L = DEPT.lock(c.lk), s = dpSel(c);
    if (a === "unpick") { S.dpPick[c.wk] = ""; dpRe(); return; }
    if (L.hard || L.soft) { dpToast(L.hard || L.soft); dpRe(); return; }   /* 화면이 늦게 바뀌었어도 누를 때 다시 본다 */
    if (a === "pick") { var to = t.getAttribute("data-to"); if (!TALKHUB.isKind(to)) return; if (to === s.to) { S.dpPick[c.wk] = ""; dpRe(); return; }
      if (to === s.from) { dpSave(c, Object.assign({}, s, { to: s.from, skill: s.team || TALKHUB.kindInfo(s.from).skills.indexOf(s.skill) >= 0 ? s.skill : "" })); S.dpPick[c.wk] = ""; dpToast("원래 담당으로 돌아왔어요."); dpRe(); return; }
      var C = DEPT.candidates(thRows(), { wk: c.wk, proj: c.proj }, to);
      if (!C.list.length) { s = dpSave(c, Object.assign({}, s, { to: to, skill: s.team || TALKHUB.kindInfo(to).skills.indexOf(s.skill) >= 0 ? s.skill : "" })); S.dpPick[c.wk] = ""; dpToast(TALKHUB.kindInfo(to).label + " 담당으로 — 다음 요청부터 적용돼요."); }
      else S.dpPick[c.wk] = to;   /* 기존 방 먼저 — 고르게 */
      dpRe(); return; }
    if (a === "set") { var to2 = t.getAttribute("data-to"); if (!TALKHUB.isKind(to2)) return; dpSave(c, Object.assign({}, s, { to: to2, skill: s.team || TALKHUB.kindInfo(to2).skills.indexOf(s.skill) >= 0 ? s.skill : "" })); S.dpPick[c.wk] = ""; dpToast(TALKHUB.kindInfo(to2).label + " 담당으로 — 같은 대화, 다음 요청부터 적용돼요."); dpRe(); return; }
    if (a === "back") { dpSave(c, Object.assign({}, s, { to: s.from, skill: s.team || TALKHUB.kindInfo(s.from).skills.indexOf(s.skill) >= 0 ? s.skill : "" })); S.dpPick[c.wk] = ""; dpToast("원래 담당으로 돌아왔어요."); dpRe(); return; }
    if (a === "reset") { dpPut(DP_LS + c.wk, null); S.dpPick[c.wk] = ""; dpRe(); return; }
    if (a === "level") { var v = t.getAttribute("data-v"); dpSave(c, DEPT.setLevel(s, s.level === v ? "" : v)); dpRe(); return; }
    if (a === "mode") { var m = t.getAttribute("data-v"); dpSave(c, Object.assign({}, s, { mode: s.mode === m ? "" : m })); dpRe(); return; }
    if (a === "redone") { dpSave(c, Object.assign({}, s, { recheck: null })); dpRe(); return; }
  }
  /* 글 칸 — 쓰는 중엔 다시 그리지 않고(data-ime) 칸을 떠날 때(change) 이 일에만 저장 · 한 줄 요약만 고친다 */
  function dpField(e) {
    var f = e.getAttribute("data-dept-f"), w = dpWhere(e); if (!w) return;
    var c = dpCtx0(w.name); if (c.wk !== w.wk) return;
    var L = DEPT.lock(c.lk); if (L.hard || L.soft) { dpToast(L.hard || L.soft); return; }
    var s = dpSel(c), o = {}; o[f] = e.value; s = dpSave(c, DEPT.norm(Object.assign({}, s, o), c) || s, f === "skill");
    var sm = e.closest(".dept").querySelector(".dept-s"), F = TALKHUB.kindInfo(s.from), K = dpScopedKind(s);
    if (sm) { var fx = sm.querySelector(".dept-fx"); sm.innerHTML = dpLine(s, F, K); if (fx) sm.appendChild(fx); }
  }
  var dpT = 0;
  if (typeof document !== "undefined") {
    document.addEventListener("click", function (ev) {
      var t = ev.target.closest && ev.target.closest("[data-dept]"); if (!t || !app.contains(t)) return;
      if (t.tagName !== "A") ev.preventDefault();
      dpAct(t);
    });
    document.addEventListener("toggle", function (ev) {
      var d = ev.target; if (!d || !d.getAttribute) return;
      var k = d.getAttribute("data-dept-open"), a = d.getAttribute("data-dept-all");
      if (k != null) { S.dpOpen[k] = d.open; if (d.open) dpRefresh(); var fx = d.querySelector(".dept-fx"); if (fx) fx.textContent = d.open ? "접기 ▴" : "담당·목표 바꾸기 ▾"; if (!d.open && S.dpPick[k]) { S.dpPick[k] = ""; var pk = d.querySelector(".dept-pick"); if (pk) pk.remove(); } }   /* 다시 그리지 않음 — 쓰던 글 · 한글 조합 그대로 */
      if (a != null) { S.dpAll[a] = d.open; var sa = d.querySelector("summary"); if (sa) sa.textContent = d.open ? "모든 부서 접기 ▴" : "모든 부서 ▸"; }
    }, true);
    document.addEventListener("change", function (ev) { var e = ev.target; if (e && e.getAttribute && e.getAttribute("data-dept-f") && app.contains(e)) dpField(e); });
    /* 입력칸에 쓰는 말로 제안만 고친다(다시 그리지 않음 · 한글 조합 중엔 건너뜀) */
    document.addEventListener("input", function (ev) {
      if (!ev.target || ev.target.id !== "wt-in" || ev.isComposing) return;
      clearTimeout(dpT); dpT = setTimeout(function () {
        var tt = ev.target.closest && ev.target.closest(".tt"), b = tt && tt.querySelector(".dept .dept-sug"), d = b && b.closest(".dept"); if (!b) return;
        var c = dpCtx0(d.getAttribute("data-dept-n")); if (c.wk !== d.getAttribute("data-dept-wk")) return;
        var L = DEPT.lock(c.lk), s = dpSel(c); if (L.hard || L.soft) return;
        b.innerHTML = dpSugHtml(c, s.to);
      }, 350);
    }, true);
  }
