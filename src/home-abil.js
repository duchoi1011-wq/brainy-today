/* 🧩 스킬·에이전트 계산 (2026-12-25 — 동욱 「ECC와 기존 스킬·에이전트의 재조합/생성·검수·업데이트를 시작하되 추가·관리는 브레이니 홈에서 확인」)
   첫 판은 목록 · 추천 · 관리만 한다 — 실행 · 설치 · AI 호출은 없다. 화면은 home-abil-view.js.
   계약(맥 `능력목록.py` 와 같이 씀 — 바꾸면 양쪽 같이):
     ops.abil/main (맥이 올림 · 웹은 읽기만) = { version: 1, updatedAt: ms, sig,
       items: [[이름, 종류 skill|agent|command, 출처 common|pick|acct|ecc, 갈래(폴더 이름), 도구 claude|codex|both|none, 판(8자리 · 없으면 ""), 바뀐 날 YYYY-MM-DD, 같은 이름의 다른 출처 "ecc" …]],
       counts: { 출처: { skill, agent, command } } — 같은 이름을 합치기 전 출처별 수, sources: { ecc: { rev, ver } }, skipped: { bad, dup, big, out }, missing: [출처],
       changes: [{ at, op add|del|chg|mov, k, n, s }] 최근 40, changeMore,
       eccWeek?: { v: 1, week "2026-W52", tryAt ms, fail ""|실패 낱말, cur 지금 맥 ECC 사본 지문(12자리), ok: null | { at ms, mac 맥 판, fp 그때 지문, pub 공개 목록 번호, skip, n: { 종류: { mac, pub, add, chg, del } } } } }
         — 맥이 한 주에 한 번 ECC 공개판의 파일 목록만 읽어 센 수다(내려받기 · 설치 아님). 수 · 16진수 · 정해진 실패 낱말만 받고 그 밖의 글은 버린다.
           ok.fp 가 cur 와 다르면(맥 사본이 그 뒤 바뀜) 그 수는 지금 판의 결과가 아니다 — 수를 감추고 「미확인」으로 보인다.
       guard?: 맥 격리 현황(맥이 하루 한 번 결산 올리기 때 이 맥의 격리 기록 파일에서 정해진 칸만 옮겨 싣는다 — 보기만 · 실행 · 승인과 이어지지 않는다)
         = { v: 1, at ms, state ok|hold|stop|unknown, pending, blocked, reviewed, rollbacks, extraAi: 0,
             items: [{ id 16진수 8~16자, kind skill|agent, mode new|combine, status pending|hold|blocked, reason repeat|gap|quality|risk|unknown }] 최근 10개까지 }
           또는 맥이 그 파일을 못 믿을 때 { v: 1, at ms|0, state: "unknown", miss: none|old|bad|read } — 「확인 불가」.
         수 · 정해진 낱말 · 16진수 번호뿐이다(밖에서 온 글 · 경로 · 원문 · 명령 없음). 칸 하나라도 약속과 다르면 통째로 「확인 불가」로 보인다.
       이름표뿐이다 — 본문 · 설명 · 경로는 없다. 모양이 틀린 줄은 버리고 수만 센다(dropped).
     받는 때: 이 목록은 홈이 늘 받는 묶음(build.py colls)에 없다 — #today/ops/skills 화면이 열려 있을 때만 그 문서 하나를 받는다(loadWhy · home-abil-view.js abilLoad).
     marks/abil (이 화면만 씀 · 맥은 읽지도 쓰지도 않음) = { version: 1, updatedAt: ms, recoOff: bool,
       marks: { "<종류>:<이름>": { st?: ok|review|hold|block, sv?: "<출처>@<판>", reco?: false, chk?: pass|fail, cv?: "<출처>@<판>", cost?: none|sub|paid, memo?, at } } — 기본값과 같은 칸은 안 적는다.
         sv · cv = 그 상태 · 검사를 적을 때의 출처와 판. 「승인」과 「검사 통과」는 sv · cv 가 지금 목록의 출처 · 판과 같을 때만 살아 있다(없거나 다르면 이어받지 않는다 — 옛 기록 포함),
       cands: [{ id "c-…", kind skill|agent|combo, name, memo, parts: ["<종류>:<이름>" …], st cand|review|ok|hold|block, chk, cost, at, madeAt }] 200개까지,
       log: [{ at, key, name, act, from, to }] 최근 200, undo: 직전 한 번(없으면 null) }
   뜻:
     상태 — 홈에 적는 기록일 뿐이다. 맥에서의 설치 · 실행 · 차단과는 따로다(「승인」해도 깔리지 않고 「차단」해도 실행이 막히지 않는다).
            기본값(내가 안 적었을 때): 볼트(common · pick)의 스킬 · 에이전트 가운데 판이 있고 도구에 연결돼 있고 새로 생긴 것이 아니면 「기존 선별」(base — 중립 · 내가 승인한 기록이 아니다),
            볼트에 있어도 명령 · 판 없음 · 도구 연결 안 됨 · 맥 목록에 새로 생김(changes 의 add)이면 「검토 필요」(need), 그 밖(acct · ecc)은 「목록만」(list). base · need · list 는 손으로 적을 수 없다.
            내가 적은 「승인」은 그 출처 · 판에 묶인다 — 달라지면 「검토 필요」로 돌아간다. 「검토 중 · 보류 · 차단」 · 추천 끔 · 검사 실패는 판이 바뀌어도 그대로 둔다(조심하는 쪽).
     추천 — 볼트(common · pick)의 스킬 · 에이전트 가운데 판이 있고, 상태가 「기존 선별」이거나 지금 판에 적은 「승인」이고, 추천을 끄지 않았고 검사 실패가 아닌 것만. 상황 갈래 · 이름 낱말 규칙으로 최대 3개.
            점수가 같으면 도구에 연결된 것 → 볼트 공통 → 이름 차례. AI 를 부르지 않고, 어디에도 자동으로 넣지 않는다.
     검사 · 비용 — 내가 적는 기록이다(앱이 검사를 돌리거나 비용을 재지 않는다). 안 적었으면 「검사 안 함」 · 「비용 미확인」.
            「검사 통과」는 적은 판에만 산다(판 · 출처가 달라지면 「검사 안 함」). 「검사 실패」는 다시 적을 때까지 남아 추천을 막는다.
   순수 계산 — 브라우저(window.ABIL)와 Node 단위 시험 둘 다에서 돈다. */
(function (root) {
  "use strict";
  var NAME_RE = /^[0-9A-Za-z가-힣][0-9A-Za-z가-힣 ._-]{0,63}$/;
  var GROUP_RE = /^[0-9A-Za-z가-힣][0-9A-Za-z가-힣 ._-]{0,23}$/;
  var KEY_RE = /^(skill|agent|command):([0-9A-Za-z가-힣][0-9A-Za-z가-힣 ._-]{0,63})$/;
  var CID_RE = /^c-[a-z0-9]{6,16}$/;
  var TAG_RE = /^(common|pick|acct|ecc)@([0-9a-f]{8})?$/;   /* 상태 · 검사를 적은 때의 "<출처>@<판>" */
  var KINDS = { skill: "스킬", agent: "에이전트", command: "명령" };
  var CKINDS = { skill: "스킬", agent: "에이전트", combo: "조합" };
  var SRC = { common: "볼트 공통", pick: "볼트 선별", acct: "계정에만", ecc: "ECC 원본" };
  var SRC_ORDER = ["common", "pick", "acct", "ecc"];
  var TOOL = { claude: "Claude", codex: "Codex", both: "Claude · Codex", none: "연결 안 됨" };
  var ST = {
    ok: { label: "승인", tone: "good" }, review: { label: "검토 중", tone: "accent" }, hold: { label: "보류", tone: "" },
    block: { label: "차단", tone: "warn" }, cand: { label: "후보", tone: "" }, list: { label: "목록만", tone: "" },
    base: { label: "기존 선별", tone: "" }, need: { label: "검토 필요", tone: "accent" }   /* 기본값으로만 나온다 — 손으로 적는 상태가 아니다 */
  };
  var MARK_ST = ["ok", "review", "hold", "block"];           /* 목록 항목에 내가 적을 수 있는 상태 */
  var CAND_ST = ["cand", "review", "ok", "hold", "block"];   /* 후보의 상태 */
  var CHK = { none: "검사 안 함", pass: "검사 통과", fail: "검사 실패" };
  var COST = { unknown: "비용 미확인", none: "추가 비용 없음", sub: "구독 한도 사용", paid: "유료 호출" };
  var MAX_ITEMS = 4000, MAX_CANDS = 200, MAX_LOG = 200, MAX_MEMO = 300, MAX_CNAME = 60, MAX_PARTS = 8, MAX_RECO = 3;
  /* 상황 — 갈래(폴더 이름)와 이름 낱말로만 고른다(본문을 읽지 않는다) */
  var SITS = [
    { id: "dev", label: "앱 만들기·고치기", groups: ["dev", "ecc", "개발팀"], words: ["app", "debug", "code", "swift", "python", "database", "postgres", "frontend", "design", "interface", "test", "error", "pattern", "migration"] },
    { id: "check", label: "검수·점검", groups: ["verify", "검증팀"], words: ["check", "review", "verif", "audit", "qa", "security", "evaluator", "hunter", "accessib"] },
    { id: "content", label: "콘텐츠·마케팅", groups: ["content", "ecc-marketing", "마케팅팀"], words: ["content", "script", "video", "seo", "brand", "card", "detail", "market", "copy"] },
    { id: "sales", label: "영업", groups: ["ecc-sales", "영업팀"], words: ["sales", "lead", "deal", "pitch", "outreach", "customer", "proposal"] },
    { id: "plan", label: "조사·기획", groups: ["common"], words: ["research", "plan", "blueprint", "council", "decision", "search", "strategy", "meeting"] },
    { id: "auto", label: "자동화·에이전트", groups: [], words: ["agent", "loop", "harness", "pipeline", "hook", "cost", "cach", "prompt", "llm"] }
  ];

  function str(v, n) { return typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n) : ""; }
  function ms(v) { return typeof v === "number" && isFinite(v) && v > 0 ? Math.floor(v) : 0; }
  function keyOf(kind, name) { return kind + ":" + name; }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  /* ---------- 맥 목록(ops.abil/main) 읽기 — 모양이 틀린 줄은 버린다 ---------- */
  function rowNorm(r) {
    if (!Array.isArray(r) || r.length < 7) return null;
    for (var i = 0; i < 7; i++) if (typeof r[i] !== "string") return null;
    if (!NAME_RE.test(r[0]) || r[0].trim() !== r[0] || !own(KINDS, r[1]) || !own(SRC, r[2]) || !own(TOOL, r[4])) return null;
    if (r[3] && !GROUP_RE.test(r[3])) return null;
    if (r[5] && !/^[0-9a-f]{8}$/.test(r[5])) return null;
    if (r[6] && !/^\d{4}-\d{2}-\d{2}$/.test(r[6])) return null;
    var also = typeof r[7] === "string" && r[7] ? r[7].split(",").filter(function (s) { return own(SRC, s) && s !== r[2]; }) : [];
    return { key: keyOf(r[1], r[0]), name: r[0], kind: r[1], src: r[2], group: r[3], tool: r[4], rev: r[5], date: r[6], also: also, fresh: false };
  }
  function catNorm(raw) {
    if (!raw || typeof raw !== "object") return { ok: false, why: "none", items: [] };
    if (raw.version !== 1 || !Array.isArray(raw.items)) return { ok: false, why: "shape", items: [] };
    var items = [], seen = {}, dropped = 0;
    raw.items.slice(0, MAX_ITEMS).forEach(function (r) {
      var x = rowNorm(r);
      if (!x || seen[x.key]) { dropped++; return; }
      seen[x.key] = true; items.push(x);
    });
    dropped += Math.max(0, raw.items.length - MAX_ITEMS);
    var counts = {};
    SRC_ORDER.forEach(function (s) {
      var c = raw.counts && raw.counts[s]; counts[s] = {};
      Object.keys(KINDS).forEach(function (k) { counts[s][k] = c && typeof c[k] === "number" && c[k] >= 0 ? Math.floor(c[k]) : 0; });
    });
    var skipped = {};
    ["bad", "dup", "big", "out"].forEach(function (k) { var v = raw.skipped && raw.skipped[k]; skipped[k] = typeof v === "number" && v > 0 ? Math.floor(v) : 0; });
    var ecc = raw.sources && raw.sources.ecc, changes = [];
    (Array.isArray(raw.changes) ? raw.changes : []).slice(0, 40).forEach(function (c) {
      if (c && typeof c === "object" && /^(add|del|chg|mov)$/.test(c.op) && own(KINDS, c.k) && typeof c.n === "string" && NAME_RE.test(c.n) && own(SRC, c.s)) changes.push({ at: ms(c.at), op: c.op, k: c.k, n: c.n, s: c.s });
    });
    /* 맥 목록에 새로 생겼다고 적힌 항목(같은 종류 · 이름 · 출처) — 검토 전에는 추천하지 않는다 */
    var added = {};
    changes.forEach(function (c) { if (c.op === "add") added[keyOf(c.k, c.n) + "@" + c.s] = true; });
    items.forEach(function (it) { it.fresh = !!added[it.key + "@" + it.src]; });
    return {
      ok: true, why: "", updatedAt: ms(raw.updatedAt), sig: str(raw.sig, 20), items: items, counts: counts, dropped: dropped, skipped: skipped, week: weekNorm(raw.eccWeek), guard: guardNorm(raw.guard), health: healthNorm(raw.health),
      ecc: ecc && typeof ecc === "object" ? { rev: /^[0-9a-f]{8}$/.test(ecc.rev || "") ? ecc.rev : "", ver: /^[0-9A-Za-z.-]{1,20}$/.test(ecc.ver || "") ? ecc.ver : "" } : null,
      missing: (Array.isArray(raw.missing) ? raw.missing : []).filter(function (s) { return own(SRC, s); }),
      changes: changes, changeMore: typeof raw.changeMore === "number" && raw.changeMore > 0 ? Math.floor(raw.changeMore) : 0
    };
  }
  /* ---------- ECC 공개판 주간 확인(eccWeek) — 수 · 16진수 · 정해진 실패 낱말만 받는다(맥 능력목록.py WEEK_FAILS 와 같은 낱말 — 바꾸면 양쪽 같이) ---------- */
  var WEEK_FAIL = {
    net: "공개 목록에 연결하지 못했어요", time: "시간 안에 받지 못했어요", http: "서버가 목록을 주지 않았어요", limit: "요청 한도에 걸렸어요", redirect: "다른 주소로 돌려서 따라가지 않았어요",
    size: "받은 자료가 너무 컸어요", shape: "받은 자료 모양이 달랐어요", truncated: "목록이 잘려 왔어요", count: "건수가 너무 많았어요", odd: "공개판 수가 이상했어요(폴더 구조가 바뀐 듯해요)",
    local: "맥의 ECC 사본을 읽지 못했어요", stop: "받다가 멈췄어요", error: "알 수 없는 오류가 났어요"
  };
  var WEEK_N = ["mac", "pub", "add", "chg", "del"], WEEK_OLD = 15 * 86400000;   /* 주 1회의 두 배가 지나도 새 확인이 없으면 알린다 */
  function cnt(v) { return typeof v === "number" && isFinite(v) && v >= 0 && v <= 100000 && Math.floor(v) === v ? v : -1; }
  function weekNorm(d) {
    if (!d || typeof d !== "object" || d.v !== 1) return null;
    var o = { week: typeof d.week === "string" && /^\d{4}-W\d{2}$/.test(d.week) ? d.week : "", tryAt: ms(d.tryAt), fail: "", cur: typeof d.cur === "string" && /^[0-9a-f]{12}$/.test(d.cur) ? d.cur : "", ok: null };
    if (d.fail) o.fail = typeof d.fail === "string" && own(WEEK_FAIL, d.fail) ? d.fail : "error";   /* 모르는 낱말도 실패로 보인다(숨기지 않는다) */
    var k = d.ok;
    if (k && typeof k === "object" && ms(k.at) && typeof k.fp === "string" && /^[0-9a-f]{12}$/.test(k.fp) && typeof k.pub === "string" && /^[0-9a-f]{8}$/.test(k.pub) && typeof k.mac === "string" && /^([0-9a-f]{8})?$/.test(k.mac) && k.n && typeof k.n === "object") {
      var n = {}, good = true;
      Object.keys(KINDS).forEach(function (kind) { var r = k.n[kind]; n[kind] = {}; WEEK_N.forEach(function (x) { var v = r && typeof r === "object" ? cnt(r[x]) : -1; if (v < 0) good = false; n[kind][x] = v; }); });
      if (good) o.ok = { at: ms(k.at), mac: k.mac, fp: k.fp, pub: k.pub, skip: Math.max(0, cnt(k.skip)), n: n };   /* 수 하나라도 틀리면 통째로 버린다(어림한 수를 보이지 않는다) */
    }
    return o;
  }
  /* 출처 표 아래 작은 안내 — 수 · 확인한 때 · 미확인 · 「설치 아님」. 맥이 이 기록을 싣지 않으면(옛 수집기) null.
     tag: "" = 이번 확인의 수 · "지난 값" = 수는 보이지만 그 뒤 확인이 실패했거나 오래됨 · "미확인" = 보일 수가 없음(견준 적 없음 · 실패 · 맥 사본이 그 뒤 바뀜) */
  function weekNote(cat, now) {
    var w = cat && cat.ok ? cat.week : null;
    if (!w) return null;
    var ok = w.ok, mine = !!ok && !!w.cur && ok.fp === w.cur && !(cat.ecc && cat.ecc.rev && ok.mac && cat.ecc.rev !== ok.mac);
    var out = { tag: "미확인", head: "", rows: [], notes: [], warn: "", foot: "맥이 한 주에 한 번 공개 파일 목록만 읽어 수를 세요 — 내려받기 · 설치 · 업데이트는 하지 않아요(설치 아님)." };
    if (mine) {
      var old = now - ok.at > WEEK_OLD;
      out.tag = w.fail || old ? "지난 값" : "";
      out.head = [day(ok.at) + " 확인", ago(now - ok.at), "맥 판 " + (ok.mac || "번호 없음"), "공개 목록 " + ok.pub].filter(Boolean).join(" · ");
      out.rows = Object.keys(KINDS).map(function (k) { var n = ok.n[k]; return { id: k, label: KINDS[k], text: "추가 " + n.add + " · 변경 " + n.chg + " · 삭제 " + n.del, sub: "맥 " + n.mac + " · 공개 " + n.pub }; });
      out.notes.push("추가 = 공개판에만 있음 · 변경 = 둘 다 있고 내용이 다름 · 삭제 = 맥에만 있음. ECC 원본 파일끼리 견준 수예요.");
      if (ok.skip) out.notes.push("이름이 약속과 다른 공개판 파일 " + ok.skip + "개는 세지 않았어요.");
      if (!w.fail && old) out.warn = "확인한 지 " + Math.floor((now - ok.at) / 86400000) + "일이 지났어요 — 주간 확인이 돌지 않았을 수 있어요. 그 뒤 공개판이 바뀌었는지는 미확인이에요.";
    } else if (ok) {
      out.head = day(ok.at) + "에 견준 뒤 맥의 ECC 사본이 바뀌었어요" + (ok.mac ? "(그때 맥 판 " + ok.mac + ")" : "") + ". 그때 수는 지금 판의 결과가 아니라서 보여 주지 않아요 — 다음 주간 확인 때 다시 세요.";
    } else if (!w.fail) {
      out.head = w.cur ? "아직 공개판과 견준 적이 없어요." : "맥에서 ECC 사본을 찾지 못해 견주지 못했어요.";
    }
    if (w.fail) out.warn = (w.tryAt ? day(w.tryAt) + " 확인은 실패했어요" : "확인에 실패했어요") + " — " + WEEK_FAIL[w.fail] + ". " + (mine ? "위 수는 " + day(ok.at) + "에 확인한 지난 값이에요. " : "") + "한 주에 한 번만 받아서 다음 주에 다시 해요.";
    return out;
  }
  /* ---------- 맥 격리 현황(guard) — 수 · 정해진 낱말 · 16진수 번호만 받는다(맥 능력목록.py GUARD_* 와 같은 낱말 — 바꾸면 양쪽 같이) ---------- */
  var G_STATE = { ok: "정상", hold: "보류", stop: "멈춤", unknown: "모름" };
  var G_KIND = { skill: "스킬", agent: "에이전트" }, G_MODE = { "new": "새로 만들기", combine: "조합" }, G_ST = { pending: "대기", hold: "보류", blocked: "막힘" };
  var G_WHY = { repeat: "같은 일이 되풀이됨", gap: "맞는 것이 없음", quality: "품질 보완", risk: "위험 확인", unknown: "이유 모름" };
  var G_MISS = { none: "맥에 격리 기록 파일이 없어요", old: "맥의 격리 기록이 오래됐어요", bad: "맥의 격리 기록 모양이 약속과 달라요", read: "맥이 격리 기록을 읽지 못했어요" };
  var G_N = ["pending", "blocked", "reviewed", "rollbacks"], G_ID = /^[a-f0-9]{8,16}$/, G_MAX = 10, G_OLD = 3 * 86400000;   /* 하루 한 번 올라온다 — 사흘 넘게 그대로면 지금 상태로 보이지 않는다 */
  function gWord(map, v) { return typeof v === "string" && own(map, v); }
  /* 실제 관찰과 주간 임시 시험을 구분한다. 상태를 모르면 성공으로 표시하지 않는다. */
  var HWHY = { stop:"중단 설정", pins:"검토한 실행판과 다름", missing:"운영 기록 누락", beat:"진행기 신호가 2시간 넘게 없음",
    box:"격리 미확인", review:"검수 중단", budget:"호출 또는 생성 한도 초과", settle:"이전 결산 누락 또는 실패", publish:"목록 게시 미확인",
    ecc:"공개판 확인 지연 또는 실패", test:"모의시험 미실행 또는 실패", slow:"처리 비용 증가", reset:"집계 초기화",
    pending:"보류 건 있음", lost:"처리하지 못한 신호", error:"실행 오류", risk:"위험 검토 기록 확인" };
  function healthNorm(x) {
    if (!x || x.v !== 1 || !ms(x.at) || !Number.isSafeInteger(x.at) || typeof x.passed !== "boolean" ||
        !Number.isSafeInteger(x.tested) || x.tested < 0 || x.tested > x.at || cnt(x.bases) < 0 || cnt(x.trialMs) < 0 ||
        !Array.isArray(x.issues) || x.issues.length > 17 || !x.issues.every(function(k){return gWord(HWHY,k);})) return null;
    if (x.passed && (!x.tested || x.at - x.tested > 8*86400000 || !x.trialMs || x.issues.indexOf("test") !== -1)) return null;
    var delta = null;
    if (x.delta !== null) {
      if (!x.delta || typeof x.delta !== "object") return null;
      delta = {};
      var keys = ["observed","made","reviewed","rollbacks","errors","ai","ms","scans"];
      for (var i=0; i<keys.length; i++) {
        var k = keys[i], n = x.delta[k];
        if (!Number.isSafeInteger(n) || n < 0 || n > 1000000000) return null;
        delta[k] = n;
      }
    }
    return {at:x.at, tested:x.tested, passed:x.passed, trialMs:x.trialMs, bases:x.bases, delta:delta, issues:x.issues.slice()};
  }
  function healthNote(cat,now) {
    var x = cat && cat.health;
    if (!x || now < x.at || now-x.at > 36*3600000) return {warn:true, head:"최근 점검 기록을 확인할 수 없어요.", lines:[]};
    var d = x.delta, issues=x.issues.slice(), lines=[];
    if ((!x.passed || now-x.tested>8*86400000) && issues.indexOf("test")<0) issues.push("test");
    if (d && d.ai && issues.indexOf("budget")<0) issues.push("budget");
    if (d && d.errors && issues.indexOf("error")<0) issues.push("error");
    if (issues.indexOf("test")<0) lines.push("주간 모의시험 13건 통과 · "+day(x.tested)+" · "+(x.trialMs/1000).toFixed(2)+"초");
    if (!x.bases) lines.push("검증 기준판이 없어 실제 재조합은 대기 중이에요.");
    if (d) {
      lines.push("최근 7일 실제 기록 · 신호 "+d.observed+" · 생성 "+d.made+" · 검수 "+d.reviewed+" · 회수 "+d.rollbacks+" · 오류 "+d.errors);
      lines.push("목록 검사 "+d.scans+"회 · 초안 준비 "+d.ms+"ms · 추가 AI "+d.ai+"회");
      if (!d.made) lines.push("실제로 만든 후보가 없어 검수 효과는 아직 알 수 없어요.");
    } else lines.push("일주일 전 기록과 비교할 수 있을 때 실제 7일 집계를 표시해요.");
    return {warn:!!issues.length, head:day(x.at)+" 점검 · "+(issues.length ? issues.map(function(k){return HWHY[k];}).join(" · ") : "이상 신호 없음"), lines:lines};
  }

  function guardNorm(d) {
    if (!d || typeof d !== "object" || d.v !== 1) return null;   /* 맥이 싣지 않음(옛 수집기) · 모르는 판 */
    var o = { at: ms(d.at), state: "unknown", miss: "", n: null, items: [] };
    if (d.miss) { o.miss = gWord(G_MISS, d.miss) ? d.miss : "bad"; return o; }   /* 맥이 「확인 불가」로 올림 — 수 · 항목은 받지 않는다 */
    var n = {}, good = !!o.at && gWord(G_STATE, d.state) && d.extraAi === 0 && Array.isArray(d.items) && d.items.length <= G_MAX, seen = {};
    G_N.forEach(function (k) { n[k] = cnt(d[k]); if (n[k] < 0) good = false; });
    var items = good ? d.items.map(function (x) {
      if (!x || typeof x !== "object" || typeof x.id !== "string" || !G_ID.test(x.id) || seen[x.id] || !gWord(G_KIND, x.kind) || !gWord(G_MODE, x.mode) || !gWord(G_ST, x.status) || !gWord(G_WHY, x.reason)) { good = false; return null; }
      seen[x.id] = true; return { id: x.id, kind: x.kind, mode: x.mode, status: x.status, reason: x.reason };
    }) : [];
    if (!good) { o.miss = "bad"; return o; }   /* 칸 하나라도 틀리면 통째로 확인 불가(어림한 상태를 보이지 않는다) */
    o.state = d.state; o.n = n; o.items = items;
    return o;
  }
  /* 후보·조합 탭의 「맥 격리 현황」 카드 글 — 상태 · 기준 시각 · 수 · 최근 항목(종류 · 방식 · 상태 · 이유). 보기만 한다.
     tag: "" = 지금 상태 · "확인 불가" = 보일 상태가 없음(목록 없음 · 맥이 싣지 않음 · 파일 없음 · 오래됨 · 모양 다름) — 이때는 수와 항목을 내지 않는다 */
  function guardNote(cat, now) {
    var out = { tag: "확인 불가", tone: "warn", state: "", head: "", counts: [], items: [], foot: "맥이 스스로 적은 격리 기록이에요 — 하루 한 번 결산 때 올라와요. 여기서는 보기만 해요(승인 · 실행 · 설치로 이어지는 단추가 없어요). 아래 「내가 적은 후보」와는 따로예요." };
    if (!cat || !cat.ok) { out.head = "맥 목록을 받지 못해 격리 현황도 알 수 없어요."; return out; }
    var g = cat.guard;
    if (!g) { out.head = "맥이 격리 현황을 아직 올리지 않았어요 — 다음 결산 뒤에 다시 봐 주세요."; return out; }
    var when = g.at ? day(g.at) : "";
    if (g.miss) { out.head = G_MISS[g.miss] + (when ? " (마지막 기록 " + when + ")" : "") + "."; return out; }
    if (now - g.at > G_OLD) { out.head = "맥의 격리 기록이 " + when + " 뒤로 올라오지 않았어요(" + Math.floor((now - g.at) / 86400000) + "일 전) — 지금 상태는 알 수 없어요."; return out; }
    out.tag = ""; out.tone = g.state === "ok" ? "good" : g.state === "hold" ? "accent" : "warn"; out.state = G_STATE[g.state];
    out.head = [when + " 기준", ago(now - g.at)].filter(Boolean).join(" · ");
    out.counts = [["검토 대기", g.n.pending], ["막힘", g.n.blocked], ["검토함", g.n.reviewed], ["되돌림", g.n.rollbacks], ["추가 AI 호출", 0]].map(function (r) { return { label: r[0], n: r[1] }; });
    out.items = g.items.map(function (x) { return { id: x.id, kind: G_KIND[x.kind], mode: G_MODE[x.mode], status: G_ST[x.status], tone: x.status === "blocked" ? "warn" : x.status === "hold" ? "accent" : "", reason: G_WHY[x.reason] }; });
    return out;
  }

  /* ---------- 목록을 지금 받을지 — 화면이 열려 있을 때만 · 겹쳐 받지 않기 · 실패하면 간격을 벌려 다시 ----------
     st = { on 스킬·에이전트 화면이 열림, busy 받는 중, visible 탭이 보임, force 「다시 받기」를 누름, at 마지막으로 받은 때, tryAt 마지막 시도, fails 잇달아 실패한 수 }
     → "" 안 받음 | first 처음 | stale 받은 지 CAT_TTL 지남 | retry 실패 뒤 다시 | force 직접 누름.  화면이 닫혀 있으면 무엇이 와도 "" 다(일반 홈은 목록을 받지 않는다). */
  var CAT_TTL = 30 * 60000, CAT_RETRY = 30000, CAT_WAIT = 20000;
  function loadWhy(st, now) {
    st = st || {};
    if (!st.on || st.busy) return "";
    if (st.force) return "force";
    if (!st.visible) return "";
    if (!st.tryAt) return "first";
    if (st.fails > 0) return now < st.tryAt || now - st.tryAt >= Math.min(CAT_RETRY * Math.pow(2, st.fails - 1), CAT_TTL) ? "retry" : "";
    return now < st.at || now - st.at >= CAT_TTL ? "stale" : "";
  }
  function itemOf(cat, key) { var L = cat && cat.ok ? cat.items : []; for (var i = 0; i < L.length; i++) if (L[i].key === key) return L[i]; return null; }

  /* ---------- 내 관리 기록(marks/abil) 읽기 ---------- */
  function markNorm(m) {
    if (!m || typeof m !== "object") return null;
    var o = {};
    if (MARK_ST.indexOf(m.st) >= 0) { o.st = m.st; if (typeof m.sv === "string" && TAG_RE.test(m.sv)) o.sv = m.sv; }
    if (m.reco === false) o.reco = false;
    if (m.chk === "pass" || m.chk === "fail") { o.chk = m.chk; if (typeof m.cv === "string" && TAG_RE.test(m.cv)) o.cv = m.cv; }
    if (m.cost === "none" || m.cost === "sub" || m.cost === "paid") o.cost = m.cost;
    var memo = str(m.memo, MAX_MEMO); if (memo) o.memo = memo;
    if (!Object.keys(o).length) return null;
    o.at = ms(m.at);
    return o;
  }
  function partsNorm(p) {
    var out = [];
    (Array.isArray(p) ? p : []).forEach(function (k) { if (typeof k === "string" && KEY_RE.test(k) && out.indexOf(k) < 0 && out.length < MAX_PARTS) out.push(k); });
    return out;
  }
  function candNorm(c) {
    if (!c || typeof c !== "object" || typeof c.id !== "string" || !CID_RE.test(c.id) || !own(CKINDS, c.kind)) return null;
    var name = str(c.name, MAX_CNAME); if (!name) return null;
    return {
      id: c.id, kind: c.kind, name: name, memo: str(c.memo, MAX_MEMO), parts: c.kind === "combo" ? partsNorm(c.parts) : [],
      st: CAND_ST.indexOf(c.st) >= 0 ? c.st : "cand", chk: own(CHK, c.chk) ? c.chk : "none", cost: own(COST, c.cost) ? c.cost : "unknown",
      at: ms(c.at), madeAt: ms(c.madeAt)
    };
  }
  function logNorm(e) {
    if (!e || typeof e !== "object") return null;
    var act = str(e.act, 12); if (!act) return null;
    return { at: ms(e.at), key: str(e.key, 80), name: str(e.name, 64), act: act, from: str(e.from, 60), to: str(e.to, 60) };
  }
  function undoNorm(u) {
    if (!u || typeof u !== "object") return null;
    var o = { at: ms(u.at), label: str(u.label, 80) };
    if (typeof u.key === "string" && KEY_RE.test(u.key)) { o.key = u.key; o.mark = markNorm(u.mark); }
    else if (typeof u.id === "string" && CID_RE.test(u.id)) { o.id = u.id; o.cand = candNorm(u.cand); o.idx = typeof u.idx === "number" && u.idx >= 0 ? Math.floor(u.idx) : 0; }
    else if (typeof u.recoOff === "boolean") o.recoOff = u.recoOff;
    else return null;
    return o;
  }
  function mgNorm(raw) {
    var d = raw && typeof raw === "object" ? raw : {};
    var marks = {}, cands = [], seen = {}, log = [];
    if (d.marks && typeof d.marks === "object") Object.keys(d.marks).forEach(function (k) { var m = KEY_RE.test(k) ? markNorm(d.marks[k]) : null; if (m) marks[k] = m; });
    (Array.isArray(d.cands) ? d.cands : []).forEach(function (c) { var x = candNorm(c); if (x && !seen[x.id] && cands.length < MAX_CANDS) { seen[x.id] = true; cands.push(x); } });
    (Array.isArray(d.log) ? d.log : []).forEach(function (e) { var x = logNorm(e); if (x && log.length < MAX_LOG) log.push(x); });
    return { version: 1, updatedAt: ms(d.updatedAt), recoOff: d.recoOff === true, marks: marks, cands: cands, log: log, undo: undoNorm(d.undo) };
  }
  /* 이 화면이 모르는 새 판(version > 1)의 관리 기록 — 읽어 보여 주기만 하고 쓰지 않는다(모르는 칸을 지우지 않게) */
  function mgNewer(raw) { return !!raw && typeof raw === "object" && typeof raw.version === "number" && raw.version > 1; }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  /* ---------- 상태 · 추천 자격 ---------- */
  function vault(it) { return it.src === "common" || it.src === "pick"; }
  function tagOf(it) { return it.src + "@" + it.rev; }
  /* 볼트에 있어도 기본이 「검토 필요」인 까닭 — 없으면 "" */
  function defWhy(it) {
    if (it.kind !== "skill" && it.kind !== "agent") return "명령이에요";
    if (!it.rev) return "판을 읽지 못했어요";
    if (!it.tool || it.tool === "none") return "어느 도구에도 연결돼 있지 않아요";
    if (it.fresh) return "맥 목록에 새로 생긴 항목이에요";
    return "";
  }
  function defSt(it) { return !vault(it) ? "list" : defWhy(it) ? "need" : "base"; }
  /* 표시 하나가 지금 목록의 이 항목에서 보일 값 — 승인 · 검사 통과는 적은 출처 · 판이 지금과 같을 때만 */
  function seen(m, it) {
    m = m || {};
    var tag = tagOf(it), okNow = m.st === "ok" && m.sv === tag, passNow = m.chk === "pass" && m.cv === tag;
    return { st: m.st === "ok" ? (okNow ? "ok" : "need") : m.st || defSt(it), stMine: !!m.st, stStale: m.st === "ok" && !okNow, reco: m.reco !== false,
      chk: m.chk === "fail" ? "fail" : passNow ? "pass" : "none", chkStale: !!m.chk && m.cv !== tag, cost: m.cost || "unknown", memo: m.memo || "", at: m.at || 0 };
  }
  function view(it, mg) { return seen(mg && mg.marks[it.key], it); }   /* 목록 한 줄이 지금 보일 값 — 내가 적은 것이 먼저, 없으면 기본 */
  function recoWhyNot(it, mg) {
    var v = view(it, mg);
    if (!vault(it)) return "볼트 선별본이 아니에요(설치는 따로)";
    if (it.kind !== "skill" && it.kind !== "agent") return "명령은 추천하지 않아요";
    if (!it.rev) return "판을 읽지 못해 추천하지 않아요(내용이 바뀌어도 알 수 없어요)";
    if (v.st === "need") return v.stStale ? "승인을 적은 뒤 판이나 출처가 바뀌었어요 — 다시 검토해 주세요" : "검토 전이에요 — " + defWhy(it) + ". 살펴본 뒤 「승인」을 적으면 나와요";
    if (v.st !== "ok" && v.st !== "base") return "상태가 「" + ST[v.st].label + "」이에요";
    if (!v.reco) return "이 항목의 추천을 꺼 뒀어요";
    if (v.chk === "fail") return v.chkStale ? "이전 판에 검사 실패로 적어 뒀어요 — 이 판에서 다시 적어 주세요" : "검사 실패로 적어 뒀어요";
    return "";
  }
  /* 왜 이 상태인지 한두 줄(자세히 화면) */
  function stNote(it, mg) {
    var v = view(it, mg);
    var s = v.st === "base" ? "「기존 선별」은 볼트에 골라 둔 것이고 도구 연결이 확인됐다는 표시예요 — 내가 살펴보고 승인한 기록은 아니에요."
      : v.st === "need" ? (v.stStale ? "승인을 적은 뒤 판이나 출처가 바뀌었어요(판이 안 적힌 옛 기록도 여기로 와요) — 승인을 이어받지 않으니 다시 살펴봐 주세요." : "아직 검토 전이에요 — " + defWhy(it) + ".")
      : v.st === "ok" ? "내가 이 판(" + (it.rev || "판 없음") + " · " + SRC[it.src] + ")에 적은 승인이에요 — 판이나 출처가 바뀌면 「검토 필요」로 돌아가요."
      : v.st === "list" ? "목록만 보여 줘요 — 볼트 선별본이 아니에요."
      : "내가 적은 「" + ST[v.st].label + "」이에요 — 판이 바뀌어도 그대로 둬요.";
    if (v.chkStale) s += v.chk === "fail" ? " 검사 실패는 이전 판에 적은 것이에요 — 이 판에서 다시 적어 주세요." : " 이전 판에 적은 검사 통과는 이어받지 않았어요.";
    return s;
  }
  function words(q) {
    var out = [];
    String(q || "").toLowerCase().split(/[\s,·/]+/).forEach(function (w) { if (w.length >= 2 && out.indexOf(w) < 0 && out.length < 5) out.push(w); });
    return out;
  }
  function sitOf(id) { for (var i = 0; i < SITS.length; i++) if (SITS[i].id === id) return SITS[i]; return null; }
  /* 추천 — 최대 3개. sit 도 q 도 없으면 고르기 전이다(빈 목록) */
  function recommend(cat, mg, sitId, q) {
    var out = { off: !!(mg && mg.recoOff), need: false, pool: 0, list: [] };
    if (!cat || !cat.ok) return out;
    var pool = cat.items.filter(function (it) { return !recoWhyNot(it, mg); });
    out.pool = pool.length;
    if (out.off) return out;
    var sit = sitOf(sitId), ws = words(q);
    if (!sit && !ws.length) { out.need = true; return out; }
    var scored = [];
    pool.forEach(function (it) {
      var n = it.name.toLowerCase(), g = it.group.toLowerCase(), score = 0, why = [];
      if (sit && sit.groups.indexOf(it.group) >= 0) { score += 3; why.push("갈래 " + it.group); }
      if (sit) { var all = sit.words.filter(function (w) { return n.indexOf(w) >= 0; }), hit = all.filter(function (w) { return !all.some(function (o) { return o !== w && o.indexOf(w) >= 0; }); }).slice(0, 2);   /* research 안의 search 는 한 번만 센다 */ if (hit.length) { score += 2 * hit.length; why.push("이름에 " + hit.join(" · ")); } }
      var qh = ws.filter(function (w) { return n.indexOf(w) >= 0 || g.indexOf(w) >= 0; });
      if (qh.length) { score += 2 * qh.length; why.push("찾는 말 " + qh.join(" · ")); }
      if (ws.length && !qh.length && !sit) return;
      if (score > 0) scored.push({ item: it, score: score, why: why });
    });
    scored.sort(function (a, b) { return b.score - a.score || (a.item.tool === "none") - (b.item.tool === "none") || SRC_ORDER.indexOf(a.item.src) - SRC_ORDER.indexOf(b.item.src) || (a.item.name < b.item.name ? -1 : a.item.name > b.item.name ? 1 : 0); });
    out.list = scored.slice(0, MAX_RECO);
    return out;
  }

  /* ---------- 목록 거르기 · 개수(지금 거른 기준) ---------- */
  function fNorm(F) {
    F = F || {};
    return { q: typeof F.q === "string" ? F.q : "", kind: own(KINDS, F.kind) ? F.kind : "*", src: own(SRC, F.src) ? F.src : "*", tool: F.tool === "on" || F.tool === "none" ? F.tool : "*", st: own(ST, F.st) && F.st !== "cand" ? F.st : "*" };
  }
  function match(it, F, mg, skip) {
    if (skip !== "kind" && F.kind !== "*" && it.kind !== F.kind) return false;
    if (skip !== "src" && F.src !== "*" && it.src !== F.src && it.also.indexOf(F.src) < 0) return false;
    if (skip !== "tool" && F.tool !== "*" && (it.tool === "none") !== (F.tool === "none")) return false;
    if (skip !== "st" && F.st !== "*" && view(it, mg).st !== F.st) return false;
    var ws = words(F.q);
    if (ws.length) { var hay = (it.name + " " + it.group + " " + SRC[it.src] + " " + KINDS[it.kind]).toLowerCase(); for (var i = 0; i < ws.length; i++) if (hay.indexOf(ws[i]) < 0) return false; }
    return true;
  }
  function filter(cat, F, mg) { F = fNorm(F); return cat && cat.ok ? cat.items.filter(function (it) { return match(it, F, mg, ""); }) : []; }
  /* 칩 옆 개수 — 그 칩 묶음만 빼고 나머지 거르기를 건 수(앱 규칙 25) */
  function facet(cat, F, mg, dim) {
    F = fNorm(F);
    var out = { "*": 0 }, L = cat && cat.ok ? cat.items : [];
    L.forEach(function (it) {
      if (!match(it, F, mg, dim)) return;
      out["*"]++;
      var ks = dim === "kind" ? [it.kind] : dim === "src" ? [it.src].concat(it.also) : dim === "tool" ? [it.tool === "none" ? "none" : "on"] : [view(it, mg).st];
      ks.forEach(function (k) { out[k] = (out[k] || 0) + 1; });
    });
    return out;
  }
  function fOn(F) { F = fNorm(F); return !!(words(F.q).length || F.kind !== "*" || F.src !== "*" || F.tool !== "*" || F.st !== "*"); }

  /* ---------- 고치기 — 다음 문서를 돌려준다(원래 것은 그대로). 실패면 { ok:false, why } ---------- */
  function pushLog(mg, e) { mg.log.unshift(e); if (mg.log.length > MAX_LOG) mg.log.length = MAX_LOG; }
  function markText(m, it) {
    var v = seen(m, it);
    return ST[v.st].label + (v.stStale ? "(판 바뀜)" : "") + (v.reco ? "" : " · 추천 끔") + (v.chk !== "none" ? " · " + CHK[v.chk] + (v.chkStale ? "(이전 판)" : "") : "") + (v.cost !== "unknown" ? " · " + COST[v.cost] : "");
  }
  function apply(mg0, a, now, cat) {
    var mg = clone(mgNorm(mg0)), at = ms(now) || 1;
    function done() { mg.updatedAt = at; return { ok: true, mg: mg }; }
    function no(why) { return { ok: false, why: why }; }
    a = a || {};
    if (a.t === "mark") {
      if (typeof a.key !== "string" || !KEY_RE.test(a.key)) return no("항목을 알 수 없어요");
      var it = itemOf(cat, a.key);
      if (!it) return no("지금 목록에 없는 항목이에요 — 목록을 다시 받은 뒤 해 주세요");
      var p = a.patch || {}, prev = mg.marks[a.key] || null, m = Object.assign({}, prev || {}), tag = tagOf(it);
      /* 상태 · 검사는 적는 지금의 출처 · 판에 묶는다. 안 건드린 칸의 옛 묶음은 그대로 둔다(옛 승인 · 통과가 새 판으로 넘어오지 않게) */
      if (own(p, "st")) { if (p.st === "") { delete m.st; delete m.sv; } else if (MARK_ST.indexOf(p.st) >= 0) { m.st = p.st; m.sv = tag; } else return no("모르는 상태예요"); }
      if (own(p, "reco")) { if (p.reco === false) m.reco = false; else delete m.reco; }
      if (own(p, "chk")) { if (p.chk === "pass" || p.chk === "fail") { m.chk = p.chk; m.cv = tag; } else if (p.chk === "none") { delete m.chk; delete m.cv; } else return no("모르는 검사 값이에요"); }
      if (own(p, "cost")) { if (p.cost === "none" || p.cost === "sub" || p.cost === "paid") m.cost = p.cost; else if (p.cost === "unknown") delete m.cost; else return no("모르는 비용 값이에요"); }
      if (own(p, "memo")) { var memo = str(p.memo, MAX_MEMO); if (memo) m.memo = memo; else delete m.memo; }
      m.at = at;
      var next = markNorm(m), from = markText(prev, it), to = markText(next, it);
      if (JSON.stringify(Object.assign({}, prev, { at: 0 })) === JSON.stringify(Object.assign({}, next || {}, { at: 0 })) || (!prev && !next)) return no("바뀐 것이 없어요");
      if (next) mg.marks[a.key] = next; else delete mg.marks[a.key];
      var act = own(p, "memo") && from === to ? "메모" : "상태";
      pushLog(mg, { at: at, key: a.key, name: it.name, act: act, from: act === "메모" ? "" : from, to: act === "메모" ? (next && next.memo ? "적음" : "지움") : to });
      mg.undo = { at: at, label: it.name + " " + act, key: a.key, mark: prev };
      return done();
    }
    if (a.t === "recoAll") {
      var off = a.off === true; if (off === mg.recoOff) return no("바뀐 것이 없어요");
      mg.undo = { at: at, label: off ? "추천 끄기" : "추천 켜기", recoOff: mg.recoOff };
      mg.recoOff = off; pushLog(mg, { at: at, key: "", name: "추천 전체", act: "추천", from: off ? "켬" : "끔", to: off ? "끔" : "켬" });
      return done();
    }
    if (a.t === "candAdd" || a.t === "candEdit") {
      var name = str(a.name, MAX_CNAME), kind = a.kind, memo2 = str(a.memo, MAX_MEMO);
      if (!name) return no("이름을 적어 주세요");
      if (typeof a.name === "string" && a.name.trim().length > MAX_CNAME) return no("이름은 " + MAX_CNAME + "자까지예요");
      if (!own(CKINDS, kind)) return no("종류를 골라 주세요");
      var parts = kind === "combo" ? partsNorm(a.parts) : [];
      if (kind === "combo") {
        if (parts.length < 2) return no("조합은 목록에서 둘 이상 담아 주세요");
        if (Array.isArray(a.parts) && a.parts.length > MAX_PARTS) return no("조합은 " + MAX_PARTS + "개까지예요");
        var gone = parts.filter(function (k) { return !itemOf(cat, k); });
        if (gone.length) return no("지금 목록에 없는 항목이 있어요 — 빼고 다시 해 주세요");
      }
      var idx = -1; mg.cands.forEach(function (c, i) { if (c.id === a.id) idx = i; });
      if (mg.cands.some(function (c) { return c.id !== a.id && c.kind === kind && c.name.toLowerCase() === name.toLowerCase(); })) return no("같은 이름의 후보가 이미 있어요");
      if (a.t === "candAdd") {
        if (typeof a.id !== "string" || !CID_RE.test(a.id) || idx >= 0) return no("후보 번호가 맞지 않아요 — 다시 눌러 주세요");
        if (mg.cands.length >= MAX_CANDS) return no("후보는 " + MAX_CANDS + "개까지예요 — 안 쓰는 후보를 빼 주세요");
        mg.cands.unshift({ id: a.id, kind: kind, name: name, memo: memo2, parts: parts, st: "cand", chk: "none", cost: "unknown", at: at, madeAt: at });
        pushLog(mg, { at: at, key: a.id, name: name, act: "후보 등록", from: "", to: CKINDS[kind] });
        mg.undo = { at: at, label: name + " 후보 등록", id: a.id, cand: null, idx: 0 };
        return done();
      }
      if (idx < 0) return no("그 후보가 없어요 — 다른 곳에서 뺐을 수 있어요");
      var old = mg.cands[idx], nx = Object.assign({}, old, { kind: kind, name: name, memo: memo2, parts: parts, at: at });
      if (old.kind === nx.kind && old.name === nx.name && old.memo === nx.memo && JSON.stringify(old.parts) === JSON.stringify(nx.parts)) return no("바뀐 것이 없어요");
      mg.cands[idx] = nx; pushLog(mg, { at: at, key: a.id, name: name, act: "후보 고침", from: old.name === name ? "" : old.name, to: old.name === name ? "내용" : name });
      mg.undo = { at: at, label: name + " 고침", id: a.id, cand: old, idx: idx };
      return done();
    }
    if (a.t === "candSet" || a.t === "candDel") {
      var j = -1; mg.cands.forEach(function (c, i) { if (c.id === a.id) j = i; });
      if (j < 0) return no("그 후보가 없어요 — 다른 곳에서 뺐을 수 있어요");
      var c0 = mg.cands[j];
      if (a.t === "candDel") {
        mg.cands.splice(j, 1); pushLog(mg, { at: at, key: c0.id, name: c0.name, act: "후보 뺌", from: ST[c0.st].label, to: "" });
        mg.undo = { at: at, label: c0.name + " 빼기", id: c0.id, cand: c0, idx: j };
        return done();
      }
      var q = a.patch || {}, c1 = Object.assign({}, c0);
      if (own(q, "st")) { if (CAND_ST.indexOf(q.st) < 0) return no("모르는 상태예요"); c1.st = q.st; }
      if (own(q, "chk")) { if (!own(CHK, q.chk)) return no("모르는 검사 값이에요"); c1.chk = q.chk; }
      if (own(q, "cost")) { if (!own(COST, q.cost)) return no("모르는 비용 값이에요"); c1.cost = q.cost; }
      if (c1.st === c0.st && c1.chk === c0.chk && c1.cost === c0.cost) return no("바뀐 것이 없어요");
      c1.at = at; mg.cands[j] = c1;
      var ct = function (c) { return ST[c.st].label + " · " + CHK[c.chk] + " · " + COST[c.cost]; };
      pushLog(mg, { at: at, key: c0.id, name: c0.name, act: "후보 상태", from: ct(c0), to: ct(c1) });
      mg.undo = { at: at, label: c0.name + " 상태", id: c0.id, cand: c0, idx: j };
      return done();
    }
    if (a.t === "undo") {
      var u = mg.undo; if (!u) return no("되돌릴 것이 없어요");
      if (u.key) { if (u.mark) mg.marks[u.key] = u.mark; else delete mg.marks[u.key]; }
      else if (u.id) {
        var k2 = -1; mg.cands.forEach(function (c, i) { if (c.id === u.id) k2 = i; });
        if (u.cand) { if (k2 >= 0) mg.cands[k2] = u.cand; else mg.cands.splice(Math.min(u.idx, mg.cands.length), 0, u.cand); }
        else if (k2 >= 0) mg.cands.splice(k2, 1);
      } else mg.recoOff = u.recoOff;
      pushLog(mg, { at: at, key: u.key || u.id || "", name: u.label, act: "되돌림", from: "", to: "" });
      mg.undo = null;
      return done();
    }
    return no("모르는 동작이에요");
  }

  /* ---------- 화면 글 ---------- */
  function ago(msv) {
    if (msv == null || !(msv >= 0)) return "";
    var m = Math.floor(msv / 60000);
    return m < 1 ? "방금" : m < 60 ? m + "분 전" : m < 48 * 60 ? Math.floor(m / 60) + "시간 전" : Math.floor(m / 1440) + "일 전";
  }
  function day(t) { if (!t) return ""; var d = new Date(t); return (d.getMonth() + 1) + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
  var OPS = { add: "새로 생김", del: "사라짐", chg: "내용 바뀜", mov: "자리 · 도구 바뀜" };
  function changeText(c) { return KINDS[c.k] + " " + c.n + " — " + OPS[c.op] + " (" + SRC[c.s] + ")"; }
  function logText(e) { return (e.name || "") + " — " + e.act + (e.from || e.to ? ": " + (e.from ? e.from + " → " : "") + (e.to || "없음") : ""); }
  /* 출처 줄 — 합치기 전 출처별 수(목록 줄 수와 다르다는 것을 화면이 같이 적는다 · 앱 규칙 33) */
  function srcLine(cat) {
    if (!cat || !cat.ok) return [];
    return SRC_ORDER.map(function (s) {
      var c = cat.counts[s], n = c.skill + c.agent + c.command;
      return { id: s, label: SRC[s], n: n, text: Object.keys(KINDS).filter(function (k) { return c[k]; }).map(function (k) { return KINDS[k] + " " + c[k]; }).join(" · ") || "0" };
    });
  }
  function candCounts(mg) { var o = { all: mg.cands.length }; CAND_ST.forEach(function (s) { o[s] = 0; }); mg.cands.forEach(function (c) { o[c.st]++; }); return o; }
  function howTo(it) { return it.kind === "skill" ? "대화에서 /" + it.name : it.kind === "agent" ? "대화에서 「" + it.name + " 에이전트로」" : "/" + it.name; }
  function newId(rand) { var s = ""; while (s.length < 10) s += Math.floor((rand || Math.random)() * 36).toString(36); return "c-" + s; }

  var api = {
    KINDS: KINDS, CKINDS: CKINDS, SRC: SRC, SRC_ORDER: SRC_ORDER, TOOL: TOOL, ST: ST, MARK_ST: MARK_ST, CAND_ST: CAND_ST, CHK: CHK, COST: COST, SITS: SITS,
    MAX_RECO: MAX_RECO, MAX_CANDS: MAX_CANDS, MAX_LOG: MAX_LOG, MAX_MEMO: MAX_MEMO, MAX_CNAME: MAX_CNAME, MAX_PARTS: MAX_PARTS, KEY_RE: KEY_RE,
    catNorm: catNorm, mgNorm: mgNorm, mgNewer: mgNewer, itemOf: itemOf, defSt: defSt, defWhy: defWhy, tagOf: tagOf, view: view, recoWhyNot: recoWhyNot, stNote: stNote, recommend: recommend,
    fNorm: fNorm, filter: filter, facet: facet, fOn: fOn, apply: apply, ago: ago, day: day, changeText: changeText, logText: logText,
    srcLine: srcLine, candCounts: candCounts, howTo: howTo, newId: newId, WEEK_FAIL: WEEK_FAIL, weekNorm: weekNorm, weekNote: weekNote,
    G_MISS: G_MISS, guardNorm: guardNorm, guardNote: guardNote, healthNote: healthNote, CAT_TTL: CAT_TTL, CAT_RETRY: CAT_RETRY, CAT_WAIT: CAT_WAIT, loadWhy: loadWhy
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ABIL = api;
})(typeof window !== "undefined" ? window : globalThis);
