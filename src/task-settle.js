/* 🔄 처리함 — 앱에서 진행 · 끝낸 일을 태스크 노트(정본)에 맞추기 (2026-12-28 동욱 「브레이니홈과 관제앱들 또는 앱들에서 일이 나랑 진행됐으면 태스크가 처리되도록 최신화 …
   혹시 그 태스크가 없어지지 않았다면 처리함 버튼 눌러서 최신화 동기화 되게 하고 안 됐다면 왜 안 됐는지 분석해서 최신화 시스템을 다시 정리」).
   왜 어긋났나(12-28 실제): 홈 · 작업실에서 완료 기준을 다 체크해도 상태는 그대로 두는 규칙(12-18)이라 기준 3/3 인데 노트 상태는 「할일」로 남았다. 맥 동기화가 멈추거나
   노트를 못 찾으면 앱 문서가 「반영 대기」인 채 이유 없이 남았다. → 카드마다 「처리함」 한 번으로 정본을 다시 읽고 맥에 「읽은 상태」와 함께 보내, 맥이 노트와 대조한 뒤에만 쓰고
   결과(됨 · 멈춘 이유)를 같은 문서로 돌려준다. 실패면 이유와 「다시 읽고 다시 처리」를 보인다.
   지키는 것: 누를 때만 보낸다(자동 · 일괄 완료 없음) · 보류 · 결재 대기 · 잠긴 광고 과는 막는다 · 기준이 남았으면 완료가 아니라 진행만 · 목록에서 숨기지 않는다.
   순수 계산 — 브라우저(window.TSET, home-map.js 가 씀)와 Node 시험(tests/home/settle-task.cjs) 둘 다에서 돈다. 저장 · 읽기는 화면 쪽.
   2026-12-28 검수 뒤 고침(동시 수정 문제): ① 셈은 정본 사본(작업실 기록 pw.data/main)만 — 다른 앱 · 홈의 반영 전 체크 · 상태가 있으면 보내지 않고 「반영된 뒤 다시」 까닭
     ② 보내기 전에 정본을 새로 읽는 데 실패하면(옛 사본이 있어도) 멈춤 · 누른 단추의 동작과 다시 셈한 동작이 다르면(특히 진행 → 완료) 보내지 않고 다시 고르게
     ③ 완료는 보내기 직전 업무판(ops.board/main)을 새로 읽어 같은 이름 항목의 결재 대기 · 실행 중을 막음(못 읽으면 막음) ④ 보관 · 보류 · 끝 노트는 막음
     ⑤ 보낸 처리함 문서는 맥 답이 오기 전엔 화면 상태에 합치지 않음(home-map.js twLive) · 「방금 맞춤」은 같은 동작 단추만 가림.
   계약(맥 task_sync.py 와 같이 — 바꾸면 양쪽 같이):
     taskwork/st<번호> = { task: 작업실 기록의 노트 이름(T- 뺀 것 그대로), from: "Brainy 홈 · 처리함", kind: "settle", status: "완료"|"진행",
                          expect: { status: 정본에서 읽은 상태 말, crit: 완료 기준 칸 수 }, steps: {}(늘 비움 — 맥도 settle 의 steps 는 안 씀),
                          log: [{ at, text }], synced: false, updatedAt }
     맥은 kind settle 이면 상태 전환 + 로그만 — 열린 노트(할일 · 진행 · 32_태스크)만, 완료는 노트 원문 기준이 전부 체크 · 진행은 할일에서 원문 일부 체크 · 칸 수 같을 때만.
     맥이 돌려주는 것: res = { at(=보낸 updatedAt), ok, same?, why?, now, doneAt } · synced:true (멈춰도 닫힌다 — 저절로 다시 돌지 않음) */
(function (root) {
  "use strict";
  var LATE_MS = 3 * 60 * 1000;     /* 맥은 몇십 초마다 돈다 — 3분 넘게 답이 없으면 이유를 찾는다 */
  var BEAT_MS = 30 * 60 * 1000;    /* sync/alerts 는 바뀌지 않아도 10분마다 올라온다 — 30분 넘게 그대로면 맥 동기화가 멈춘 것으로 본다 */
  /* 업무 판(ops.board) 항목이 이 상태거나 정할 결재(ask)가 있으면 「완료」로 맞추지 않는다 — 검토 · 결재가 남았거나 맥이 지금 하는 중(「진행」은 막지 않음) */
  var OPS_HOLD = { review: "준비된 자료가 검토를 기다려요", running: "맥이 지금 이 일을 하고 있어요" };
  var FLOW_HOLD = { security: "보안 결정이 남았어요", direction: "방향 결정이 남았어요" };
  var KO = { done: "완료", doing: "진행", todo: "할일", hold: "보류" };

  function str(v) { return v == null ? "" : String(v); }
  function ms(v) { var n = typeof v === "number" ? v : Date.parse(str(v)); return isFinite(n) ? n : 0; }
  function mins(d) { var m = Math.round(d / 60000); return m < 60 ? m + "분" : Math.round(m / 60) + "시간"; }

  /* 업무판 항목 하나가 완료를 막는가 — 검토(review) · 실행 중(running) · 정할 결재(ask) · 맥이 정한 내 결정(flow security · direction). 아니면 "" */
  function opsHold(x) {
    if (!x) return "";
    var f = x.flow && FLOW_HOLD[x.flow.kind];
    return OPS_HOLD[x.state] || (x.ask ? "업무진행에 정할 결재가 있어요" : "") || f || "";
  }
  /* 이름 — 앞 「T-」 · 겹친 띄어쓰기 · 글자 조합(맥 파일명 NFD)만 맞추고 나머지는 그대로(부분 일치 · 줄임 없음) */
  function nameKey(s) { s = str(s).replace(/^T-/, "").replace(/\s+/g, " ").trim(); return s.normalize ? s.normalize("NFC") : s; }
  /* 완료 직전 — 새로 읽은 업무판 items(못 읽었으면 null)에서 이름이 정확히 같은 태스크 항목만 본다 → 막을 까닭 또는 "" */
  function opsWhy(items, name) {
    if (!items) return "업무판(결재 · 실행 기록)을 다시 읽지 못해 결재 대기인지 확인하지 못했어요 — 보내지 않았어요. 잠시 뒤 다시 눌러 주세요";
    var k = nameKey(name);
    for (var i = 0; i < items.length; i++) {
      var x = items[i], h = x && (x.kind || "task") === "task" && nameKey(x.title) === k ? opsHold(x) : "";
      if (h) return "결재 대기 — " + h + ". 업무진행에서 먼저 정해 주세요";
    }
    return "";
  }

  /* 무엇을 맞출까 — o = { st: done|doing|todo|hold(정본 사본 상태), raw: 정본 상태 말, n, N(정본 사본의 완료 기준 수), arch: 39_보관 노트인가,
       pend: 다른 앱 · 홈에서 바꾸고 아직 노트에 안 들어간 것(글 — 있으면 기다림), ops: 업무 판 항목(있으면), block: 다른 막힘 글 }
     → { op: "완료"|"진행"|"", why: 왜 그렇게 맞추나, stop: 못 하는 이유(있으면 op 는 ""), wait: 반영을 기다리는 막힘인가 } */
  function plan(o) {
    o = o || {};
    var st = o.st, n = +o.n || 0, N = +o.N || 0, x = o.ops;
    if (st === "done") return { op: "", why: "이미 끝났어요", stop: "" };
    var op = N > 0 && n >= N ? "완료" : n > 0 && st === "todo" ? "진행" : "";
    if (!op && !o.pend) return { op: "", why: N > 0 ? "완료 기준 " + n + "/" + N + " — 맞출 게 없어요" : "완료 기준이 없어 자동으로 판단하지 않아요", stop: "" };
    var why = !op ? "완료 기준 " + n + "/" + N + " (노트 기준)" : op === "완료" ? "완료 기준 " + N + "/" + N + " 다 체크 · 상태는 아직 「" + (o.raw || KO[st] || "—") + "」" : "완료 기준 " + n + "/" + N + " 체크 · 상태는 아직 「" + (o.raw || "할일") + "」";
    if (o.arch) return { op: "", why: why, stop: "보관된 노트(39_보관)라 처리함으로 바꾸지 않아요 — 다시 열려면 작업실에서 직접" };
    if (st === "hold") return { op: "", why: why, stop: "보류 중이라 그대로 둬요 — 보류 사유를 풀었으면 작업실에서 상태를 바꿔요" };
    if (o.pend) return { op: "", why: why, stop: str(o.pend) + " — 맥이 노트에 넣은 뒤 다시 셈해요(그 전에는 처리함을 보내지 않아요)", wait: true };
    var h = op === "완료" ? opsHold(x) : "";
    if (h) return { op: "", why: why, stop: "결재 대기 — " + h + ". 업무진행에서 먼저 정해 주세요" };
    if (o.block) return { op: "", why: why, stop: str(o.block) };
    return { op: op, why: why, stop: "" };
  }
  /* 누른 단추의 동작(clicked)과 정본을 다시 읽어 셈한 동작(now)이 다르면 보내지 않는다 — 진행을 눌렀는데 완료가 되는 일은 절대 없게 */
  function recheck(clicked, now) {
    clicked = str(clicked); now = str(now);
    if (!clicked || clicked === now) return "";
    if (clicked === "진행" && now === "완료") return "정본을 다시 읽어 보니 「진행」이 아니라 「완료」로 맞출 일이 됐어요 — 진행으로 누른 걸 완료로 보내지 않아요. 내용을 확인하고 「완료」 단추를 다시 눌러 주세요";
    return "정본을 다시 읽어 보니 맞출 것이 「" + clicked + "」에서 「" + (now || "없음") + "」으로 바뀌었어요 — 보내지 않았어요. 다시 확인하고 눌러 주세요";
  }
  /* 맞춘 뒤 작업실 기록(정본 사본)이 아직 그 뒤로 안 올라왔으면 — 옛 상태를 읽은 상태로 보내 맥에서 「읽을 때와 달라요」로 멈추게 되므로 기다림. d: 그 처리함 문서, pwAt: 사본 시각 */
  function stale(d, pwAt) {
    var r = d && d.kind === "settle" && d.res;
    if (!r || !r.ok || r.at !== d.updatedAt) return "";
    return ms(pwAt) < ms(r.doneAt) ? "방금 「" + str(r.now) + "」로 맞춘 뒤 작업실 기록(정본 사본)이 아직 새로 올라오지 않았어요 — 1~2분 뒤 다시 눌러 주세요" : "";
  }

  /* 문서 번호 — 태스크마다 하나(다시 누르면 같은 문서를 새 시각으로 덮는다 — 맥은 updatedAt 이 같은 결과만 돌려줌) */
  function idOf(key) { var h = 5381, k = str(key); for (var i = 0; i < k.length; i++) h = ((h << 5) + h + k.charCodeAt(i)) >>> 0; return "st" + h.toString(36); }

  /* 보낼 문서 — o = { task(작업실 기록의 노트 이름), raw(정본 상태 말), op, N, why, at }. steps 는 늘 비운다(반영 전 체크를 베껴 보내지 않음) */
  function doc(o) {
    var at = o.at || new Date().toISOString();
    var exp = { status: str(o.raw), crit: +o.N || 0 };
    return { task: str(o.task), from: "Brainy 홈 · 처리함", kind: "settle", status: o.op, expect: exp, steps: {},
      log: [{ at: at, text: "처리함 — " + str(o.why) + " → 「" + o.op + "」" }], synced: false, updatedAt: at };
  }

  /* 맥 동기화가 살아 있나 — sync/alerts.updatedAt(10분마다 올라옴). 모르면 "" */
  function beatWhy(beat, now) {
    var b = ms(beat);
    if (!b) return "맥 동기화 소식(알림 · 예약 확인)을 아직 못 받았어요 — 맥이 꺼져 있을 수 있어요";
    if (now - b > BEAT_MS) return "맥 동기화가 " + mins(now - b) + " 넘게 소식이 없어요 — 맥이 잠들었거나 동기화 프로그램이 멈췄을 수 있어요";
    return "";
  }

  /* 화면 상태 — d: 서버의 그 문서(없으면 null), L: 이 화면이 보낸 기록 { at, state: send|sent|fail, err }, now, beat(sync/alerts.updatedAt)
     → { k: send|wait|late|ok|same|stop|fail|"", tx, retry, recent?(ok · same 일 때 30분 안) } */
  function state(d, L, now, beat) {
    now = now || Date.now();
    if (L && L.state === "fail") return { k: "fail", tx: "보내지 못했어요 (" + (L.err || "연결") + ") — 다시 눌러 주세요", retry: true };
    if (L && L.state === "send" && !(d && d.updatedAt === L.at)) return { k: "send", tx: "정본을 다시 읽고 보내는 중…", retry: false };
    if (!d || d.kind !== "settle") return { k: "", tx: "", retry: true };
    var r = d.res;
    if (r && r.at === d.updatedAt) {
      /* recent — 맞춘 지 30분 안: 화면 사본(작업실 기록)이 아직 옛 상태여도 단추를 다시 내지 않는다 */
      var recent = now - ms(r.doneAt || d.updatedAt) < BEAT_MS;
      /* op — 맞춘 동작. 「방금 맞춤」은 이 동작 단추만 가린다(진행을 맞춘 뒤 완료 단추까지 30분 가리지 않게) */
      if (r.ok && r.same) return { k: "same", tx: "노트도 이미 「" + str(r.now) + "」예요 — 맞춰졌어요", retry: false, recent: recent, op: str(r.now) };
      if (r.ok) return { k: "ok", tx: "노트에 「" + str(r.now || d.status) + "」로 넣었어요 — 프로젝트 · 관제 · 작업실도 곧 따라와요", retry: false, recent: recent, op: str(r.now || d.status) };
      return { k: "stop", tx: "맥이 멈췄어요 — " + (str(r.why) || "이유를 못 받았어요"), retry: true };
    }
    if (d.synced === true) return { k: "ok", tx: "노트에 넣었어요", retry: false, recent: now - ms(d.syncedAt || d.updatedAt) < BEAT_MS, op: "" };
    var age = now - ms(d.updatedAt);
    if (age < LATE_MS) return { k: "wait", tx: "맥이 노트와 대조하는 중이에요", retry: false };
    var b = beatWhy(beat, now);
    return { k: "late", tx: mins(age) + " 넘게 답이 없어요 — " + (b || "맥은 돌고 있어요. 노트를 iCloud 에서 내려받는 중일 수 있어요"), retry: true };
  }

  /* 다른 앱이 쓴 「볼트 반영 대기」 문서가 오래 남았을 때 이유 한 줄 — d: taskwork 문서(synced:false). 늦지 않았으면 "" */
  function lag(d, now, beat) {
    if (!d || d.synced !== false) return "";
    now = now || Date.now();
    var age = now - ms(d.updatedAt);
    if (age < LATE_MS * 5) return "";
    if (d.res && d.res.ok === false && d.res.why) return "맥이 못 넣었어요 — " + str(d.res.why);
    return mins(age) + "째 반영 대기 — " + (beatWhy(beat, now) || "맥은 돌고 있는데 노트에 안 들어갔어요. 「처리함」으로 다시 대조해 보세요");
  }

  var api = { plan: plan, recheck: recheck, stale: stale, opsWhy: opsWhy, opsHold: opsHold, nameKey: nameKey, idOf: idOf, doc: doc, state: state, lag: lag, beatWhy: beatWhy, LATE_MS: LATE_MS, BEAT_MS: BEAT_MS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TSET = api;
})(typeof window !== "undefined" ? window : this);
