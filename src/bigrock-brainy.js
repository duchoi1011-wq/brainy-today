
<script>
/* 큰바위 훈련기 — Brainy 옆 창 연결 (build.py 가 brainy-chat.js 앞에 붙인다).
   옆 창은 앱 고치기 · 다른 일 맡기기용 (앱 규칙 「만들 때」 10). 연습 중 묻기는 화면의 「코치에게 묻기」(같이 하기 칸 br.talk)에서.
   ctx(): 보고 있는 화면 · 지금 연습 단계 · 최근 기록 수. 앱 데이터는 bigrock.html 이 window.BR_APP 으로 내준다. */
(function () {
  function A() { return window.BR_APP || null; }
  window.BRAINY_HOOK = {
    title: function () { return "Brainy · 고치기"; },
    sub: function () { return "앱이 이상할 때 — 연습 질문은 화면의 「코치에게 묻기」에서"; },
    chips: ["이 화면이 이상해요 — 봐 줘", "피드백이 안 와요", "이 앱에서 ○○ 고쳐 줘"],
    editNote: "이 창은 앱 오류를 고치는 곳이에요. 연습 중 질문은 화면의 「?」 코치에게 묻기에서 해요.",
    rules: function () {
      return ["[큰바위 훈련기 — 이 창은 오류·고치기 · 다른 일 맡기기용이다]",
        "- 앱 원본: ~/Downloads/brainy-today/src/bigrock.html · br-practice.js · bigrock-brainy.js, 맥 동기화: 볼트 .claude/scripts/bigrock_app.py. 프로젝트: 에이전트 볼트 프로젝트/큰바위 훈련기 (PROJECT.md · 메모리.md · UI·UX 설계.md).",
        "- 훈련 내용(기술 · 예시 · 상황 · 피드백 기준)의 정본은 볼트 4_Outputs/큰바위 훈련기 앱/훈련 내용.json. 코드에 넣지 않는다. 끝난 기록은 같은 폴더 훈련 기록.md.",
        "- 고치기는 앱 규칙(에이전트 볼트 부서/개발팀/앱 규칙.md)대로 — 고친 뒤 검증, 배포 전에 동욱 확인.",
        "- 말은 짧게: 결론 한 줄 → 목록 → 다음 한 걸음."].join("\n");
    },
    ctx: function () {
      var a = A(); if (!a || !a.data()) return "[지금 앱 상태 — 큰바위 훈련기] 훈련 내용을 아직 못 받았어요.";
      var D = a.data(), r = a.route(), S = a.sess(), R = a.real(), ids = Object.keys(S);
      var L = ["[지금 앱 상태 — 큰바위 훈련기] 훈련 내용 " + (D.version || "") + " (" + (D.updatedAt || "") + ") · 기술 " + D.skills.length + "개 · 보고 있는 화면: #" + decodeURIComponent(location.hash.slice(1) || "today")];
      L.push("- 연습 기록 " + ids.length + "개 · 실전 " + Object.keys(R).length + "개");
      if (r.sid && S[r.sid]) { var s = S[r.sid]; L.push("- 지금 연습: " + s.skill + " · " + s.mode + " · 단계 " + s.step + (s.fbErr ? " · 피드백 오류: " + s.fbErr : "") + (s.fbRid ? " · 요청 " + s.fbRid : "")); }
      L.push("- 앱 저장소: br.data/main(맥이 올림 — 직접 쓰지 않는다) · br.sess/<id> 연습 · br.real/<id> 실전·복기 · br.log/<id> 끝난 기록(맥이 볼트에 넣음) · br.talk 코치에게 묻기");
      return L.join("\n");
    },
    tools: [
      { name: "br_open", description: "큰바위 훈련기 화면을 연다. view: today · practice · real · log (skill 이 있으면 그 기술).",
        inputSchema: { type: "object", properties: { view: { type: "string", enum: ["today", "practice", "real", "log"] }, skill: { type: "string" } }, required: ["view"] },
        execute: function (i) { location.hash = i.view + (i.skill && (i.view === "practice" || i.view === "log") ? "/" + encodeURIComponent(i.skill) : ""); return i.view; } }
    ]
  };
})();
</script>
