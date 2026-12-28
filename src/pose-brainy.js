<script>
/* 운동 자세 — Brainy 연결 (build.py 가 brainy-chat.js 앞에 붙인다)
   옆 창(rules)은 앱 오류·고치기 전용 (앱 규칙 「만들 때」 10). 운동 정하기·묻기는 화면 본문의 「같이 하기」 칸(pose.html talkCfg)이 ctx() 를 같이 보낸다.
   ctx(): 오늘 할 운동·세트 · 최근 카메라 세트 판정 · 보고 있는 운동의 위키 기준 각도. 앱 데이터는 pose.html 이 window.PS_APP 으로 내준다. */
(function () {
  function A() { return window.PS_APP || null; }
  window.BRAINY_HOOK = {
    title: function () { return "Brainy · 고치기"; },
    sub: function () { return "앱이 이상할 때 — 운동 이야기는 화면의 「같이 하기」에서"; },
    chips: ["이 화면이 이상해요 — 봐 줘", "카메라가 반복을 잘못 세요", "이 앱에서 ○○ 고쳐 줘"],
    editNote: "이 창은 앱 오류를 고치는 곳이에요. 오늘 운동 정하기·자세 묻기는 화면 본문의 「같이 하기」 칸에서 해요.",
    rules: function () {
      return ["[운동 자세 — 이 창은 오류·고치기 전용이다 (2026-12-05 동욱 「채팅은 모든일들의 오류등 수정할대 하는거야」)]",
        "- 앱 원본: ~/Downloads/brainy-today/src/pose.html · pose-cam.js · pose-body.js(내 몸 화면) · body-load.js(회복 계산) · pose-brainy.js, 맥 동기화: 볼트 .claude/scripts/pose_app.py. 프로젝트: 에이전트 볼트 프로젝트/운동 자세.",
        "- 판정 기준의 정본은 볼트 2_LLMWiki/wiki/신체 운동 페이지 「## 자세 기준 데이터」. 기준을 코드에 넣지 않는다.",
        "- 고치기는 앱 규칙(에이전트 볼트 부서/개발팀/앱 규칙.md)대로 — 고친 뒤 app-verifier 검증, 배포 전에 동욱 확인.",
        "- 말은 짧게: 결론 한 줄 → 목록 → 다음 한 걸음."].join("\n");
    },
    ctx: function () {
      var a = A(); if (!a || !a.data()) return "[지금 앱 상태 — 운동 자세] 위키 운동을 아직 못 받았어요.";
      var D = a.data(), P = a.plan(), r = a.route(), L = ["[지금 앱 상태 — 운동 자세] 위키 운동 " + D.ex.length + "개 (" + (D.updatedAt || "") + ") · 보고 있는 화면: " + r.v + (r.name ? " " + r.name : "")];
      var P0 = a.pref(); L.push("- 숨긴 것(앱에서만, ps.pref/main): " + ((P0.hidden || []).join(", ") || "없음"));
      a.vexs().forEach(function (e) {
        L.push("- " + e.name + ": " + (e.forms || []).map(function (f) { var K = Object.keys(f).filter(function (k) { return typeof f[k] === "number"; }); return f["이름"] + (K.length ? "(" + K.map(function (k) { return k + " " + f[k]; }).join(" · ") + ")" : "(글 기준)"); }).join(", ") + (a.isFav(e.name) ? " ★내 자세: " + (e.forms || []).filter(function (f) { return a.isFF(e.name, f["이름"]); }).map(function (f) { return f["이름"]; }).join(", ") : ""));
      });
      L.push("## 오늘 운동 루틴 (" + a.dayKey() + " · Brainy 홈 checks/<날짜>.woPlan 과 같은 루틴 · 세트는 notes.workout 기록 · 자세를 고른 줄 이름은 「운동 · 자세」)");
      var R = a.todayRows();
      R.forEach(function (r) {
        var it = a.todayItem(r.ex);   // r.ex = 홈 줄 이름 (자세를 고른 줄은 「운동 · 자세」)
        L.push("- " + r.ex + " 목표 " + r.sets + "세트" + (it && it.reps ? "×" + it.reps + "회" : "") + " — 기록 " + r.done + "세트" + (r.done ? ": " + a.todaySets(r.ex).join(", ") : ""));
      });
      if (!R.length) L.push("- 아직 정한 운동 없음");
      var g = a.goState && a.goState(), gr = g && g.run;   // 🔢 카운팅 세션 (이 기기 ps.go — 기록은 세트 완료 때만 notes.workout)
      if (g && g.items.length) L.push("## 카운팅 탭 목록" + (g.name ? " 「" + g.name + "」" : "") + (gr ? (gr.phase === "end" ? " — 세션 끝" : " — 세는 중 (" + (gr.phase === "rest" ? "쉬는 시간" : "지금 " + gr.count + "회") + ")") : " — 시작 전") + "\n" + g.items.map(function (x) { return "- " + x.key + " " + x.sets + "세트 × " + (x.reps ? x.reps + "회" : "자유") + (x.kg ? " · " + x.kg + "kg" : "") + (gr ? " — 완료 " + ((gr.done[x.id] || []).length) + "세트" : ""); }).join("\n"));
      var logs = Object.keys(a.logs()).map(function (k) { return a.logs()[k]; }).sort(function (x, y) { return String(y.at).localeCompare(String(x.at)); }).slice(0, 8);
      if (logs.length) {
        L.push("## 최근 카메라 세트 (반복마다 가장 굽힌 순간의 각도 · 판정)");
        logs.forEach(function (x) {
          L.push("- " + String(x.at).slice(0, 16) + " " + x.ex + " · " + (x.form || "기준 없음") + " " + x.okN + "/" + x.n + ": " + (x.reps || []).map(function (q) { return (q.a ? Object.keys(q.a).map(function (k) { return k + q.a[k]; }).join("/") : q.fk + "/" + q.rk + "/" + q.tr) + " " + (q.why || q.lv); }).join(", "));
        });
      }
      var bt = a.bodyText && a.bodyText(); if (bt) L.push(bt);
      L.push("- 앱 저장소: ps.data/main (맥 동기화가 올림 — 직접 쓰지 않는다) · checks/<날짜>.woPlan · notes.workout (Brainy 홈과 같은 오늘 루틴 · 세트 기록) · ps.plan/<날짜>(운동별 기준 자세 · 목표 횟수) · ps.pref/main (★ 내 자세 ffav = 운동|자세 목록 · 숨기기 hidden) · ps.log (세트 기록 → 볼트 4_Outputs/운동 자세 앱/자세 기록.md)");
      return L.join("\n");
    },
    tools: [
      { name: "ps_open", description: "운동 자세 앱 화면을 연다. view: book(교과서 자세 쪽 — 첫 화면, name 이 있으면 그 운동 첫 자세) · info(교과서 정보 글 — name 이 있으면 그 글) · today(루틴 · 즐겨찾기 — 오늘 루틴 · 내 루틴 · ★ 자세 관리) · body(내 몸 — 근육 회복 · 추천 운동 · 러닝, name 이 있으면 그 부위: 광배 · 전완 · 어깨 측면 …) · go(카운팅 — 목록 골라 세기) · ex(운동 사전 — name 이 있으면 그 운동) · cam(카메라 고르기) · log(기록).",
        inputSchema: { type: "object", properties: { view: { type: "string", enum: ["book", "info", "today", "go", "ex", "body", "cam", "log"] }, name: { type: "string" } }, required: ["view"] },
        execute: function (i) { location.hash = i.view + (["ex", "book", "info", "body"].indexOf(i.view) >= 0 && i.name ? "/" + encodeURIComponent(i.name) : ""); return i.view; } }
    ]
  };
})();
</script>
