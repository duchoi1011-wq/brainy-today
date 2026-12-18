<script>
/* 콘텐츠 관제 — Brainy 연결 (build.py 가 brainy-chat.js 앞에 붙인다)
   이 옆 창은 오류·고치기 전용이다 (2026-12-05 동욱 「채팅은 모든일들의 오류등 수정할대 하는거야」 · 앱 규칙 「만들 때」 10).
   편·채널 일은 화면 본문의 「같이 하기」 칸(cw-talk.js)에서 그 채널 팀이 받는다.
   mode(): 맥으로만 답한다(본계정) · 받는 곳은 Brainy(볼트) — 앱·동기화·예약 작업을 고치는 자리.
   ctx(): 지금 보는 화면 · 내 차례 · 점검 · 예약 작업을 보낸다. 앱 데이터는 cw.html 이 window.CW_APP 으로 내준다. */
(function () {
  function C() { return window.CW_APP || null; }
  function cur() { var c = C(); if (!c) return null; var r = c.route(), id = c.curBrand(), b = id ? c.brandOf(id) : null; return b ? { b: b, w: r.v === "work" ? c.workOf(r.b, r.k) : null } : null; }
  window.BRAINY_HOOK = {
    mode: function () {
      var m = { engine: "claude" };
      if (window.BRAINY_PARTS && window.BRAINY_PARTS.modelShort && window.BRAINY_PARTS.modelShort()) m.model = window.BRAINY_PARTS.modelShort();
      return m;
    },
    title: function () { return "Brainy · 고치기"; },
    sub: function () { return "앱·시스템이 이상할 때 — 편 일은 화면의 「같이 하기」에서"; },
    chips: ["이 화면이 이상해요 — 봐 줘", "점검에 뜬 오류 고쳐 줘", "예약 작업이 제대로 돌았는지 봐 줘"],
    editNote: "이 창은 앱·시스템 오류를 고치는 곳이에요. 편 일은 편 화면 본문의 「같이 하기」 칸에서 팀에게 맡겨요. 이 맥에서 본계정으로 돌아요.",
    rules: function () {
      var c = cur();
      return ["[콘텐츠 관제 — 첫 화면은 한 채널의 「지금 내 차례」. 편은 쉬운 말 단계(주제 → 대본·글 → 완성 → 게시 준비 → 게시 = 관문 ①~④ + 게시)로 본다 (2026-12-04 동욱 「직관적으로 이해가 안가」 → 「1~5 전부 해」)]",
        "- 이 창은 오류·고치기 전용이다 (2026-12-05 동욱 「채팅은 모든일들의 오류등 수정할대 하는거야」). 앱 화면·동기화(cw_app.py · cw_media.py · mk_app.py)·예약 작업이 이상하면 찾아서 고친다. 앱 원본은 ~/Downloads/brainy-today (src/cw.html · src/cw-talk.js) — 고치면 개발팀 앱 규칙대로.",
        "- 동욱이 편 일(이어서 진행 · 고칠 곳 · 게시 맡기기 · 새 편)을 여기서 시키면 직접 하지 말고, 그 편 화면 본문의 「같이 하기」 칸에서 팀에게 맡기면 된다고 한 줄로 알리고 cw_open 으로 그 편 화면을 연다." + (c && c.w ? " 지금 보는 편: " + c.w.title + "." : ""),
        "- 앱 정본은 볼트 4_Outputs/콘텐츠 관제 앱/콘텐츠 관제.json(잇기 · 점검 기준), 관문 · 채널은 마케팅 현황.json. 현황은 맥 동기화(.claude/scripts/cw_app.py)가 1초마다 시스템을 보고 바뀌면 바로 올린다.",
        "- 관문 확인은 동욱이 이 앱 「내 차례」의 확인 단추(mk.req)로 누른다. 대화에서 0-컨펌.md 를 대신 고치거나 확인을 지어내지 않는다. 게시는 동욱이 대화에서 맡긴 그 편·그 채널만 — 팀 CLAUDE.md 규칙대로.",
        "- 「보여 줘·짚어 줘·정리해 줘」는 보여 주기까지. 고치기는 동욱이 「해·고쳐」라고 한 것만.",
        "- 말은 짧게: 결론 한 줄 → 목록 → 다음 한 걸음."].join("\n");
    },
    ctx: function () {
      var c = C(); if (!c || !c.data()) return "[지금 앱 상태 — 콘텐츠 관제] 현황을 아직 못 받았어요.";
      var D = c.data(), r = c.route(), L = ["[지금 앱 상태 — 콘텐츠 관제] 현황 " + (D.updatedAt || "") + " 기준 · 보고 있는 화면: " + r.v + (r.all ? " 전체 팀 " + r.all : "") + (r.b ? " " + r.b : "") + (r.k ? " / " + r.k : "")];
      var g = function (n) { return c.gateOf(n).mark + " " + c.gateOf(n).name; };
      L.push("## 점검 " + (D.checks || []).length);
      (D.checks || []).slice(0, 25).forEach(function (x) { L.push("- [" + x.lv + "] " + (x.bname || "공통") + (x.title ? " 「" + x.title + "」" : "") + " " + x.what + " → " + x.how); });
      L.push("- 내 차례: " + (c.brands().reduce(function (a, b) { return a.concat(c.turns(b)); }, []).map(function (x) { return x.b.name + " 「" + x.w.title + "」 " + x.k + (x.n ? " " + g(x.n) : "") + " (멈춘 곳 " + c.whereOf(x.w) + ")"; }).join(" · ") || "없음"));
      L.push("- 팀이 내 결정을 기다림: " + (c.brands().reduce(function (a, b) { return a.concat((b.works || []).filter(function (w) { return (w.waits || []).length; }).map(function (w) { return b.name + " 「" + w.title + "」 " + w.waits.length + "개 — " + w.waits.map(function (x) { return x.text.slice(0, 50); }).join(" / "); })); }, []).join(" · ") || "없음"));
      c.brands().forEach(function (b) {
        L.push("## " + b.name + " (" + b.id + ") 팀 " + (b.team ? b.team.id : "없음") + " · 대본 후보 " + ((b.plan || {}).scripts || []).map(function (s) { return s.id + " " + s.status; }).join(", "));
        (b.works || []).forEach(function (w) {
          L.push("- " + w.key + " · " + (w.steps || []).map(function (s) { return s.gate + s.who[0] + ":" + s.state; }).join(" ") + " · 게시 " + (w.matrix || []).filter(function (m) { return m.posted; }).map(function (m) { return m.ch; }).join(",") + " · 다음: " + (w.next || ""));
        });
      });
      (D.autos || []).forEach(function (a) { L.push("- 예약 " + a.name + " " + a.cron + (a.missed ? " 놓침" : "") + " · 마지막 " + a.lastRun + " · 다음 " + a.next + " · 최근 " + ((a.runs || [])[0] ? a.runs[0].status + " " + a.runs[0].detail : "없음")); });
      L.push("- 앱 저장소: cw.data/main (맥 동기화가 올림 — 직접 쓰지 않는다)");
      return L.join("\n");
    },
    tools: [
      { name: "cw_open", description: "콘텐츠 관제 앱의 화면을 연다. view 는 now(내 차례 탭 — 그 채널의 내가 확인할 것 · 팀이 하는 중 · 내가 맡긴 것, brand 를 주면 그 채널) · brand(편 목록 탭 — 그 채널의 편·대본 후보·채널, brand 필요: 기획 앱 브랜드 id) · works(전체 팀 편 목록) · ch(전체 팀 채널과 최근 게시) · team(팀 탭 — 에이전트 틀·스킬·단계마다 누가, brand 를 주면 그 채널) · more(점검 — 어긋난 곳·예약 작업) · work(편 — brand 와 work 필요: 작업 폴더 이름).",
        inputSchema: { type: "object", properties: { view: { type: "string", enum: ["now", "brand", "works", "ch", "team", "more", "work"] }, brand: { type: "string" }, work: { type: "string" } }, required: ["view"] },
        execute: function (i) { var c = C();
          if (i.view === "work") { if (!c || !c.workOf(i.brand, i.work)) throw new Error("그 편을 못 찾았어요"); location.hash = "w/" + encodeURIComponent(i.brand) + "/" + encodeURIComponent(i.work); return i.work; }
          if (i.view === "brand") { if (!c || !c.brandOf(i.brand)) throw new Error("그 채널을 못 찾았어요"); location.hash = "b/" + encodeURIComponent(i.brand); return i.brand; }
          if ((i.view === "now" || i.view === "team") && i.brand) { if (!c || !c.brandOf(i.brand)) throw new Error("그 채널을 못 찾았어요"); location.hash = i.view + "/" + encodeURIComponent(i.brand); return i.brand; }
          location.hash = i.view; return i.view; } }
    ]
  };
})();
</script>
