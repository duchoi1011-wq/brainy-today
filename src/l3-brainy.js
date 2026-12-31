<script>
/* L3 관제 — Brainy 연결 (build.py 가 brainy-chat.js 앞에 붙인다)
   옆 창은 앱 오류 · 고치기 전용 (앱 규칙 「만들 때」 10). 태스크를 진척시키는 일은 프로젝트 작업실의 같이 하기 칸에서 한다 — 이 앱은 읽기 전용 관제.
   ctx(): 보고 있는 관제 자리의 목표 · 다음 행동 · 근거 · 미확인 요약. 앱 데이터는 l3.html 이 window.L3_APP 으로 내준다. */
(function () {
  function A() { return window.L3_APP || null; }
  window.BRAINY_HOOK = {
    title: function () { return "Brainy · 고치기"; },
    sub: function () { return "관제가 이상할 때 — 태스크 진행은 프로젝트 작업실에서"; },
    chips: ["이 화면 숫자가 볼트와 달라요 — 봐 줘", "미확인으로 나온 이유를 짚어 줘", "이 앱에서 ○○ 고쳐 줘"],
    editNote: "이 창은 관제 앱 오류를 고치는 곳이에요. 태스크를 진행하는 일은 프로젝트 작업실의 같이 하기 칸에서 해요.",
    rules: function () {
      return ["[L3 관제 — 이 창은 오류 · 고치기 전용이다 — 앱 규칙 「만들 때」 10]",
        "- 앱 원본: ~/Downloads/brainy-today/src/l3.html · l3-desk.js · l3-workout.js(운동 실제 수행) · l3-meet.js(실전 만남 주간 목표) · l3-brainy.js (규칙은 home-l3.js · home-mission.js 를 홈과 같이 씀). 프로젝트: 에이전트 볼트 프로젝트/L3 관제 · 사업 운영.",
        "- 재료는 snapshot/main(맥 dash_sync.py 가 볼트 Purpose L3 표 · 허브 미션 절 · 열린 태스크에서 올림). 앱은 읽기만 한다. 목표 글 · 미션 · 태스크는 볼트에서 고친다.",
        "- 쓰는 곳은 관계 성장 「실전 만남」 칸의 전용 문서 rel.meet/main 과 사업 M1 개인정보 요청의 상태 기록 biz.m1/requests — 사용자가 단추를 누를 때만. 만남 횟수는 직접 남긴 실제 만남 기록만 센다(걸음 · 계획 · 큰바위 연습은 안 셈, 했다고 짐작 금지).",
        "- M1 요청은 Gmail에서 직접 확인한 건만 기록한다. 메일·고객 정보 복사, 자동 전달·회신·삭제, 매출 합산은 하지 않는다.",
        "- 사업 운영 정본 JSON(4_Outputs/사업 운영 앱/사업 운영.json)은 /log 로 확인받은 뒤에만 만든다 — 묻지 않고 만들지 않는다.",
        "- 근거가 없는 목표 수는 숫자로 지어내지 않는다(「미확인」 + 이유).",
        "- 고치기는 앱 규칙(에이전트 볼트 부서/개발팀/앱 규칙.md)대로 — 고친 뒤 검증, 배포 전에 사용자 확인.",
        "- 말은 짧게: 결론 한 줄 → 목록 → 다음 한 걸음."].join("\n");
    },
    ctx: function () {
      var a = A(); if (!a || !a.main()) return "[지금 앱 상태 — L3 관제] 볼트 L3 자료를 아직 못 받았어요.";
      var r = a.route(), L = ["[지금 앱 상태 — L3 관제] 보는 화면: " + (r.v === "now" ? "한눈에" : r.key)];
      if (r.v === "now") {
        (a.overview() || []).forEach(function (x) { L.push("- " + x.key + ": " + (x.goal || "목표 글 없음") + " · 열린 태스크 " + x.stats.open + " · 미확인 " + x.unconfirmed + (x.next ? " · 다음 " + x.next.title : "")); });
        return L.join("\n");
      }
      var m = a.model(r.key); if (!m) return L.concat("- 이 L3 자료 없음").join("\n");
      L.push("- 목표: " + (m.goal || "없음") + " · 허브 " + m.stats.hubs + " · 미션 " + m.stats.missions + " · 열린 태스크 " + m.stats.open);
      m.next.forEach(function (t) { L.push("- 다음: " + t.title + (t.next ? " — " + t.next : "") + " (" + t.proj + (t.mission ? " › " + t.mission : "") + ")"); });
      m.yes.forEach(function (x) { L.push("- 근거: " + x.t + " (" + x.src + ")"); });
      m.no.forEach(function (x) { L.push("- 미확인: " + x.t + " — " + x.why); });
      (m.note || []).forEach(function (x) { L.push("- 참고: " + x.t + " — " + x.why); });
      var mt = r.v === "rel" && a.meet && a.meet();   /* 관계 성장 — 실전 만남(직접 남긴 기록만) */
      if (mt && mt.st === "ok" && mt.view && mt.view.started) L.push("- 실전 만남 이번 주: 기록 " + mt.view.count + " / 목표 " + mt.view.goal + "회 · 걸음 " + mt.view.steps.length + "개(한 것 " + mt.view.steps.filter(function (x) { return x.done; }).length + ")" + (mt.view.next ? " · 다음 걸음 " + mt.view.next.kind : ""));
      else if (mt && mt.st === "ok") L.push("- 실전 만남: 주간 목표 아직 안 정함");
      else if (mt && mt.st !== "loading") L.push("- 실전 만남 기록: 미연결(" + mt.st + ")");
      var w = a.workout && a.workout();   /* 관계 성장 — 운동 실제 수행(읽기만) */
      if (w && w.state === "ok") {
        L.push("- 운동 오늘: " + (w.today.ex.length ? w.today.ex.map(function (x) { return x.ex + " " + x.sets + "세트 " + x.reps + "회"; }).join(" · ") : "세트 기록 없음") + " · 최근 7일 운동한 날 " + w.week.worked + "/" + w.week.read);
        L.push("- 턱걸이 7일: " + (w.pull.sets ? w.pull.sets + "세트 합 " + w.pull.reps + "회 · 1세트 최대 " + w.pull.best.rep + "회" : "세트 기록 없음") + (w.pull.metrics.length ? " · 지표 " + w.pull.metrics.map(function (x) { return x.label + (x.has ? " " + x.now + (x.goal != null && x.goal !== "" ? "/" + x.goal : "") : " 미확인"); }).join(" · ") : " · 목표 지표 없음"));
      } else if (w && w.state && w.state !== "loading") L.push("- 운동 기록: 미연결(" + w.state + ")");
      return L.join("\n");
    },
    tools: [
      { name: "l3_open", description: "L3 관제 화면을 연다. view: now(한눈에) · biz(사업 운영) · learn(학습 · 워크숍) · rel(관계 성장). hub 를 주면 그 허브를 펼친다.",
        inputSchema: { type: "object", properties: { view: { type: "string", enum: ["now", "biz", "learn", "rel"] }, hub: { type: "string" } }, required: ["view"] },
        execute: function (i) { location.hash = i.view + (i.view !== "now" && i.hub ? "/" + encodeURIComponent(i.hub) : ""); return i.view; } }
    ]
  };
})();
</script>
