/* ---------- ✅ 확인 — 계산만 (ALERTS, 2026-12-19 동욱 「내가 한 알림들, 그러니까 예약 같은 후크와 그걸 컨펌하는 역할을 이 브레이닝 홈에서」
     → 같은 날 「브레이니 홈에서 결산과 예약 후크등을 전반적으로 확인하고 컴펌하는 칸을 만들도록 해 . 앱이나 t3로 바로가게 하고」
     → 2026-12-20 「브레이니홈이 내 후크와 예약과 결산이 다 같이 보이게 탭을 다시 만들어 그리고 상황만 보는게 버튼을 직접 누를 수 있고 내가 직접 상황을 물어보게 세팅하고 말야.
        그리고 자세히 보기로 내 훅과 예약등의 설명이 잘 정리되게」 — 오늘 탭 카드에서 「확인」 탭(#confirm)으로 옮김).
   재료 sync/alerts = { items: [{ id, kind: launchd|claude|t3|hook, title, when, last(launchd 는 로그 바뀐 시각 · lastSrc "log"), ok: 성공|실패|기다림|도는 중|모름, note, run?: true, go?: { name, url } }], updatedAt } — 맥 alerts_app.py 가 올림(읽기만).
   자세히 sync/alerts-info = { items: { <id>: { what, reason, fix, src, does | why } }, settle: { what, reason, when, fix } } — 볼트 .claude/scripts/alerts_info.json(쉬운 말 정본)에서 맥이 올림(읽기만).
   확인 저장 marks/alerts = { seen: { <id>: <확인한 last 시각> } } — 그 실행 건을 확인함. 다음 실행(last 가 바뀜)이 오면 다시 「새 결과」.
   단추 요청 al.req/<id> = { action: refresh|run, item, at, status: 대기 → 끝|시작함|막힘, result, doneAt } — 홈은 새 문서만 쓰고(덮어쓰기 없음), 맥이 처리해 결과를 적는다.
     run 은 맥이 run: true 로 올린 줄만 · 도는 중 아님 · 같은 줄 대기 · 10분 안 요청 없음. 맥도 같은 것을 다시 본다(이름 대조 · 15분 넘은 요청 안 돌림 · 임의 명령 없음).
   묶음: 예약(launchd · claude · t3) · 후크(hook). go.url 은 홈 안(#…) · 같은 뿌리(/…) · 맥 로컬(http://127.0.0.1:포트)만 링크로 — 그 밖은 버림(safeGo).
   화면은 home-confirm.js 가 그린다. node 에서도 돈다(tests/home/alerts.cjs). */
var ALERTS = (function () {
  var RANK = { "실패": 0, "기다림": 1, "모름": 2, "도는 중": 3, "성공": 4 };
  var ROOT = "https://duchoi1011-wq.github.io";
  /* 바로가기 주소 검사 — 홈 안 #… · 같은 뿌리 /…(// 로 시작하는 다른 도메인은 안 됨) · 맥 로컬 http://127.0.0.1:<포트>[/?#…] 만. 빈칸 · 따옴표 · 꺾쇠 · 역빗금 · 제어 글자가 있으면 버림 */
  function safeGo(go) {
    if (!go || typeof go !== "object" || typeof go.url !== "string") return null;
    var u = go.url.trim(), name = String(go.name || "").trim().slice(0, 40) || "앱";
    if (!u || u.length > 300 || /[\s"'<>\\\u0000-\u001f\u007f]/.test(u)) return null;
    if (/^#[^#]*$/.test(u)) return { name: name, url: u, href: u, where: "home" };
    if (/^\/(?![\/])/.test(u)) return { name: name, url: u, href: ROOT + u, where: "web" };
    if (/^http:\/\/127\.0\.0\.1:\d{2,5}(?:[\/?#]|$)/.test(u)) return { name: name, url: u, href: u, where: "mac" };
    return null;
  }
  function norm(doc) {
    var items = (doc && Array.isArray(doc.items) ? doc.items : []).filter(function (x) { return x && typeof x.id === "string" && x.id; });
    var seen = {}, out = [];
    items.forEach(function (x) {
      if (seen[x.id]) return; seen[x.id] = 1;
      out.push({ id: x.id, kind: String(x.kind || ""), title: String(x.title || x.id), when: String(x.when || ""), last: String(x.last || ""), lastSrc: x.lastSrc === "log" ? "log" : "", ok: RANK.hasOwnProperty(x.ok) ? x.ok : "모름", note: String(x.note || ""), go: safeGo(x.go), run: x.run === true });
    });
    return out;
  }
  /* last 가 무슨 시각인가 — 맥 예약(launchd)은 로그 파일이 바뀐 시각(맥이 실행 시각을 주지 않음 · lastSrc "log", 옛 맥 판도 launchd 는 같음) · 후크는 마지막 오류 · 그 밖은 마지막 실행.
     목록 · 자세히 · 질문 글이 모두 이 이름을 쓴다(2026-12-20 검수 — 로그 바뀐 시각을 「마지막 실행」이라 부르지 않게) */
  function lastLabel(x) { return x && (x.lastSrc === "log" || x.kind === "launchd") ? "로그 바뀐 시각" : x && x.kind === "hook" ? "마지막 오류" : "마지막 실행"; }
  function lastIsLog(x) { return lastLabel(x) === "로그 바뀐 시각"; }
  function seenOf(marks) { var s = marks && marks.seen; return s && typeof s === "object" && !Array.isArray(s) ? s : {}; }
  /* 확인함 = 그 줄의 마지막 실행 시각까지 확인 · 실행 기록이 없으면(last "") 확인할 것 없음으로 봄 */
  function isSeen(x, seen) { return !x.last || seen[x.id] === x.last; }
  function needs(x) { return x.ok === "실패" || x.ok === "기다림"; }
  function by(a, b) { return (RANK[a.ok] - RANK[b.ok]) || (b.last < a.last ? -1 : b.last > a.last ? 1 : 0) || (a.title < b.title ? -1 : 1); }
  function splitList(list, seen) {
    var fresh = [], done = [], quiet = [];
    list.forEach(function (x) { (x.last && isSeen(x, seen) ? done : !needs(x) || !x.last ? quiet : fresh).push(x); });
    fresh.sort(by); done.sort(by); quiet.sort(by);
    return { fresh: fresh, done: done, quiet: quiet, nBad: fresh.filter(needs).length };
  }
  function split(doc, marks) { return splitList(norm(doc), seenOf(marks)); }
  /* 묶음 — 후크(hook)와 예약(그 밖 전부: launchd · claude · t3 · 모르는 종류) */
  function groupOf(kind) { return kind === "hook" ? "hook" : "sched"; }
  function groups(doc, marks) {
    var L = norm(doc), seen = seenOf(marks);
    return { sched: splitList(L.filter(function (x) { return groupOf(x.kind) === "sched"; }), seen), hook: splitList(L.filter(function (x) { return groupOf(x.kind) === "hook"; }), seen) };
  }
  /* 한눈에 — 결산 대기 · 새 점검(재료는 화면이 셈) · 예약 확인할 것(확인 안 한 새 결과) · 후크 오류(확인 안 한 실패). badge = 확인 안 한 실패 · 기다림 + 결산 대기 */
  function glance(doc, marks, nLedger, nReports) {
    var g = groups(doc, marks), nl = Math.max(0, nLedger | 0), nr = Math.max(0, nReports | 0);
    var hookErr = g.hook.fresh.filter(function (x) { return x.ok === "실패"; }).length;
    var o = { ledger: nl, reports: nr, sched: g.sched.fresh.length, hookErr: hookErr, nBad: g.sched.nBad + g.hook.nBad };
    o.badge = o.nBad + nl; o.zero = !(nl || nr || o.sched || hookErr);
    return o;
  }
  /* 몇 분 · 몇 시간 지났나 — 시각이 없거나 못 읽으면 null */
  function ageMin(iso, now) { var t = Date.parse(iso || ""); return t ? Math.round(((now == null ? Date.now() : now) - t) / 60000) : null; }
  function staleMac(updatedAt, now) { var a = ageMin(updatedAt, now); return a != null && a > 15; }
  function staleLedger(updatedAt, now) { var a = ageMin(updatedAt, now); return a != null && a > 30 * 60; }
  /* 확인 — 새 marks 문서(원래 것은 그대로) · 모르는 id 는 바꾸지 않음 */
  function see(marks, doc, ids) {
    var cur = seenOf(marks), next = {}, items = norm(doc), changed = false;
    Object.keys(cur).forEach(function (k) { next[k] = cur[k]; });
    items.forEach(function (x) { if (ids.indexOf(x.id) >= 0 && x.last && next[x.id] !== x.last) { next[x.id] = x.last; changed = true; } });
    var live = {}; items.forEach(function (x) { live[x.id] = 1; });
    Object.keys(next).forEach(function (k) { if (!live[k]) delete next[k]; });   /* 없어진 예약 작업의 확인 기록은 치움 */
    return { doc: { seen: next }, changed: changed };
  }
  function seeAll(marks, doc, group) {
    var g = groups(doc, marks), fr = group ? (g[group] || { fresh: [] }).fresh : g.sched.fresh.concat(g.hook.fresh);
    return see(marks, doc, fr.map(function (x) { return x.id; }));
  }
  /* ---------- 자세히 — 맥이 올린 설명(sync/alerts-info). 없으면 빈칸(화면이 「설명이 아직 없어요」) · 글은 문자열만 */
  function txt(v, n) { return typeof v === "string" ? v.trim().slice(0, n || 400) : ""; }
  function infoOf(x, info) {
    var d = info && info.items && typeof info.items === "object" ? info.items[x.id] : null; d = d && typeof d === "object" ? d : {};
    return { what: txt(d.what), reason: txt(d.reason), fix: txt(d.fix), src: txt(d.src, 200), does: x.run ? txt(d.does, 200) : "", why: txt(d.why, 200) };
  }
  function settleInfo(info) { var d = info && info.settle && typeof info.settle === "object" ? info.settle : {}; return { what: txt(d.what), reason: txt(d.reason), when: txt(d.when, 200), fix: txt(d.fix), src: txt(d.src, 200) }; }
  /* ---------- 단추 요청 (al.req) ---------- */
  var ACTS = { refresh: 1, run: 1 }, FRESH_MIN = 15, RUN_GAP_MIN = 10, REFRESH_GAP_MIN = 1;
  function reqNorm(list) {
    return (Array.isArray(list) ? list : []).filter(function (r) { return r && typeof r.id === "string" && r.id && ACTS[r.action]; }).map(function (r) {
      return { id: r.id, action: r.action, item: String(r.item || ""), at: String(r.at || ""), status: ["대기", "끝", "시작함", "막힘"].indexOf(r.status) >= 0 ? r.status : "대기", result: txt(r.result, 200), doneAt: String(r.doneAt || "") };
    }).sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
  }
  /* 그 줄(또는 상태 다시 받기 전체 "")의 요청 — 최근 것부터 */
  function reqsOf(reqs, action, item) { return reqs.filter(function (r) { return r.action === action && (action === "refresh" || r.item === item); }); }
  function waiting(r) { return r.status === "대기"; }
  /* 요청 간격은 반올림 없이 잰다(ageMin 은 화면 글용으로 분 반올림) */
  function ageX(iso, now) { var t = Date.parse(iso || ""); return t ? ((now == null ? Date.now() : now) - t) / 60000 : null; }
  /* 상태 다시 받기 — 1분에 한 번(연타 · 여러 기기 막기). 맥이 아직 안 받았든 이미 끝냈든 1분 안에 보낸 요청이 있으면 또 보내지 않는다.
     until = 다시 누를 수 있는 시각(화면이 그때 단추를 다시 켠다). 맥도 1분 안 다시 모으기는 하지 않는다(alerts_app.py REFRESH_GAP) */
  function canRefresh(reqs, now) {
    var r = reqsOf(reqs, "refresh", "")[0], a = r ? ageX(r.at, now) : null;
    if (r && a != null && a >= 0 && a < REFRESH_GAP_MIN) return { ok: false, why: waiting(r) ? "방금 보낸 요청을 맥이 받는 중이에요" : "방금 다시 받았어요 — 1분에 한 번만 받아요", until: Date.parse(r.at) + REFRESH_GAP_MIN * 60000 };
    return { ok: true, why: "" };
  }
  /* 지금 한 번 돌리기 — 맥이 허락한 줄(run) · 도는 중 아님 · 이 줄 요청이 대기 중 아님 · 10분 안에 보낸 것 없음 */
  function canRun(x, reqs, now) {
    if (!x || !x.run) return { ok: false, why: "홈에서 바로 돌리지 않는 작업이에요" };
    if (x.ok === "도는 중") return { ok: false, why: "지금 도는 중이라 겹쳐 돌리지 않아요" };
    var r = reqsOf(reqs, "run", x.id)[0], a = r ? ageX(r.at, now) : null;
    if (r && waiting(r) && a != null && a < FRESH_MIN) return { ok: false, why: "보낸 요청을 맥이 처리하는 중이에요" };
    if (r && r.status === "시작함" && a != null && a < RUN_GAP_MIN) return { ok: false, why: "10분 안에 이미 돌렸어요 — 결과를 기다려 주세요" };
    return { ok: true, why: "" };
  }
  /* 새 요청 문서 — action 은 두 가지만, run 은 canRun 을 지난 줄만(화면이 먼저 본다) */
  function newReq(action, item, now) {
    if (!ACTS[action]) return null;
    return { action: action, item: action === "run" ? String(item || "") : "", at: new Date(now == null ? Date.now() : now).toISOString(), status: "대기", from: "home" };
  }
  /* 요청 한 줄을 사람 말로 — { t, tone: wait|ok|bad } */
  function reqLine(r, now) {
    var what = r.action === "run" ? "▶ 돌리기" : "🔄 상태 다시 받기", a = ageMin(r.at, now);
    if (waiting(r)) {
      if (a != null && a >= 3) return { t: what + " — 맥이 아직 안 받았어요" + (r.action === "run" ? " · 15분이 지나면 돌리지 않아요(다시 눌러 주세요)" : " · 맥이 켜지면 처리돼요"), tone: "bad" };
      return { t: what + " — 맥에 보냈어요 · 보통 30초 안에 처리돼요", tone: "wait" };
    }
    return { t: what + " — " + (r.status === "막힘" ? "안 했어요: " : r.status === "시작함" ? "시작했어요: " : "") + (r.result || r.status), tone: r.status === "막힘" ? "bad" : "ok" };
  }
  /* 묶음마다 수 — 전체 · 확인할 것(새 결과) · 실패 */
  function counts(doc, marks) {
    var g = groups(doc, marks), n = function (gp) { return gp.fresh.length + gp.done.length + gp.quiet.length; };
    return { sched: n(g.sched), hook: n(g.hook), schedFresh: g.sched.fresh.length, hookFresh: g.hook.fresh.length };
  }
  /* ⏰ 훅·예약 판(2026-12-27 동욱 「내가 만든 훅과 예약들을 정리해서 볼수 있는 칸」) — 정상까지 전부 한 줄씩. f = { kind: "" | "sched" | "hook", bad: 문제만 }.
     줄 순서: 문제(실패 · 기다림) → 모름 → 도는 중 → 성공, 같은 상태면 종류(맥 · Claude · T3 예약 · 후크) → 이름. n = 거르기 전 수(칩 숫자) */
  var KORDER = { launchd: 0, claude: 1, t3: 2, hook: 3 };
  function board(doc, f) {
    f = f || {};
    var L = norm(doc), n = { all: L.length, sched: 0, hook: 0, bad: 0, ok: 0, run: 0, unk: 0 };
    L.forEach(function (x) { n[groupOf(x.kind)]++; if (needs(x)) n.bad++; else if (x.ok === "성공") n.ok++; else if (x.ok === "도는 중") n.run++; else n.unk++; });
    var ko = function (x) { return KORDER.hasOwnProperty(x.kind) ? KORDER[x.kind] : 2.5; };
    var list = L.filter(function (x) { return (!f.kind || groupOf(x.kind) === f.kind) && (!f.bad || needs(x)); })
      .sort(function (a, b) { return (RANK[a.ok] - RANK[b.ok]) || (ko(a) - ko(b)) || (a.title < b.title ? -1 : a.title > b.title ? 1 : 0); });
    return { list: list, n: n };
  }
  var KIND = { launchd: "맥 예약", claude: "Claude 예약", t3: "T3 예약", hook: "후크" };
  function kindLabel(k) { return KIND[k] || "예약"; }
  return { norm: norm, split: split, groups: groups, groupOf: groupOf, glance: glance, safeGo: safeGo, ageMin: ageMin, staleMac: staleMac, staleLedger: staleLedger, see: see, seeAll: seeAll, isSeen: isSeen, needs: needs, kindLabel: kindLabel, lastLabel: lastLabel, lastIsLog: lastIsLog,
    infoOf: infoOf, settleInfo: settleInfo, reqNorm: reqNorm, reqsOf: reqsOf, canRefresh: canRefresh, canRun: canRun, newReq: newReq, reqLine: reqLine, counts: counts, board: board };
})();
if (typeof module !== "undefined" && module.exports) module.exports = ALERTS;
