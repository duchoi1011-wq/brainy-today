/* 🧰 스킬 있는 곳 · 새 스킬 만들기 · 기존 스킬에 합치기 — 계산만 (2026-12-30 동욱 「스킬확인 안함이 많은데 그것도 고치고」
   · 「있는 스킬 뿐아니라 스킬생성으로 만들수 있게도 해. 하다가 삐걱한게 있으면 기존거로 결합할수 있게 제안도 해주고」)
   node 시험에서도 돈다(tests/home/skillmake.cjs). 화면 · 누름은 home-skillmake.js.
   · 있는 곳(mark) — 맥 org_app.py(org-6)가 snapshot/main.org.skillSt 에 올린 이름 · 출처 구분만 본다:
       teams{팀 경로: 그 팀 프로젝트 .claude/skills 이름} › common(계정 공통 ~/.claude/skills · 계정 동기화) › store(부서 공통 보관함에만 — 이 맥 계정엔 연결 안 됨).
     팀 것이 먼저. 다른 팀 전용 스킬은 「다른 팀 전용」으로만(섞지 않음). 이 일의 팀을 모르면 팀 스킬이라고 짐작하지 않는다(「팀 모름」).
     자료가 없으면(옛 맥) 「맥 자료 오기 전」 · 맥이 폴더를 못 읽었으면 「불러오기 실패」 — 둘 다 칸마다 되풀이하지 않고 한 줄로만(note).
   · 새 스킬 만들기 — 이름 · 반복 상황 · 원하는 방법 · 검수 기준 → 미리보기 → 사람이 고른 길로만(스킬 후보 저장 · 대화 입력칸에 요청 넣기 · 복사).
     여기서는 스킬 파일을 만들거나 고치거나 켜지 않는다. 이미 있는 이름이면 새로 만들지 않고 합치기로.
   · 합치기 추천 — 이 일 대화에서 내가 직접 보낸 최근 말 중 「고침 · 실패」 신호가 있을 때만. 묻는 말 · 이번만 · 취소 · 명령 · 인용은 빼고,
     끝 · 보류 · 보관 · 연결 부족(hard lock)엔 내지 않는다. 설치된 관련 스킬이 있으면 그 이름 · 근거 · 추가할 줄 · 검수 기준, 없으면 따로 만들기만. */
(function (root) {
  "use strict";
  var NAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
  var MARK = {
    team: { short: "팀 스킬 · 설치됨", long: "이 팀 프로젝트에 설치된 팀 스킬", ok: true },
    common: { short: "공통 · 설치됨", long: "계정 공통으로 설치된 스킬", ok: true },
    store: { short: "후보 · 연결 안 됨", long: "부서 공통 보관함에 원본만 있고 이 맥 계정엔 연결 안 됨 — 후보" },
    other: { short: "후보 · 다른 팀 전용", long: "다른 팀 프로젝트에만 있는 스킬 — 이 일에선 쓰지 않음(후보)" },
    noteam: { short: "후보 · 팀 모름", long: "이 일의 팀을 몰라 팀 스킬인지 확인하지 않음 — 공통엔 없음(후보)" },
    missing: { short: "후보 · 아직 없음", long: "어디에도 없는 스킬 — 후보(만들기 전)" },
    wait: { short: "", long: "설치 여부 모름(맥 자료 오기 전)" },
    fail: { short: "", long: "설치 여부 모름(맥이 스킬 폴더를 못 읽음)" }
  };
  function nfc(s) { s = String(s == null ? "" : s); return s.normalize ? s.normalize("NFC") : s; }
  function str(s, n) { s = nfc(s).replace(/\s+/g, " ").trim(); return n && s.length > n ? s.slice(0, n) : s; }
  function names(a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string" && NAME_RE.test(x); }) : []; }

  /* snapshot/main.org.skillSt → { ok, err, common{}, store{}, teams{path:{}} } — 모양이 틀리면 ok:false(지어내지 않음) */
  function stNorm(raw) {
    var o = { ok: false, err: "", common: {}, store: {}, teams: {} };
    if (!raw || typeof raw !== "object" || raw.v !== 1) return o;
    if (raw.err) { o.err = "read"; return o; }
    names(raw.common).forEach(function (n) { o.common[n] = 1; });
    names(raw.store).forEach(function (n) { o.store[n] = 1; });
    if (raw.teams && typeof raw.teams === "object") Object.keys(raw.teams).forEach(function (p) {
      if (!/^[\w-]{1,40}\/[\w-]{1,40}$/.test(p)) return;
      var m = {}; names(raw.teams[p]).forEach(function (n) { m[n] = 1; }); o.teams[p] = m;
    });
    o.ok = true; return o;
  }
  /* 팀 경로 안인가 — 「content」(부서 전체)는 content/* 팀 것까지, 「content/eventlab」은 그 팀만 */
  function inTeam(path, team) { return !!team && (path === team || (team.indexOf("/") < 0 && path.indexOf(team + "/") === 0)); }
  /* name 이 어디 있나 — st: stNorm 결과, team: 이 일 · 대화의 팀 경로(모르면 "") */
  function mark(name, st, team) {
    name = String(name || ""); team = String(team || "");
    if (!name) return "";
    if (!st || !st.ok) return st && st.err ? "fail" : "wait";
    var tp = Object.keys(st.teams), mine = team ? tp.filter(function (p) { return inTeam(p, team); }) : [];
    if (mine.some(function (p) { return st.teams[p][name]; })) return "team";
    if (st.common[name]) return "common";
    var else_ = tp.some(function (p) { return mine.indexOf(p) < 0 && st.teams[p][name]; });
    if (!team && else_) return "noteam";
    if (st.store[name]) return "store";
    return else_ ? "other" : "missing";
  }
  function installed(m) { return !!(MARK[m] && MARK[m].ok); }
  /* 칸마다 되풀이하지 않는 한 줄 — 모를 때만 */
  function note(st) { return !st || !st.ok ? MARK[st && st.err ? "fail" : "wait"].long : ""; }

  /* ---------- 새 스킬 만들기 ---------- */
  var LIM = { name: 40, when: 90, how: 120, check: 80 };
  function draft(f) { f = f || {}; return { name: str(f.name, LIM.name), when: str(f.when, LIM.when), how: str(f.how, LIM.how), check: str(f.check, LIM.check) }; }
  var SECRET = /(?:password|passwd|secret|token|api[_-]?key|비밀번호|비번|토큰|인증\s*키|인증번호)\s*[:=은는이가]?\s*\S{4,}|\b(?:sk|pk|rk)-[A-Za-z0-9_-]{12,}|-----BEGIN [A-Z ]*KEY-----/i;
  var PATH = /(?:^|[\s"'(])(?:~\/|\/(?:Users|home|private|tmp|var|Volumes|Library)\/|[A-Za-z]:\\)/, URL = /\bhttps?:\/\/|\bfile:\/\//i;
  /* 막을 까닭 — "" 이면 통과. o: { st, team } — 이미 설치된 이름이면 새로 만들지 않고 합치기로 */
  function why(d, o) {
    o = o || {};
    if (!d.name) return "스킬 이름을 적어 주세요";
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(d.name)) return "스킬 이름은 영문 소문자와 숫자, - 또는 _ 로 적어 주세요. 예) inquiry-digest";
    if (!d.when) return "언제(반복 상황)를 적어 주세요";
    if (!d.how) return "원하는 방법을 적어 주세요";
    var all = [d.name, d.when, d.how, d.check].join(" ");
    if (SECRET.test(all)) return "비밀번호 · 키로 보이는 글이 있어요 — 빼고 다시 해 주세요";
    if (PATH.test(all) || URL.test(all)) return "주소 · 맥 경로는 넣지 않아요 — 빼고 다시 해 주세요";
    var m = mark(d.name, o.st, o.team);
    if (installed(m)) return "「" + d.name + "」은(는) 이미 있는 스킬이에요(" + MARK[m].short + ") — 새로 만들지 말고 「기존 스킬에 합치기」로 보완해요";
    return "";
  }
  /* 스킬 · 에이전트 후보(marks/abil cands) 메모 — 300자 안(ABIL.MAX_MEMO) */
  function memo(d, ctx) {
    ctx = ctx || {};
    var m = ["반복: " + d.when, "방법: " + d.how, "검수: " + (d.check || "사람이 결과를 직접 확인"), "출처: " + (ctx.where || "Brainy 홈") + " · 만들기 전(승인 대기)"].join(" / ");
    return m.length > 300 ? m.slice(0, 299) + "…" : m;
  }
  /* 대화에 넣을 만들기 요청 — 보내기 · 승인은 사람이. 실제 파일은 「넣어」 뒤에만 */
  function request(d, ctx) {
    ctx = ctx || {};
    return ["[새 스킬 만들기 요청 — 초안 · 아직 안 만듦]",
      "- 이름: " + d.name,
      "- 언제(반복 상황): " + d.when,
      "- 원하는 방법: " + d.how,
      "- 검수 기준: " + (d.check || "사람이 결과를 직접 확인"),
      ctx.where ? "- 범위: " + ctx.where : "",
      "순서: 1) 같은 일을 하는 기존 스킬이 있는지 먼저 대조한다(이 팀 프로젝트의 .claude/skills → 계정 공통 순서, 실제로 읽은 것만 있다고 말함). 있으면 합치기안(바꿀 줄 · 이유 · 검수 기준)을 먼저 보여 준다.",
      "2) 없을 때만 skill-creator 순서로 SKILL.md 초안을 보여 준다. 3) 내가 「넣어」 하기 전에는 스킬 파일을 만들거나 고치거나 켜지 않는다 — 넣은 뒤에도 실제로 생긴 파일을 다시 읽어 확인한 것만 「만듦」이라고 말한다."
    ].filter(Boolean).join("\n");
  }

  /* ---------- 합치기 추천 ---------- */
  var FRICTION = /(다시\s?(?:해|해\s?줘|만들|써|봐|고쳐|돌려)|또\s?(?:틀|안|빠|잘못|그래|이러)|틀렸|틀려|틀린|잘못\s?(?:됐|된|했|나왔|넣|들어)|안\s?(?:돼|되네|되잖|됐|맞아|맞네|맞잖|나와|떠|보여|열려)|빠졌|빠뜨|빠져\s?있|누락|그게\s?아니|이게\s?아니|아니\s?그게|엉망|삐걱|막혔|막혀|실패|오류|에러|어긋|헷갈리게|이상해|이상하게|고쳐\s?(?:줘|야)|수정해\s?(?:줘|야))/;
  var ASK = /(\?|？|(?:뭐|무엇|어떻게|왜|언제|어디|누가|몇)\S{0,6}$|인가요|일까|할까요?$|나요$|니\??$)/;
  var ONCE = /(이번\s?(?:만|에만|건만|한\s?번만)|오늘만|지금만)/;
  var CANCEL = /(취소|없던\s?(?:걸로|일로)|하지\s?(?:마|말)|안\s?해도|^\s*(?:됐어|그만)(?:요)?[.!~\s]*$)/;
  function usable(t) { t = str(t, 400); return t && !/^\s*[\/>]/.test(t) && !ASK.test(t) && !ONCE.test(t) && !CANCEL.test(t) ? t : ""; }
  /* o: { msgs:[내가 보낸 말(새것이 뒤)], skills:[관련 스킬 이름], st, team, lock:{hard}, base, check, kindLabel } */
  function mergeRec(o) {
    o = o || {};
    if (o.lock && o.lock.hard) return null;
    if (o.base === "hold" || o.base === "done") return null;
    var said = (o.msgs || []).slice(-6).map(usable).filter(Boolean), hits = said.filter(function (t) { return FRICTION.test(t); });
    if (!hits.length) return null;
    var last = hits[hits.length - 1], text = hits.join(" "), sk = (o.skills || []).filter(Boolean);
    var inst = sk.filter(function (n) { return installed(mark(n, o.st, o.team)); });
    var pick = inst.filter(function (n) { return text.indexOf(n) >= 0; })[0] || inst[0] || "";
    var clip = last.length > 60 ? last.slice(0, 59) + "…" : last;
    var check = str(o.check, 80) || "같은 상황을 다시 돌려 이번에 고친 점이 지켜지는지 사람이 확인";
    var rec = { skill: pick, mark: pick ? mark(pick, o.st, o.team) : "", n: hits.length,
      why: "이 일 대화에서 고침 · 실패 신호 " + hits.length + "번 — 「" + clip + "」",
      line: "- " + (o.kindLabel ? o.kindLabel + " 일에서 " : "") + "「" + clip + "」 같은 일이 생기면: 결과를 내기 전에 이 점을 먼저 대조한다",
      check: check, newOnly: !pick };
    return rec;
  }
  function mergeAsk(rec, ctx) {
    ctx = ctx || {};
    if (!rec || !rec.skill) return "";
    return ["[기존 스킬에 합치기 제안 요청 — 초안 · 아직 안 고침]",
      "- 기존 스킬: " + rec.skill + (MARK[rec.mark] ? " (" + MARK[rec.mark].short + ")" : ""),
      "- 근거: " + rec.why,
      "- 추가할 줄(초안): " + rec.line.replace(/^- /, ""),
      "- 검수 기준: " + rec.check,
      ctx.where ? "- 범위: " + ctx.where : "",
      "먼저 「" + rec.skill + "」의 SKILL.md 를 실제로 읽고(이 팀 프로젝트의 .claude/skills → 계정 공통 순서), 바꿀 줄 · 이유 · 검수 기준으로 보여 줘. 합치기가 안 맞으면 따로 만들기안을 같이 보여 줘.",
      "내가 「넣어」 하기 전에는 스킬 파일 · 지침을 고치거나 켜지 말고, 이번 결과만 다뤄 줘."
    ].filter(Boolean).join("\n");
  }

  var api = { MARK: MARK, NAME_RE: NAME_RE, LIM: LIM, stNorm: stNorm, inTeam: inTeam, mark: mark, installed: installed, note: note,
    draft: draft, why: why, memo: memo, request: request, FRICTION: FRICTION, usable: usable, mergeRec: mergeRec, mergeAsk: mergeAsk };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SKM = api;
})(typeof window !== "undefined" ? window : globalThis);
