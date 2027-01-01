<script>
/* AI 실습 — Brainy 연결 (build.py 가 brainy-chat.js 앞에 붙인다 · 2027-01-02)
   과 진행 · 질문은 작업실 「대화」 칸(ai-talk.js)이 맡고, 이 옆 창은 앱이 이상할 때 고치기 전용 (광고 실습과 같다).
   앱 데이터는 ai.html 이 window.AI_APP 으로 내준다. */
(function () {
  function A() { return window.AI_APP || null; }
  function find(q) {
    var a = A(), n = String(q || "").replace(/\s+/g, "").toLowerCase(); if (!a || !n) return null;
    return a.lessons().filter(function (t) { var x = a.name(t).replace(/\s+/g, "").toLowerCase(); return t.id.toLowerCase() === n || x.indexOf(n) >= 0; })[0] || null;
  }
  window.BRAINY_HOOK = {
    title: function () { return "Brainy · 고치기"; },
    sub: function () { return "앱이 이상할 때 써요. 실습은 과 작업실의 대화에서 해요"; },
    chips: ["이 화면이 이상해요 — 봐 줘", "체크가 볼트에 안 들어가요", "이 앱에서 ○○ 고쳐 줘"],
    editNote: "앱 수정은 검사를 통과하면 반영돼요. 과 진행과 질문은 작업실 대화에서 해요.",
    rules: function () {
      return ["[AI 실습 — 이 창은 오류·고치기 전용이다]",
        "- 앱 화면·체크 반영·동기화(볼트 .claude/scripts/ai_app.py · practice_media.py · task_sync.py) 오류는 원인을 확인하고, 수정을 요청한 경우에만 고친다. 앱 원본은 ~/Downloads/brainy-today (src/ai.html · ai-talk.js · ai-brainy.js).",
        "- 동욱이 과 진행·질문을 여기서 시키면 직접 하지 말고, 그 과 작업실의 대화에서 하라고 한 줄로 안내하고 ai_open 으로 그 과를 연다.",
        "- 「보여 줘·짚어 줘」는 보여 주기까지. 앱 수정은 위 공통 규칙을 따른다."].join("\n");
    },
    ctx: function () {
      var a = A(); if (!a) return "[지금 앱 상태 — AI 실습] 앱을 아직 못 읽었어요.";
      var t = a.lesson(), L = ["[지금 앱 상태 — AI 실습]", "- 보고 있는 화면: " + (a.view() === "book" ? "과 작업실" : "오늘")];
      if (t) L.push("- 지금 과: " + t.id + " 「" + a.name(t) + "」 · " + a.state(t.id));
      else L.push("- 과 목록: " + a.lessons().map(function (x) { return x.id + " " + a.name(x) + " [" + a.state(x.id) + "]"; }).join(" / "));
      L.push("- 앱 저장소: ai.data/main (볼트에서 맥 동기화가 올림, 직접 쓰지 않는다) · taskwork/ai-<과> (상태·체크 → 맥이 노트에 넣음)");
      return L.join("\n");
    },
    tools: [
      { name: "ai_open", description: "AI 실습 앱에서 과 작업실을 연다. lesson 은 과 이름 일부나 번호.",
        inputSchema: { type: "object", properties: { lesson: { type: "string" } }, required: ["lesson"] },
        execute: function (i) {
          var a = A(); if (!a) throw new Error("앱을 아직 못 읽었어요");
          var t = find(i.lesson); if (!t) throw new Error("「" + i.lesson + "」 과를 못 찾았어요");
          a.open(t.id); return a.name(t);
        } }
    ]
  };
})();
</script>
