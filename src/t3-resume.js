/* 🧵 T3 원래 대화 이어 열기 — 업무 대화(#work/talk) 태스크 줄 (2026-12-29)
   재료: 작업실 문서 pw.data/main 의 태스크 t3 = 맥 pw_t3.py 가 붙인 최소 메타데이터
     { env: 이 맥 T3 환경 번호, th: 원래 대화 번호, wk: 같은 일 번호, st: run|end|stop|idle, sent: 초안을 보낸 시각,
       last: 마지막 실행 시각, at: 맥이 본 시각(기준), more: 같은 일 번호의 다른 원래 대화 수 }
   · 맥은 사용자가 홈 초안을 T3 「일진행」에 실제로 보낸 대화만 잇는다(같은 시작 문구 · 일 · 프로젝트 · 같은 일 번호 모두 대조 —
     인용 · 에이전트 · 위임 · 지운 대화 · 애매한 것은 버림). 여기서도 같은 일 번호(handKey)가 이 줄과 다르면 보이지 않는다.
   · 이어 열기 = t3code://threads/<env>/<th> (내 노트함과 같은 T3 공식 주소) — 그 대화를 그대로 열 뿐, 새 글 · 재실행 · 승인 없음.
     맥 T3 앱의 대화라 터치 기기(폰)에선 단추 대신 「맥 T3에서」 안내만.
   · 상태는 늘 「맥이 본 시각」과 함께 — 실행 끝남은 승인 · 태스크 완료가 아니다. 오래된 기록이면 실행 중이라 단정하지 않는다.
     홈에서 「초안 열기」를 그 대화 뒤에 또 눌렀으면 그 대화 결과를 새 요청의 결과로 보지 말라고 알린다.
   · 브라우저 없이 node 로도 돈다(tests/home/t3resume.cjs). 화면 붙이기는 home-talkhub.js thRowHtml 의 한 줄. */
(function (root) {
  var ID_OK = /^[\w-]{8,80}$/, WK_OK = /^wk-[0-9a-f]{8}$/;
  var FRESH_RUN = 30 * 60000, STALE = 6 * 3600000;
  function ms(s) { var v = Date.parse(String(s || "")); return isFinite(v) ? v : 0; }
  /* L: pw 태스크의 t3 · o: { wk: 이 줄의 같은 일 번호(TALKHUB.handKey), sent: 홈에서 초안 열기를 누른 시각(marks/prio.sent), now, touch } → 보일 것 | null */
  function view(L, o) {
    o = o || {};
    if (!L || typeof L !== "object" || !ID_OK.test(String(L.env || "")) || !ID_OK.test(String(L.th || ""))) return null;
    if (!WK_OK.test(String(L.wk || "")) || !o.wk || L.wk !== o.wk) return null;   /* 같은 이름 · 다른 프로젝트 등 — 다른 일이면 잇지 않는다 */
    var now = o.now || Date.now(), at = ms(L.at), age = at ? now - at : Infinity, notes = [], st = String(L.st || "");
    var label = st === "run" ? (age <= FRESH_RUN ? "실행 중으로 보였어요" : "그때는 실행 중이었어요 · 지금 상태는 T3에서 확인")
      : st === "end" ? "실행이 끝났어요 — 승인 · 태스크 완료가 아니에요"
      : st === "stop" ? "실행이 멈췄어요(실패 · 중단)"
      : st === "idle" ? "보낸 뒤 실행 기록이 없어요" : "실행 상태 모름";
    if (!at || age > STALE) notes.push("맥이 본 지 오래된 기록이라 지금과 다를 수 있어요");
    var asked = ms(o.sent), sentAt = ms(L.sent);
    if (asked && sentAt && asked > sentAt) notes.push("홈에서 초안 열기를 이 대화 뒤에 또 눌렀어요 — 이 대화 결과를 그 요청의 결과로 보지 마세요");
    if (L.more > 0) notes.push("같은 일 번호의 다른 원래 대화 " + L.more + "개 — 가장 최근에 보낸 것을 열어요");
    return { href: o.touch ? "" : "t3code://threads/" + encodeURIComponent(L.env) + "/" + encodeURIComponent(L.th),
      st: st, label: label, at: L.at || "", sent: L.sent || "", last: L.last || "", notes: notes, wk: L.wk };
  }
  /* 줄에 붙이기 — go(단추 줄)에 이어 열기(부르는 곳이 「🧵 T3」 새 초안 단추 바로 앞에서 부른다), bits 에 상태 한 줄. esc · kst 는 홈의 것 */
  function put(go, bits, v, esc, kst) {
    if (!v) return;
    var k = function (s) { return s ? (kst ? kst(s) : String(s)) || "" : ""; };
    var head = "🧵 원래 T3 대화 · " + v.label + (v.at ? " · 맥이 본 시각 " + k(v.at) : "");
    bits.push('<span class="small muted th-t3r" data-st="' + esc(v.st) + '" title="' + esc("보낸 시각 " + (k(v.sent) || "모름") + (v.last ? " · 마지막 실행 " + k(v.last) : "") + " · 같은 일 번호 " + v.wk) + '">' + esc(head) +
      (v.notes.length ? " — " + esc(v.notes.join(" · ")) : "") + "</span>");
    if (v.href) go.push('<a class="btn" data-t3resume href="' + esc(v.href) + '" title="맥 T3 앱에서 이 일의 원래 대화를 그대로 열어요 — 새 글을 보내거나 다시 실행하지 않아요">🧵 원래 T3 대화 이어 열기</a>');
    else bits.push('<span class="small muted">원래 대화는 맥 T3 앱에서 이어 열 수 있어요</span>');
  }
  var api = { view: view, put: put, FRESH_RUN: FRESH_RUN, STALE: STALE };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.T3R = api;
})(typeof window !== "undefined" ? window : globalThis);
