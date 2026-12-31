<script>
/* 광고 실습 — Brainy 연결 (build.py 가 brainy-chat.js 앞에 붙인다)
   2026-11-27 동욱 「교과서 … 바로 Brainy한테 질문하게」: 교과서 과의 「Brainy에게 묻기」·칩은 BRAINY_CHAT.ask 로 바로 보낸다.
   맥에서만 답한다(대화는 모두 맥 · 본계정 맥스 구독 — 공통 받침 shim.js 가 정한다) — 볼트 폴더에서 도는 Claude Code가 과를 직접 진행하며 가르친다 (2026-11-28 동욱 「너가 직접 진행하면서 학습하는 식으로 … 클로드 콘솔 말고 이 본계정 사용량으로」).
   지금 과의 요약·본문·확인 문제·완료 기준은 ctx() 가 통째로 보낸다.
   ctx(): 지금 화면과 과 · tools: 교과서에서 과 열기. 앱 데이터는 ad.html 이 window.AD_APP 으로 내준다.
   2026-12-05 동욱 「내 모든 강의 실습, 광고 실습 앱도 이렇게 만들어」: 과 진행·질문은 교과서 과 화면 본문의 「같이 하기」 칸(ad-talk.js)으로 —
   그 칸이 work()(일하는 규칙)과 ctx() 를 쓴다. 이 옆 창(rules)은 오류·고치기 전용 (앱 규칙 「만들 때」 10). */
(function () {
  function A() { return window.AD_APP || null; }
  function nm(t) { return String(t.title || "").replace(/^T-/, ""); }
  function find(q) {
    var a = A(), n = String(q || "").replace(/\s+/g, "").toLowerCase(); if (!a || !n) return null;
    var L = a.lessons();
    return L.filter(function (t) { return t.id.toLowerCase() === n; })[0] ||
      L.filter(function (t) { var x = nm(t).replace(/\s+/g, "").toLowerCase(); return x.indexOf(n) >= 0 || n.indexOf(x) >= 0; })[0] || null;
  }
  window.BRAINY_HOOK = {
    title: function () { return "Brainy · 고치기"; },
    sub: function () { return "앱이 이상할 때 — 실습은 교과서 과의 「같이 하기」에서"; },
    chips: ["이 화면이 이상해요 — 봐 줘", "체크가 볼트에 안 들어가요", "이 앱에서 ○○ 고쳐 줘"],
    editNote: "새로 요청한 앱 수정은 검사를 통과하면 따로 ‘적용’이라고 말할 필요 없이 반영돼요. 검사에 실패하면 멈춰요. 과 진행·질문은 교과서 과 화면 본문의 「같이 하기」 칸에서 해요.",
    rules: function () {
      return ["[광고 실습 — 이 창은 오류·고치기 전용이다 (2026-12-05 동욱 「채팅은 모든일들의 오류등 수정할대 하는거야」)]",
        "- 앱 화면·체크 반영·동기화(볼트 .claude/scripts/ad_app.py · practice_media.py · task_sync.py) 오류는 원인을 확인하고, 수정을 요청한 경우에만 고친다. 앱 원본은 ~/Downloads/brainy-today (src/ad.html · ad-talk.js · ad-brainy.js · work-talk.js · work-media.js).",
        "- 동욱이 과 진행·질문을 여기서 시키면 직접 하지 말고, 그 과 교과서 화면 본문의 「같이 하기」 칸에서 하라고 한 줄로 안내하고 ad_open 으로 그 과를 연다.",
        "- 「보여 줘·짚어 줘」는 보여 주기까지. 앱 수정은 위 공통 규칙을 따른다."].join("\n");
    },
    work: function () {
      return ["[광고 실습 — Brainy가 직접 진행하고 동욱은 보며 배운다 (2026-11-28 동욱)]",
        "- [지금 앱 상태]의 과 번호·현재 완료 기준으로 범위를 정한다. 실습은 최신 결정·정정과 실제 결과부터 대조한다. 설명과 복습은 해당 원본 교재를 읽어 답하고 예전 안내를 새 결정으로 쓰지 않는다.",
        "- 「N1 진행 · …」처럼 「진행」이 오면(앱의 ▶ Brainy 진행 단추) 그 과의 「따라 하기」를 네가 직접 한다. 이미 한 일은 결과를 대조하고 가능한 단계는 연속해서 진행한다. 매 단계마다 다음 지시를 요구하지 않는다. ① 지금 하는 일 한 줄 ② 실제로 한다(데이터 뽑기·계산·표·초안 — 결과를 보여 줌) ③ 왜 이렇게 하는지 한 줄 + 외울 것과 잇기 ④ 다음 업무를 한 줄로 안내한다. 복습은 요청한 경우에만 따로 낸다. 이미 정해진 사실은 근거와 정확한 도구 이름으로 바로 답한다.",
        "- 데이터: 네이버 검색광고는 `python3 ~/.claude/tools/naver_sa.py GET <경로> '<query json>'` 로 읽는다(키는 출력 금지). 스토어 매출·앰플리튜드처럼 지금 못 읽는 것은 「못 읽음 — 동욱이 볼 곳」을 말하고 지어내지 않는다.",
        "- 실제로 동욱의 결정이 필요한 경우에만 대안과 근거를 제시한다. 로그인 등 직접 해야 하는 일은 행동과 화면 위치를 안내한다.",
        "- 광고 계정 변경(입찰가·키워드 켜고 끄기·매체·연결 주소)은 「키워드 · 지금 · 바꿀 값 · 이유」 표를 보여 주고 동욱이 이 대화에서 「승인」이라고 답한 줄만 naver_sa.py 로 적용한다. 적용 뒤 그 과 노트 「## 로그」에 한 줄. 예산 늘리기·충전·결제·새 캠페인은 하지 않는다.",
        "- 과 노트의 완료 기준 체크·상태는 그 단계가 실제로 끝났을 때 앱 도구나 노트로 바꾸고 한 줄로 말한다. 교과서 원고 고치기는 「넣어·해·반영해」를 들은 뒤에.",
        "- 진행 · 실행 보고는 요약집처럼 짧게. 개념 · 「왜」「어디서」 설명 질문은 [설명하는 법]대로 충분히 푼다(이 줄의 「짧게」보다 먼저). 과에 없는 사실(화면 위치·정책·단가)이 확실하지 않으면 「확인 필요」.",
        "- 건강 효능 표현(기력회복·면역 등)을 광고 문구로 제안하지 않는다 — 식품 광고 규제."].join("\n");
    },
    ctx: function (practice) {
      var a = A(); if (!a) return "[지금 앱 상태 — 광고 실습] 앱을 아직 못 읽었어요.";
      var L = ["[지금 앱 상태 — 광고 실습]", "- 보고 있는 화면: " + a.view() + " (run 오늘과 정보 흐름도 · story 진행 그림 · book 교과서 · learn 학습 전략)"];
      var t = a.lesson();
      if (t) {
        var b = t.book || {};
        L.push("- 지금 과: " + t.id + " 「" + nm(t) + "」 · " + t.week + "주차 · 상태 " + a.state(t.id) + " · 예상 " + (t.estimate || "?") + " · 담당 " + (t.owner || t.worker || "?"));
        L.push("- 볼트 노트: `3_Action/" + (t.archived ? "39_보관" : "32_태스크") + "/" + t.title + ".md`");
        // 실습에서는 현재 기준과 맥의 시각 있는 기록을 사용한다. 교재·과거 대답은 원본에서 따로 읽는다.
        if (practice === true) L.push("- 한눈에·더보기·퀴즈·지난 대화 요약은 이전 교재다. 설명을 요청받거나 근거가 필요하면 위 노트에서 해당 부분을 읽고 최근 정정과 대조한다.");
        if (practice !== true && b.glance) L.push("## 한눈에\n" + b.glance);
        if (practice !== true && (b.memo || []).length) L.push("## 외울 것\n" + b.memo.map(function (x) { return "- " + x; }).join("\n"));
        if (practice !== true && b.more) L.push("## 더보기\n" + b.more);
        if (practice !== true && (b.quiz || []).length) L.push("## 확인 문제\n" + b.quiz.map(function (q) { return "- Q. " + q.q + "\n  - A. " + q.a; }).join("\n"));
        L.push("## 완료 기준\n" + a.criteria(t).map(function (k) { return (k.done ? "- [x] " : "- [ ] ") + k.t; }).join("\n"));
        if (practice !== true && (t.log || []).length) L.push("## 최근 로그\n" + a.logs(t).join("\n"));
      } else {
        L.push("- 과 목록: " + a.lessons().map(function (x) { return x.id + " " + nm(x) + " [" + a.state(x.id) + "]"; }).join(" / "));
      }
      L.push("- 앱 저장소: ad.data/main (볼트에서 맥 동기화가 올림, 직접 쓰지 않는다) · taskwork/ad-<번호> (상태·체크·기록 → 맥이 노트에 넣음)");
      return L.join("\n");
    },
    tools: [
      { name: "ad_open", description: "광고 실습 앱의 교과서에서 과를 연다. lesson 은 과 번호(N1·C2 …)나 이름 일부, 「memo」면 외울 것 모음.",
        inputSchema: { type: "object", properties: { lesson: { type: "string" } }, required: ["lesson"] },
        execute: function (i) {
          var a = A(); if (!a) throw new Error("앱을 아직 못 읽었어요");
          if (String(i.lesson).toLowerCase() === "memo") { location.hash = "#book/memo"; return "외울 것 모음"; }
          var t = find(i.lesson); if (!t) throw new Error("「" + i.lesson + "」 과를 못 찾았어요");
          a.open(t.id); return t.id + " " + nm(t);
        } }
    ]
  };
})();
</script>
