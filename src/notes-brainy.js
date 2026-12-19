<script>
/* 내 노트함 — Brainy 옆 창 연결 (build.py 가 brainy-chat.js 앞에 붙인다). 옆 창은 앱 고치기 · 다른 일 맡기기용.
   ctx(): 보고 있는 화면 · 글 수 · 맥 확인 시각. 앱 데이터는 notes.html 이 window.NB_APP 으로 내준다. 글 본문은 넣지 않는다. */
(function () {
  function A() { return window.NB_APP || null; }
  window.BRAINY_HOOK = {
    title: function () { return "Brainy · 고치기"; },
    sub: function () { return "앱이 이상할 때 · 이 글로 다른 일을 맡길 때"; },
    chips: ["이 화면이 이상해요 — 봐 줘", "보낸 글이 안 들어가요", "이 앱에서 ○○ 고쳐 줘"],
    editNote: "이 창은 앱 오류를 고치거나 다른 일을 맡기는 곳이에요. 글을 보내는 건 화면의 「다른 곳으로 보내기」에서 해요.",
    rules: function () {
      return ["[내 노트함 — 이 창은 오류·고치기 · 다른 일 맡기기용이다]",
        "- 앱 원본: ~/Downloads/brainy-today/src/notes.html · notes-brainy.js, 맥 동기화: 볼트 .claude/scripts/notes_app.py. 프로젝트: 에이전트 볼트 프로젝트/내 노트함 (PROJECT.md · 메모리.md · UI·UX 설계.md).",
        "- 정본은 볼트 4_Outputs/내 노트함 앱/상태.json(★ · 다시 읽기 · 보낸 기록)과 같은 폴더 「채팅에서」. 앱은 nb.req 요청만 쓴다.",
        "- 고치기는 앱 규칙(에이전트 볼트 부서/개발팀/앱 규칙.md)대로 — 고친 뒤 검증, 배포 전에 동욱 확인.",
        "- 말은 짧게: 결론 한 줄 → 목록 → 다음 한 걸음."].join("\n");
    },
    ctx: function () {
      var a = A(); if (!a || !a.data()) return "[지금 앱 상태 — 내 노트함] 목록을 아직 못 받았어요.";
      var D = a.data(), S = a.state() || {}, v = a.view(), r = a.route(), n = 0;
      Object.keys(v.review).forEach(function () { n++; });
      var L = ["[지금 앱 상태 — 내 노트함] 글 " + D.items.length + "개 (" + (D.updatedAt || "") + ") · 맥 확인 " + (S.okAt || "없음") + " · 보고 있는 화면: #" + decodeURIComponent(location.hash.slice(1) || "today")];
      L.push("- ★ " + Object.keys(v.star).length + " · 다시 읽기 " + n + " · 보낸 기록 " + a.sent().length);
      if (r.v === "n") { var it = D.items.filter(function (x) { return x.id === r.id; })[0]; L.push("- 읽는 글: " + (it ? it.t + " (" + it.k + " · " + it.d + ")" : r.id)); }
      L.push("- 앱 저장소: nb.data/main · nb.state/main · nb.body/<id>(맥이 올림 — 직접 쓰지 않는다) · nb.req/<id> 앱 요청(mark · body · send · ingest)");
      return L.join("\n");
    },
    tools: [
      { name: "nb_open", description: "내 노트함 화면을 연다. view: today · in · box · fav · sent · n (n 이면 id 필요).",
        inputSchema: { type: "object", properties: { view: { type: "string", enum: ["today", "in", "box", "fav", "sent", "n"] }, id: { type: "string" } }, required: ["view"] },
        execute: function (i) { location.hash = i.view === "n" && i.id ? "n/" + i.id : i.view; return i.view; } }
    ]
  };
})();
</script>
