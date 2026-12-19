<script>
/* 보컬 코치 — Brainy 연결 (build.py 가 brainy-chat.js 앞에 붙인다)
   옆 창(rules)은 앱 오류·고치기 전용 (앱 규칙 「만들 때」 10). 곡 연습 이야기는 곡 화면 본문의 「같이 하기」 칸(vc-coach.js talkCfg)이 맡는다.
   ctx(): 보고 있는 화면 · 곡 · 최근 녹음 숫자. 앱 데이터는 vc-coach.js 가 window.VC_APP 으로 내준다. */
(function () {
  function A() { return window.VC_APP || null; }
  window.BRAINY_HOOK = {
    title: function () { return "Brainy · 고치기"; },
    sub: function () { return "앱이 이상할 때 — 곡 연습 이야기는 곡 화면의 「같이 하기」에서"; },
    chips: ["이 화면이 이상해요 — 봐 줘", "판정 숫자가 이상해요", "이 앱에서 ○○ 고쳐 줘"],
    editNote: "이 창은 앱 오류를 고치는 곳이에요. 연습 계획 · 약한 소절 묻기는 곡 화면의 「같이 하기」 칸에서 해요.",
    rules: function () {
      return ["[보컬 코치 — 이 창은 오류·고치기 전용이다 (2026-12-05 동욱 「채팅은 모든일들의 오류등 수정할대 하는거야」)]",
        "- 앱 원본: ~/Downloads/brainy-today/src/vocal.html · vc-*.js · vc.css · vocal-brainy.js. 프로젝트: 에이전트 볼트 프로젝트/보컬 코치 (PROJECT.md · 메모리.md · UI·UX 설계.md).",
        "- 재는 기준 숫자는 src/vc-analyze.js 맨 위 LIM 한 곳. 소리(MR · 원곡 · 녹음)는 그 기기 IndexedDB 에만 있다(2단계 전).",
        "- 실제 노래 악보 · 가사 · 소리는 공개 저장소에 넣지 않는다(저작권). 시험은 꾸민 「연습곡 1」만.",
        "- 고치기는 앱 규칙(에이전트 볼트 부서/개발팀/앱 규칙.md)대로 — 고친 뒤 검증, 배포 전에 동욱 확인.",
        "- 말은 짧게: 결론 한 줄 → 목록 → 다음 한 걸음."].join("\n");
    },
    ctx: function () {
      var a = A(); if (!a) return "[지금 앱 상태 — 보컬 코치] 아직 안 열림";
      var r = a.route(), L = ["[지금 앱 상태 — 보컬 코치] 화면: " + r.v + (r.sid ? " 곡 " + r.sid : "") + (r.tid ? " 녹음 " + r.tid : "") + " · 곡 " + a.songs().length + "개 · 서버 읽음 " + JSON.stringify(a.live())];
      var p = a.pref(); L.push("- 설정: 지연 " + (p.latencyMs == null ? "안 맞춤" : p.latencyMs + "ms") + " · 앞 여유 " + p.preBars + " · 반복 " + p.reps);
      var s = r.sid && a.song(r.sid); if (s) L.push(a.ctx(s));
      return L.join("\n");
    },
    tools: [
      { name: "vc_open", description: "보컬 코치 화면을 연다. hash 예: today · songs · add · settings · log · song/<곡id> · song/<곡id>/sing/all · song/<곡id>/check",
        inputSchema: { type: "object", properties: { hash: { type: "string" } }, required: ["hash"] },
        execute: function (i) { location.hash = String(i.hash || "today").replace(/^#/, ""); return location.hash; } }
    ]
  };
})();
</script>
