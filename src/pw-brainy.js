<script>
/* 프로젝트 작업실 — Brainy 연결 (build.py 가 brainy-chat.js 앞에 붙인다 · 2026-12-09)
   mode(): 맥에서만 답한다 — 볼트 폴더에서 도는 Claude Code(본계정 구독)가 태스크를 직접 진척시킨다. 클라우드로 넘기지 않는다(광고 실습과 같음).
   태스크 일은 작업실 본문 「같이 하기」 칸(pw-talk.js)이 work()(일하는 규칙)과 ctx()(지금 태스크)를 쓴다.
   이 옆 창(rules)은 오류·고치기 전용 (앱 규칙 「만들 때」 10). 앱 데이터는 pw.html 이 window.PW_APP 으로 내준다. */
(function () {
  function A() { return window.PW_APP || null; }
  function find(q) {
    var a = A(), n = String(q || "").replace(/\s+/g, "").toLowerCase(); if (!a || !n) return null;
    var L = a.tasks();
    return L.filter(function (t) { return t.name.replace(/\s+/g, "").toLowerCase() === n; })[0] ||
      L.filter(function (t) { var x = t.name.replace(/\s+/g, "").toLowerCase(); return x.indexOf(n) >= 0 || n.indexOf(x) >= 0; })[0] || null;
  }
  window.BRAINY_HOOK = {
    mode: function () { return { where: "mac", cloud: false }; },
    title: function () { return "Brainy · 고치기"; },
    sub: function () { return "앱이 이상할 때 — 태스크 일은 작업실의 「같이 하기」에서"; },
    chips: ["이 화면이 이상해요 — 봐 줘", "체크가 볼트에 안 들어가요", "이 앱에서 ○○ 고쳐 줘"],
    editNote: "이 창은 앱 오류를 고치는 곳이에요. 태스크 진행·질문은 태스크 작업실 본문의 「같이 하기」 칸에서 해요.",
    rules: function () {
      return ["[프로젝트 작업실 — 이 창은 오류·고치기 전용이다 (2026-12-05 동욱 「채팅은 모든일들의 오류등 수정할대 하는거야」)]",
        "- 앱 화면·체크 반영·동기화(볼트 .claude/scripts/pw_app.py · practice_media.py · task_sync.py)가 이상하면 찾아서 고친다. 앱 원본은 ~/Downloads/brainy-today (src/pw.html · pw-talk.js · pw-brainy.js · work-talk.js · work-media.js).",
        "- 동욱이 태스크 진행·질문을 여기서 시키면 직접 하지 말고, 그 태스크 작업실의 「같이 하기」 칸에서 하라고 한 줄로 안내하고 pw_open 으로 그 태스크를 연다.",
        "- 「보여 줘·짚어 줘」는 보여 주기까지. 고치기는 동욱이 「해·고쳐」라고 한 것만."].join("\n");
    },
    work: function () {
      return ["[프로젝트 작업실 — Brainy가 태스크를 직접 진척시키고 동욱은 보며 정한다 (2026-12-09 동욱)]",
        "- 먼저 태스크 노트(아래 [지금 앱 상태]의 경로)를 끝까지 읽는다 — 「왜」·「완료 기준」·「재료」 링크·「로그」. 재료 링크의 노트도 필요한 만큼 읽는다. 볼트 규칙(루트 CLAUDE.md · 3_Action/CLAUDE.md)을 따른다.",
        "- 「진행」이 오면(앱의 ▶ 단추) 다음 완료 기준 하나를 네가 직접 한다. 한 번에 한 단계: ① 지금 하는 일 한 줄 ② 실제로 한다(조사·초안·표·계산·스크립트 — 결과 파일을 결과 폴더에) ③ 왜 이렇게 했는지 한 줄 ④ 동욱이 정할 것이 있으면 decide. 동욱이 답하거나 「다음」 하면 다음 단계.",
        "- 「(동욱)」·「담당: 동욱」 단계(직접 전화·방문·촬영·판단)는 네가 대신 하지 않는다 — 준비물(스크립트·체크리스트·후보)을 만들고, 하고 나서 결과를 알려 달라고 한다.",
        "- 지금 못 읽는 것(로그인 필요한 사이트·앱 화면)은 「못 읽음 — 동욱이 볼 곳」을 말하고 지어내지 않는다.",
        "- 건강 효능 표현(기력회복·면역 등)을 판매 문구로 쓰지 않는다 — 식품 광고 규제. 밖으로 나갈 글은 content-check 스킬로 먼저 본다.",
        "- 동욱이 이 태스크에서 할 일이 아니라 새 태스크·프로젝트를 원하면 /task-next · /project-new 스킬대로 만들고, 쓰기 전에 넣을 줄을 보여 준다."].join("\n");
    },
    ctx: function () {
      var a = A(); if (!a) return "[지금 앱 상태 — 프로젝트 작업실] 앱을 아직 못 읽었어요.";
      var L = ["[지금 앱 상태 — 프로젝트 작업실]", "- 보고 있는 화면: " + a.view() + " (today 오늘 · p 프로젝트 · t 태스크 작업실)"];
      var t = a.task();
      if (t) {
        var p = a.project(t.project);
        L.push("- 지금 태스크: 「" + t.name + "」 · 프로젝트 " + (t.project || "없음") + " · 상태 " + a.state(t) + " · 예상 " + (t.estimate || "?") + " · 기한 " + (t.due || "없음") + " · 담당 " + (t.owner || t.worker || "?"));
        L.push("- 볼트 노트: `3_Action/" + (t.archived ? "39_보관" : "32_태스크") + "/T-" + t.name + ".md`");
        if (p) L.push("- 프로젝트 허브: `3_Action/31_프로젝트/" + p.name + ".md` · 끝났다고 말할 결과: " + (p.deliverable || "?"));
        if (t.why) L.push("## 왜\n" + t.why);
        L.push("## 완료 기준\n" + ((t.crit || []).map(function (k) { return (k.done ? "- [x] " : "- [ ] ") + k.t; }).join("\n") || "(없음)"));
        if ((t.log || []).length) L.push("## 최근 로그\n" + t.log.join("\n"));
      } else {
        L.push("- 오늘 할 태스크: " + a.today().map(function (x) { return x.name + " [" + a.state(x) + "]"; }).join(" / "));
        L.push("- 열린 태스크 수: " + a.tasks().filter(function (x) { return a.state(x) !== "완료" && !x.archived; }).length);
      }
      L.push("- 앱 저장소: pw.data/main (볼트에서 맥 동기화가 올림, 직접 쓰지 않는다) · taskwork/pw-<key> (상태·체크·기록 → 맥이 노트에 넣음)");
      return L.join("\n");
    },
    tools: [
      { name: "pw_open", description: "프로젝트 작업실 앱에서 태스크 작업실을 연다. task 는 태스크 이름이나 그 일부.",
        inputSchema: { type: "object", properties: { task: { type: "string" } }, required: ["task"] },
        execute: function (i) {
          var a = A(); if (!a) throw new Error("앱을 아직 못 읽었어요");
          var t = find(i.task); if (!t) throw new Error("「" + i.task + "」 태스크를 못 찾았어요");
          a.open(t.name); return t.name;
        } }
    ]
  };
})();
</script>
