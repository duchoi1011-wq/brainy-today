/* ---------- L3 관제 · 관계 성장 — 실전 만남 주간 목표 (MEETDESK, 2026-12-24).
   화면은 그리지 않는다 — src/l3.html 이 그린다. node 에서도 돈다(tests/l3/meet.cjs).
   기록은 이 앱 전용 문서 하나(PATH = rel.meet/main) — 다른 앱 · 운동 · 사업 · 학습 · 볼트 기록은 읽지도 쓰지도 않는다.
   쓰기는 l3.html 이 「서버에서 읽기 → 여기 변환 → 버전 맞춰 쓰기(BRAINY.read/put)」로만 하고, 사람이 단추를 누르기 전에는 쓰지 않는다.
   문서 모양 { v: 1,
     goals: [{ n 주당 횟수 1~7, from 그 목표가 시작된 주의 월요일 "YYYY-MM-DD", at }]   — 주마다 그 주 월요일 이전 마지막 것이 그 주 목표(지난 주 목표는 그대로)
     steps: [{ id, week 월요일, kind find|book|meet|other, text, done, doneAt, at, carried }] — 이번 주 다음 행동(모임 찾기 · 약속 잡기 · 만나서 대화 · 직접)
     meets: [{ id, date 실제로 만난 날, kind group|date|intro|etc|"", note, at, step }] — 실제 만남 기록. 이것만 횟수로 센다 }
   셈 규칙:
     · 횟수 = 그 주(월~일) 날짜의 meets 만. 걸음(steps)을 끝낸 것 · 「만나서 대화」 걸음 체크 · 큰바위 연습 · 계획은 세지 않는다 — 실제로 했다고 짐작하지 않는다.
     · 미래 날짜 만남은 받지 않는다(아직 일어나지 않은 일). 지난 날짜는 받는다(늦게 적기).
     · 주가 바뀌면 이번 주는 0 부터 — 지난주는 「지난주 n / 목표」 한 줄과 못 한 걸음(옮길지는 사람이 고름).
     · 판이 v: 1 이 아니거나(빠짐 포함) · 객체가 아닌 문서 · goals / steps / meets 가 목록(배열)이 아닌 문서는 덮지 않는다(ok: false — 비어 있음 null 만 빈 목록으로 봄).
       모르는 칸 · 모르는 줄(꼴이 다른 줄)은 판정에서만 빼고, 쓸 때는 그대로 둔다.
     · 화면은 이번 주(월~일) 기록만 세고, 이번 주 밖 기록(older)은 접힌 「이전 만남」에서 고치기 · 지우기 · 되돌리기.
   메모에 전화 · 메일 · 주소(URL) 꼴이 들어오면 지운다(scrub) — 이름은 글만으로 못 가리므로 화면에서 「이름 · 연락처는 적지 않아요」로 안내. ---------- */
var MEETDESK = (function () {
  var PATH = "rel.meet/main", V = 1, DEFAULT_GOAL = 1, MAX_GOAL = 7, TEXT_MAX = 80, NOTE_MAX = 120;
  var KINDS = [
    { id: "find", icon: "🔎", name: "모임 찾기", hint: "예: 이번 주 토요일 독서 모임 하나 찾아 신청" },
    { id: "book", icon: "📅", name: "약속 잡기", hint: "예: 소개받은 분께 목요일 저녁 커피 제안" },
    { id: "meet", icon: "☕", name: "만나서 대화", hint: "예: 모임에서 처음 보는 사람과 5분 대화" },
    { id: "other", icon: "✏️", name: "직접 쓰기", hint: "이번 주에 할 한 걸음" }
  ];
  var MEET_KINDS = [{ id: "group", name: "모임" }, { id: "date", name: "1:1 약속" }, { id: "intro", name: "소개" }, { id: "etc", name: "그 밖" }];
  function kindOf(id) { return KINDS.filter(function (k) { return k.id === id; })[0] || null; }
  function meetKindOf(id) { return MEET_KINDS.filter(function (k) { return k.id === id; })[0] || null; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function isYmd(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "")); if (!m) return false;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3];
  }
  function parse(s) { var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(s, n) { var d = parse(s); return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); }
  /* 그 날이 든 주의 월요일 — 큰바위 weekStart 와 같은 셈(월~일, 이 기기 시간) */
  function weekStart(s) { var d = parse(s); return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))); }
  function today(now) { return ymd(now || new Date()); }
  function daysBetween(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function okGoal(n) { return typeof n === "number" && Math.floor(n) === n && n >= 1 && n <= MAX_GOAL; }
  /* 연락처 꼴 지우기 — 큰바위 scrubPII 와 같은 뜻(전화 · 메일 · 주소 · 계정 · 긴 숫자) */
  function scrub(t) {
    return String(t == null ? "" : t).replace(/https?:\/\/\S+|www\.\S+/gi, "[주소 지움]").replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[메일 지움]")
      .replace(/(\+?82[\s-]?)?0\d{1,2}[\s.-]?\d{3,4}[\s.-]?\d{4}/g, "[전화 지움]").replace(/(^|[^\w])@[A-Za-z0-9_.]{3,}/g, "$1[계정 지움]")
      .replace(/\d[\d\s-]{8,}\d/g, "[숫자 지움]");
  }
  function clean(t, max) { return scrub(String(t == null ? "" : t).replace(/\s+/g, " ").trim()).slice(0, max); }
  function uid() { return "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* 읽은 문서 → 판정용. ok=false 면 쓰지 않는다(모르는 모양) */
  var LISTS = ["goals", "steps", "meets"];
  function isGoal(g) { return !!g && typeof g === "object" && okGoal(g.n) && isYmd(g.from); }
  function isStep(x) { return !!x && typeof x === "object" && typeof x.id === "string" && !!x.id && isYmd(x.week) && !!kindOf(x.kind) && typeof x.text === "string"; }
  function isMeet(m) { return !!m && typeof m === "object" && typeof m.id === "string" && !!m.id && isYmd(m.date); }
  /* 문서 모양 — 판(v === 1)과 세 목록이 배열(또는 없음/null)인지. 아니면 덮지 않는다 */
  function shapeOk(raw) {
    if (typeof raw !== "object" || Array.isArray(raw) || raw.v !== V) return false;
    return LISTS.every(function (k) { return raw[k] == null || Array.isArray(raw[k]); });
  }
  function norm(raw) {
    if (raw == null) return { ok: true, started: false, goals: [], steps: [], meets: [] };
    if (!shapeOk(raw)) return { ok: false, started: false, goals: [], steps: [], meets: [] };
    var goals = arr(raw.goals).filter(isGoal).slice().sort(function (a, b) { return a.from < b.from ? -1 : a.from > b.from ? 1 : 0; });
    var steps = arr(raw.steps).filter(isStep);
    var meets = arr(raw.meets).filter(isMeet);
    return { ok: true, started: goals.length > 0, goals: goals, steps: steps, meets: meets };
  }
  /* 그 주(월요일)의 목표 — 그 주 월요일까지 정한 마지막 값. 시작 전 주면 0 */
  function goalFor(N, wk) { var g = 0; N.goals.forEach(function (x) { if (x.from <= wk) g = x.n; }); return g; }

  /* ── 변환 — 서버에서 막 읽은 문서(raw)를 받아 새 문서를 돌려준다. 바꿀 줄만 바꾸고 나머지는 그대로. 잘못된 입력은 { err } ── */
  function base(raw) {
    var d = raw && typeof raw === "object" && !Array.isArray(raw) ? JSON.parse(JSON.stringify(raw)) : {};
    d.v = V; d.goals = arr(d.goals); d.steps = arr(d.steps); d.meets = arr(d.meets); return d;
  }
  function guard(raw) { return norm(raw).ok ? null : { err: "기록 문서 모양을 몰라 덮지 않았어요 — 다른 판에서 쓴 것일 수 있어요." }; }
  /* 목표 정하기 · 바꾸기 — 이번 주부터 적용(지난 주 목표는 그대로) */
  function setGoal(raw, n, day, at) {
    var g = guard(raw); if (g) return g;
    if (!okGoal(n)) return { err: "목표는 주 1~" + MAX_GOAL + "회로 정해요." };
    var d = base(raw), wk = weekStart(day);
    d.goals = d.goals.filter(function (x) { return !(isGoal(x) && x.from >= wk); }).concat([{ n: n, from: wk, at: at }]);   /* 꼴 모를 줄은 그대로 */
    return { doc: d };
  }
  function addStep(raw, o, day, at, id) {
    var g = guard(raw); if (g) return g;
    var k = kindOf(o && o.kind); if (!k) return { err: "걸음 종류를 골라요." };
    var text = clean(o.text, TEXT_MAX);
    if (!text && k.id === "other") return { err: "할 걸음을 적어요." };
    var d = base(raw);
    d.steps.push({ id: id || uid(), week: weekStart(day), kind: k.id, text: text, done: false, doneAt: "", at: at });
    return { doc: d };
  }
  /* 고치기 · 지우기는 꼴이 맞는 줄만 — 꼴 모를 줄은 건드리지 않는다 */
  function findIx(list, id, key) { var ok = key === "steps" ? isStep : isMeet; for (var i = 0; i < list.length; i++) if (ok(list[i]) && list[i].id === id) return i; return -1; }
  function setStep(raw, id, patch, at) {
    var g = guard(raw); if (g) return g;
    var d = base(raw), i = findIx(d.steps, id, "steps"); if (i < 0) return { err: "그 걸음을 찾지 못했어요 — 다른 곳에서 지웠을 수 있어요." };
    var s = Object.assign({}, d.steps[i]);
    if (patch.kind != null) { if (!kindOf(patch.kind)) return { err: "걸음 종류를 골라요." }; s.kind = patch.kind; }
    if (patch.text != null) { s.text = clean(patch.text, TEXT_MAX); if (!s.text && s.kind === "other") return { err: "할 걸음을 적어요." }; }
    if (patch.done != null) { s.done = !!patch.done; s.doneAt = patch.done ? at : ""; }
    d.steps[i] = s; return { doc: d };
  }
  /* 지우기 — 지운 줄과 자리를 같이 돌려준다(되돌리기용) */
  function del(raw, key, id) {
    var g = guard(raw); if (g) return g;
    if (key !== "steps" && key !== "meets") return { err: "지울 것을 몰라요." };
    var d = base(raw), i = findIx(d[key], id, key); if (i < 0) return { err: "이미 지워졌어요." };
    var item = d[key][i]; d[key].splice(i, 1); return { doc: d, removed: { key: key, item: item, index: i } };
  }
  function restore(raw, removed) {
    var g = guard(raw); if (g) return g;
    if (!removed || (removed.key !== "steps" && removed.key !== "meets") || !removed.item) return { err: "되돌릴 것이 없어요." };
    var d = base(raw), list = d[removed.key];
    if (findIx(list, removed.item.id, removed.key) < 0) list.splice(Math.min(Math.max(0, removed.index | 0), list.length), 0, removed.item);
    return { doc: d };
  }
  /* 지난주 못 한 걸음을 이번 주로 — 사람이 누를 때만 */
  function carry(raw, fromWk, day) {
    var g = guard(raw); if (g) return g;
    var d = base(raw), wk = weekStart(day), n = 0;
    d.steps = d.steps.map(function (s) { if (isStep(s) && s.week === fromWk && !s.done) { n++; return Object.assign({}, s, { week: wk, carried: fromWk }); } return s; });
    return n ? { doc: d, n: n } : { err: "옮길 걸음이 없어요." };
  }
  function meetFields(o, day) {
    var date = String((o && o.date) || "");
    if (!isYmd(date)) return { err: "만난 날을 골라요." };
    if (date > day) return { err: "아직 오지 않은 날은 기록할 수 없어요 — 만난 뒤에 적어요." };
    var k = o.kind ? meetKindOf(o.kind) : null;
    return { date: date, kind: k ? k.id : "", note: clean(o.note, NOTE_MAX) };
  }
  function addMeet(raw, o, day, at, id) {
    var g = guard(raw); if (g) return g;
    var f = meetFields(o, day); if (f.err) return f;
    var d = base(raw);
    d.meets.push({ id: id || uid(), date: f.date, kind: f.kind, note: f.note, at: at, step: String((o && o.step) || "") });
    return { doc: d };
  }
  function editMeet(raw, id, o, day, at) {
    var g = guard(raw); if (g) return g;
    var f = meetFields(o, day); if (f.err) return f;
    var d = base(raw), i = findIx(d.meets, id, "meets"); if (i < 0) return { err: "그 만남 기록을 찾지 못했어요 — 다른 곳에서 지웠을 수 있어요." };
    d.meets[i] = Object.assign({}, d.meets[i], { date: f.date, kind: f.kind, note: f.note, editedAt: at });
    return { doc: d };
  }

  /* 그 날짜가 day 가 든 주(월~일)인지 — 저장 · 지우기 안내 문구가 이번 주 횟수에 드는지 맞게 말하려고 */
  function inWeek(date, day) { var wk = weekStart(day); return isYmd(date) && date >= wk && date <= addDays(wk, 6); }
  /* 화면용 요약 — 이번 주 · 지난주 · 이번 주 밖 기록(older) */
  function view(raw, day) {
    var N = norm(raw), wk = weekStart(day), end = addDays(wk, 6), lw = addDays(wk, -7), lend = addDays(wk, -1);
    var inW = function (a, b) { return function (m) { return m.date >= a && m.date <= b; }; };
    var byDate = function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : String(b.at || "").localeCompare(String(a.at || "")); };
    var goal = goalFor(N, wk), meets = N.meets.filter(inW(wk, end)).sort(byDate), count = meets.length;
    var older = N.meets.filter(function (m) { return !inW(wk, end)(m); }).sort(byDate);   /* 이번 주 밖(지난 날짜로 적었거나 날짜를 고친 것) — 접힌 「이전 만남」에서 고치기 · 지우기 */
    var steps = N.steps.filter(function (s) { return s.week === wk; }).sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || String(a.at || "").localeCompare(String(b.at || "")); });
    var lgoal = goalFor(N, lw), lmeets = N.meets.filter(inW(lw, lend)), lundone = N.steps.filter(function (s) { return s.week === lw && !s.done; });
    var last = lgoal || lmeets.length || lundone.length ? { start: lw, end: lend, goal: lgoal, count: lmeets.length, achieved: lgoal > 0 && lmeets.length >= lgoal, undone: lundone } : null;
    return { ok: N.ok, started: N.started, goal: goal, week: { start: wk, end: end, daysLeft: Math.max(0, daysBetween(day, end) + 1) },
      count: count, remain: Math.max(0, goal - count), achieved: goal > 0 && count >= goal, meets: meets, steps: steps,
      next: steps.filter(function (s) { return !s.done; })[0] || null, last: last, total: N.meets.length, older: older };
  }
  /* 관제 「목표 근거와 미확인」에 넣을 줄 — st: "" | loading | ok | off | nologin. 근거는 직접 남긴 만남 기록만 */
  function goalItem(st, v) {
    var src = "관계 성장 실전 만남 기록(직접 남김) — 계획 · 걸음 · 큰바위 연습은 안 셈";
    if (st === "ok" && v && v.ok && v.started && v.goal) return { yes: true, t: "이번 주 실제 만남 " + v.count + " / " + v.goal + "회" + (v.achieved ? " — 달성" : " — 남은 " + v.remain + "회"), src: src };
    if (st === "ok" && v && v.ok) return { yes: false, t: "이번 주 실제 만남 횟수", why: "주간 만남 목표를 아직 정하지 않았어요 — 위 「실전 만남」 칸에서 정하면 직접 남긴 기록으로 세요." };
    if (st === "ok") return { yes: false, t: "이번 주 실제 만남 횟수", why: "실전 만남 기록 문서 모양을 몰라 세지 않았어요." };
    if (st === "off" || st === "nologin") return { yes: false, t: "이번 주 실제 만남 횟수", why: st === "nologin" ? "로그인하지 않아 실전 만남 기록을 못 읽었어요(기록이 없다는 뜻이 아니에요)." : "실전 만남 기록을 읽지 못했어요 — 기록이 있는지 모르는 상태예요(0과 달라요)." };
    return null;   /* 아직 읽는 중 — 관제의 기본 문구 그대로 */
  }
  return { PATH: PATH, V: V, DEFAULT_GOAL: DEFAULT_GOAL, MAX_GOAL: MAX_GOAL, KINDS: KINDS, MEET_KINDS: MEET_KINDS, kindOf: kindOf, meetKindOf: meetKindOf,
    today: today, weekStart: weekStart, addDays: addDays, isYmd: isYmd, inWeek: inWeek, shapeOk: shapeOk, scrub: scrub, norm: norm, goalFor: goalFor,
    setGoal: setGoal, addStep: addStep, setStep: setStep, del: del, restore: restore, carry: carry, addMeet: addMeet, editMeet: editMeet,
    view: view, goalItem: goalItem, uid: uid };
})();
if (typeof module !== "undefined" && module.exports) module.exports = MEETDESK;
