<script>
/* 마케팅 현황 — Brainy 연결 (build.py 가 brainy-chat.js 앞에 붙인다)
   mode(): 맥으로만 답한다(본계정). 편 상세(#w/<팀>/<편>)를 보고 있으면 그 팀 폴더(~/agents/<팀>)가 받는다 — ai_runner.py 의 agent.
   ctx(): 지금 보는 화면의 편 · 관문 · 검수 · 내 확인 기다림을 보낸다. 앱 데이터는 mk.html 이 window.MK_APP 으로 내준다. */
(function () {
  function M() { return window.MK_APP || null; }
  function cur() { var m = M(); if (!m) return null; var r = m.route(); return r.v === "work" ? { t: m.teamOf(r.t), w: m.workOf(r.t, r.k) } : null; }
  window.BRAINY_HOOK = {
    mode: function () {
      var c = cur(), m = { where: "mac", cloud: false, engine: "claude" };
      if (c && c.t) { m.agent = c.t.id; m.agentName = c.t.name + " 팀"; }
      if (window.BRAINY_PARTS && window.BRAINY_PARTS.modelShort && window.BRAINY_PARTS.modelShort()) m.model = window.BRAINY_PARTS.modelShort();
      return m;
    },
    title: function () { var c = cur(); return c && c.t ? c.t.name + " 팀" : "Brainy"; },
    sub: function () { var c = cur(); return c && c.w ? c.w.title : "마케팅 현황"; },
    chips: ["내 확인 기다리는 것 무엇부터 볼지 순서 정해 줘", "고칠 곳 찾은 관문 정리해 줘", "이번 주 마케팅 편 진행 짚어 줘"],
    editNote: "편을 열어 두면 그 팀 폴더가 받아요. 이 맥에서 본계정으로 돌아요.",
    rules: function () {
      var c = cur();
      return ["[마케팅 현황 — 마케팅 팀 편마다 관문 ① 조회 → ② 촬영 전 → ③ 완성 → ④ 발행 직전 진행과 검수를 보고, 동욱이 확인한다 (2026-12-03 동욱)]",
        "- 지금 받는 곳: " + (c && c.t ? c.t.name + " 팀 (~/agents/" + c.t.id + " 폴더 — 그 폴더 CLAUDE.md 를 따른다)" : "Brainy (볼트 전체)") + ".",
        "- 관문 틀의 정본은 에이전트 볼트 부서/마케팅팀/TEAM.md 「워크플로 — 관문 4개」, 앱 정본은 볼트 4_Outputs/마케팅 현황 앱/마케팅 현황.json, 현황은 맥 동기화(.claude/scripts/mk_app.py)가 5분마다 모은다.",
        "- 관문 확인은 동욱이 앱 「확인」 단추나 팀 채팅으로 한다. 대화에서 0-컨펌.md 를 대신 고치거나 확인을 지어내지 않는다. 게시·발송은 하지 않고 준비까지만.",
        "- 「보여 줘·정리해 줘」는 보여 주기까지. 고치기는 동욱이 「해·고쳐」라고 한 것만.",
        "- 말은 짧게: 결론 한 줄 → 목록 → 다음 한 걸음."].join("\n");
    },
    ctx: function () {
      var m = M(); if (!m || !m.data()) return "[지금 앱 상태 — 마케팅 현황] 현황을 아직 못 받았어요.";
      var D = m.data(), r = m.route(), L = ["[지금 앱 상태 — 마케팅 현황] 현황 " + (D.updatedAt || "") + " 기준 · 보고 있는 화면: " + r.v];
      var g = function (n) { return m.gateOf(n).mark + " " + m.gateOf(n).name; };
      L.push("- 내 확인 기다림: " + ((D.me || []).map(function (x) { return x.teamName + " 「" + x.title + "」 " + g(x.gate); }).join(" · ") || "없음"));
      L.push("- 고칠 곳: " + ((D.fix || []).map(function (x) { return x.teamName + " 「" + x.title + "」 " + g(x.gate) + " " + x.mustN + "개"; }).join(" · ") || "없음"));
      m.teams().forEach(function (t) {
        L.push("## " + t.name + " (" + t.id + ") " + (t.state || ""));
        (t.works || []).forEach(function (w) {
          L.push("- " + w.key + " · " + (w.new ? w.gates.map(function (x) { return g(x.n) + " " + x.s; }).join(", ") : "옛 틀") + " · 다음: " + (w.next || "") + (w.job ? " · 이어서 " + w.job.state : ""));
        });
      });
      var c = cur();
      if (c && c.w && c.w.new) {
        L.push("## 지금 연 편: " + c.w.key);
        c.w.gates.forEach(function (x) {
          var rv = x.review || {};
          L.push("- " + g(x.n) + " [" + x.s + "] 검수 " + (rv.verdict || "없음") + (rv.mustN ? " · 고칠 곳 " + rv.mustN + ": " + (rv.must || []).map(function (y) { return (y.where || "") + " " + (y.why || ""); }).join(" / ") : "") + (x.confirm && x.confirm.ok ? " · 확인 " + x.confirm.text : ""));
        });
      }
      L.push("- 앱 저장소: mk.data/main (맥 동기화가 올림 — 직접 쓰지 않는다) · mk.req (앱 확인 요청)");
      return L.join("\n");
    },
    tools: [
      { name: "mk_open", description: "마케팅 현황 앱의 화면을 연다. view 는 now(내 확인·고칠 곳·진행 중) · works(팀마다 편) · ch(채널) · work(편 상세 — team 과 work 가 필요: 팀 폴더 이름과 작업 폴더 이름).",
        inputSchema: { type: "object", properties: { view: { type: "string", enum: ["now", "works", "ch", "work"] }, team: { type: "string" }, work: { type: "string" } }, required: ["view"] },
        execute: function (i) { var m = M(); if (i.view === "work") { if (!m || !m.workOf(i.team, i.work)) throw new Error("그 편을 못 찾았어요"); location.hash = "w/" + encodeURIComponent(i.team) + "/" + encodeURIComponent(i.work); return i.work; } location.hash = i.view; return i.view; } }
    ]
  };
})();
</script>
