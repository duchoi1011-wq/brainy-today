/* ---------- L3 관제 — L3(분기 목표)마다 「미션 · 태스크 · 다음 행동 · 목표 근거와 미확인」을 묶는다 (DESK, 2026-12-23 —
   기존 관제 앱이 있는 L3 는 빼고, 없는 L3 만 새 관제 자리로).
   화면은 그리지 않는다 — src/l3.html 이 쓴다. node 에서도 돈다(tests/l3/desk.cjs). 재료는 맥이 올린 snapshot/main 하나(읽기만):
     l3  { period, list[{ key, goal, role }], hubs{ 허브: { l3, st, arch, due, goal, mis, amis, mc } }, at }   ← dash_sync.py _export_l3
     tasks [{ title, project, status, due, done, total, next }] (열린 태스크만)                                 ← dash_sync.py _export_tasks
     projects [{ name, short, parent, metrics[{ label, now, goal, unit, asOf }] }]                              ← 밤 점검
   규칙은 홈과 한 벌 — 허브 찾기 · 프로젝트 고르기 · L3 정하기는 L3(home-l3.js), 미션 묶기는 MISSION(home-mission.js).
   미션 링크 중 열린 목록에 없는 것: 맥이 센 완료(mc.d) · 보관(mc.a), 나머지는 상태를 모름(미확인) — 홈 misShut 과 같은 셈.

   PAGES = 이 앱이 맡는 관제 자리(주소 · 이어지는 앱 · 목표 수를 셀 근거가 어디서 와야 하는지). 목표 글 · 숫자 · 허브 · 미션 · 태스크는
   코드에 넣지 않는다 — 모두 볼트에서 온다. 개인 수치(몸 목표 · 매출 · 거래처 이름)도 코드에 적지 않는다(공개 저장소).
   focus = 그 L3 목표를 바로 겨냥한 미션 이름(예: 학습 L3 의 워크숍 — 한 허브에 다른 학습 미션이 섞여 있음). 맞는 미션을 허브 안 맨 앞에 두고
   「L3 목표 미션」으로 표시, 다음 행동도 그 미션 태스크부터. 없으면 차례 그대로.
   ELSEWHERE = 이미 관제 앱이 있는 L3 — 그 앱을 그대로 쓴다(이 앱은 링크만, 화면을 다시 만들지 않는다).
   지표 근거(metricHas) = 지금 값 전체가 숫자 꼴(정수 · 세 자리 쉼표 · 소수, 0 포함) + 정해 둔 단위(UNITS)이고 asOf 가 달력 날짜(또는 바른 ISO 시각)일 때만.
     「미확인」 · 「-」 · 빈칸 · 「3곳(추정)」 같은 꼬리말 · 틀린 쉼표 · 틀린 날짜는 미확인 쪽.
   미션 없는 허브 = 「## 미션」 절을 일부러 비워 둔 허브일 수 있다 — 절이 없다거나 정해지지 않았다고 단정하지 않고 「현재 연결된 미션이 없어요」만 말한다.
   shortcut: 자리 · 이어지는 앱 표가 코드에 있다 — 사업 운영 정본 JSON 이 /log 확인으로 생기면 그쪽으로 옮길지 정한다. ---------- */
var DESK = (function () {
  var L3m = typeof L3 !== "undefined" ? L3 : (typeof require === "function" ? require("./home-l3.js") : null);
  var MIS = typeof MISSION !== "undefined" ? MISSION : (typeof require === "function" ? require("./home-mission.js") : null);
  var PAGES = [
    { id: "biz", l3: "사업운영", name: "사업 운영", tab: "사업", icon: "🤝", focus: /직접 거래처/,
      measure: "직접 사고파는 거래처 확정 수",
      why: "거래처 장부(사업 운영 정본)가 아직 없어요 — /log 로 확인한 뒤에 생겨요. 그전에는 몇 곳인지 세지 않고, 후보와 확정도 나누지 않아요.",
      more: [{ t: "사업체별 이번 달 매출", why: "이 앱은 매출을 읽지 않아요 — 연결 상태와 숫자는 광고 한눈에서 봐요.", href: "../ads/", app: "광고 한눈에" }],
      apps: [{ name: "프로젝트 작업실", href: "../pw/", does: "태스크를 Brainy와 같이 진행 · 완료 기준 체크" },
        { name: "광고 한눈에", href: "../ads/", does: "브랜드별 매출 · 광고 지표" }] },
    { id: "learn", l3: "학습", name: "학습 · 워크숍", tab: "학습", icon: "🎓", focus: /워크숍/,
      measure: "이번 달 오프라인 워크숍을 연 횟수",
      why: "워크숍을 연 날 · 모인 사람 기록을 읽는 곳이 아직 없어요. 지금 근거는 준비 태스크를 끝낸 기록뿐이에요(열었다는 근거는 아님).",
      more: [],
      apps: [{ name: "프로젝트 작업실", href: "../pw/", does: "워크숍 준비 태스크 진행" },
        { name: "강의 실습", href: "../course/", does: "강의 차시를 실습으로" },
        { name: "광고 실습", href: "../ad/", does: "광고 학습 · 집행판" },
        { name: "러닝 노트", href: "../palace/", does: "배운 것 체화" }] },
    { id: "rel", l3: "여자친구 사귀기", name: "관계 성장", tab: "관계", icon: "🌱", workout: true,   /* 운동 실제 수행 칸(l3-workout.js) — 몸 목표 근거 */
      meet: true,   /* 실전 만남 주간 목표 칸(l3-meet.js) — 만남 횟수 근거는 이 칸에 직접 남긴 기록만. 읽기 전 · 실패 문구는 MEETDESK.goalItem */
      measure: "이번 주 실제 만남 횟수",
      why: "실전 만남 기록을 아직 읽는 중이에요 — 이 앱 「실전 만남」 칸에 직접 남긴 기록만 세요(계획 · 큰바위 연습은 안 셈). 몸 목표는 프로젝트 지표에 날짜와 값이 있을 때만 근거로 봐요.",
      more: [],
      apps: [{ name: "큰바위 훈련기", href: "../bigrock/", does: "대화 · 사회성 연습과 실전 복기" },
        { name: "운동 자세", href: "../pose/", does: "오늘 운동 · 자세 확인" },
        { name: "보컬 코치", href: "../vocal/", does: "버스킹 노래 연습" },
        { name: "콘텐츠 관제", href: "../cw/", does: "모솔 채널 편 진행" }] }
  ];
  var ELSEWHERE = { "채널운영": { name: "콘텐츠 관제", href: "../cw/" }, "광고운영": { name: "광고 한눈에", href: "../ads/" } };
  var RANK = { "진행": 0, "할일": 1, "보류": 2 };
  function tkey(s) { return String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim(); }
  function nz(v) { return String(v || "").replace(/\s+/g, ""); }
  function rank(st) { var r = RANK[String(st || "").trim()]; return r == null ? 3 : r; }
  function hubRank(h) { var s = String((h && h.st) || ""); return /진행/.test(s) ? 0 : /구상|할일/.test(s) ? 1 : /보류/.test(s) ? 2 : 3; }
  function page(id) { return PAGES.filter(function (p) { return p.id === id; })[0] || null; }
  function pageOfL3(k) { return PAGES.filter(function (p) { return p.l3 === k; })[0] || null; }
  /* 지표 지금 값 — 숫자 전체가 바른 꼴일 때만: 정수 · 세 자리 쉼표(1,200) · 소수(2.5) + (띄어도 되는) 단위 하나(UNITS 목록 그대로).
     「3곳(추정)」 · 「3미확인」 · 「3 추정」 · 「1,,2」 · 「1,20」 · 「3?」 같은 꼬리말 · 틀린 쉼표는 미확인 쪽. 0 · "0" · "0곳" 은 근거. */
  var UNITS = ["곳", "명", "원", "천원", "만원", "억원", "회", "번", "개", "건", "편", "권", "점", "일", "주", "개월", "분", "시간", "kg", "g", "cm", "km", "%"];
  var NUM = new RegExp("^[+-]?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?(?:\\s?(?:" + UNITS.join("|") + "))?$");
  function realNow(v) {
    if (typeof v === "number") return isFinite(v);
    return typeof v === "string" && NUM.test(v.trim());
  }
  /* 지표 날짜 — 달력에 있는 YYYY-MM-DD, 또는 그 뒤에 바른 ISO 시각(T시:분[:초[.소수]] + Z 나 ±시:분)만. 「2026-01-01 쯤」 · 「2026-01-01T25:00」 은 안 됨 */
  var DAY = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?(?:Z|[+-](\d{2}):?(\d{2}))?)?$/;
  function realDay(v) {
    if (typeof v !== "string") return false;
    var m = DAY.exec(v.trim()); if (!m) return false;
    var y = +m[1], mo = +m[2], d = +m[3], t = new Date(Date.UTC(y, mo - 1, d));
    if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return false;
    if (m[4] != null && (+m[4] > 23 || +m[5] > 59 || (m[6] != null && +m[6] > 59))) return false;
    return m[7] == null || (+m[7] <= 14 && +m[8] <= 59);
  }
  function metricHas(m) { return !!m && realNow(m.now) && realDay(m.asOf); }

  /* 모든 열린 태스크 → { key, title, status, due, done, total, next, proj(고른 프로젝트 이름), l3 } */
  function tasksOf(main, d, ps) {
    return ((main && main.tasks) || []).filter(function (t) { return t && t.title; }).map(function (t) {
      var p = L3m.pick(ps, t.project, d), proj = p ? p.name : String(t.project || "");
      return { key: tkey(t.title), title: String(t.title), status: String(t.status || ""), due: String(t.due || ""), done: +t.done || 0, total: +t.total || 0,
        next: String(t.next || ""), proj: proj, l3: proj ? L3m.of(d, proj, ps) : "" };
    });
  }
  function projects(main, d) {
    var base = (main && main.projects) || [], raws = ((main && main.tasks) || []).map(function (t) { return String((t && t.project) || ""); });
    return L3m.merge(base, d, raws);
  }
  function byNext(a, b) { return rank(a.status) - rank(b.status) || (a.due || "9999").localeCompare(b.due || "9999") || a.title.localeCompare(b.title, "ko"); }

  /* 한 L3 의 관제 모델 — 재료가 없으면 null(화면은 「아직 못 받음」).
     ext.goal = 목표 수 줄을 바꿀 근거({ yes, t, src | why }) — 관계 성장의 실전 만남(MEETDESK.goalItem)처럼 이 앱이 따로 읽은 기록. 없으면 PAGES 의 기본 미확인 줄 */
  function model(main, key, ext) {
    var d = L3m.data(main); if (!d) return null;
    var pg = pageOfL3(key), focus = pg && pg.focus, info = L3m.info(d, key) || { key: key, goal: "", role: "" }, ps = projects(main, d), all = tasksOf(main, d, ps);
    var names = [], seen = {};
    Object.keys(d.hubs).concat(ps.map(function (p) { return p && p.name; })).forEach(function (n) {
      if (!n || seen[nz(n)] || L3m.of(d, n, ps) !== key) return;
      seen[nz(n)] = 1; names.push(n);
    });
    var hubs = names.map(function (n) {
      var h = L3m.hub(d, n, ps) || {}, p = ps.filter(function (x) { return x && x.name === n; })[0] || null;
      var ts = all.filter(function (t) { return nz(t.proj) === nz(n); }).sort(byNext);
      var ms = MIS.parse(h.mis || "", tkey), G = MIS.group(ms, ts);
      var missions = G.groups.map(function (g) {
        var c = (h.mc && h.mc[g.name]) || {}, dn = Math.max(0, +c.d || 0), ar = Math.max(0, +c.a || 0);
        return { name: g.name, focus: !!(focus && focus.test(g.name)), tasks: g.tasks.slice().sort(byNext), links: g.missing.length + g.tasks.length, closed: dn, arch: ar, unknown: Math.max(0, g.missing.length - dn - ar) };
      }).sort(function (a, b) { return (b.focus ? 1 : 0) - (a.focus ? 1 : 0); });
      return { name: n, st: String(h.st || ""), arch: String(h.arch || ""), due: String(h.due || ""), goal: String(h.goal || (p && p.deliverable) || ""),
        missions: missions, none: G.none, open: ts.length, metrics: (p && Array.isArray(p.metrics) ? p.metrics : []).filter(function (m) { return m && m.label; }) };
    }).sort(function (a, b) { return (a.arch ? 1 : 0) - (b.arch ? 1 : 0) || hubRank(a) - hubRank(b) || (b.open ? 1 : 0) - (a.open ? 1 : 0) || a.name.localeCompare(b.name, "ko"); });
    var live = hubs.filter(function (h) { return !h.arch; }), arch = hubs.filter(function (h) { return h.arch; });
    var where = {}, aim = {}; live.forEach(function (h) { h.missions.forEach(function (m) { m.tasks.forEach(function (t) { where[t.key] = m.name; if (m.focus) aim[t.key] = 1; }); }); });
    var open = [].concat.apply([], live.map(function (h) { return h.missions.reduce(function (a, m) { return a.concat(m.tasks); }, []).concat(h.none); }));
    var actions = open.filter(function (t) { return rank(t.status) <= 1; }).sort(function (a, b) { return (aim[b.key] ? 1 : 0) - (aim[a.key] ? 1 : 0) || byNext(a, b); })
      .map(function (t) { return Object.assign({ mission: where[t.key] || "", focus: !!aim[t.key] }, t); });
    var yes = [], no = [], note = [];   // note = 참고(판단하지 않음) — 미션을 적지 않은 진행 허브
    var gi = ext && ext.goal;
    if (gi && gi.yes) yes.unshift({ t: gi.t, src: gi.src, goal: true });
    else if (gi) no.push({ t: gi.t, why: gi.why, goal: true });
    else if (pg) no.push({ t: pg.measure, why: pg.why, goal: true });
    live.forEach(function (h) {
      h.missions.forEach(function (m) {
        if (m.closed) yes.push({ t: "「" + m.name + "」 끝낸 태스크 " + m.closed + "개", src: "볼트 태스크 완료 기록", hub: h.name });
        if (m.unknown) no.push({ t: "「" + m.name + "」 태스크 " + m.unknown + "개 상태", why: "미션에 적혔지만 열린 목록 · 완료 · 보관 어디에도 없어요(이름이 다르거나 다른 프로젝트 소속).", hub: h.name });
      });
      if (!h.missions.length && /진행/.test(h.st)) note.push({ t: "「" + h.name + "」 미션", why: "현재 연결된 미션이 없어요. 일부러 비워 둔 거라면 그대로 둬도 돼요.", hub: h.name });
      h.metrics.forEach(function (m) {
        if (metricHas(m)) yes.push({ t: m.label + " " + String(m.now).trim() + (m.goal != null && m.goal !== "" ? " / " + m.goal : "") + (m.unit ? " " + m.unit : ""), src: "프로젝트 지표 · " + String(m.asOf).trim(), hub: h.name });
        else no.push({ t: m.label, why: realNow(m.now) ? "지표 칸의 날짜가 없거나 날짜 모양이 아니에요."
          : m.now == null || String(m.now).trim() === "" ? "지표 칸에 지금 값(숫자)이 없어요."
          : "지금 값이 확정된 숫자 꼴이 아니에요 — 「추정」 같은 꼬리말 · 틀린 쉼표 · 정해 두지 않은 단위는 근거로 안 봐요.", hub: h.name });
      });
    });
    open.forEach(function (t) { if (t.total && t.done) yes.push({ t: "「" + t.title + "」 완료 기준 " + t.done + "/" + t.total, src: "태스크 노트 체크", hub: t.proj }); });
    if (pg) pg.more.forEach(function (x) { no.push({ t: x.t, why: x.why, href: x.href, app: x.app }); });
    var nMis = live.reduce(function (a, h) { return a + h.missions.length; }, 0);
    return { key: key, goal: String(info.goal || ""), role: String(info.role || ""), period: String(d.period || ""), at: String(d.at || ""), tasksAt: String((main && main.tasksUpdatedAt) || ""),
      hubs: live, archived: arch, next: actions.slice(0,3), otherNext: actions.filter(t=>!t.focus).slice(0,3), yes: yes, no: no, note: note,
      stats: { hubs: live.length, missions: nMis, open: open.length, doing: open.filter(function (t) { return rank(t.status) === 0; }).length } };
  }

  /* 한눈에 — L3 차례대로: 어디서 보나(이 앱 자리 · 기존 관제 앱 · 일반 자리) · 목표 · 숫자 · 다음 행동 하나 */
  function overview(main, extOf) {
    var d = L3m.data(main); if (!d) return null;
    return L3m.keys(d).map(function (k) {
      var pg = pageOfL3(k), ex = ELSEWHERE[k] || null, m = model(main, k, extOf ? extOf(k) : null);
      return { key: k, goal: m.goal, role: m.role, page: pg, elsewhere: ex, href: pg ? "#" + pg.id : ex ? ex.href : "#l3/" + encodeURIComponent(k),
        stats: m.stats, next: m.next[0] || null, unconfirmed: m.no.length };
    });
  }
  return { PAGES: PAGES, ELSEWHERE: ELSEWHERE, UNITS: UNITS, page: page, pageOfL3: pageOfL3, model: model, overview: overview, tkey: tkey, metricHas: metricHas };
})();
if (typeof module !== "undefined" && module.exports) module.exports = DESK;
