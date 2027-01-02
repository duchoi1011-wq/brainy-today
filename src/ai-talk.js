  /* ── AI 실습 작업실 대화 (ai.html 안에 끼운다 · 2027-01-02) — 공통 대화 칸 WT 에 주는 값만 여기 둔다.
     · 대화는 ai.talk/<과>, 만든 것은 과마다 정해진 결과 폴더(t.folder — 맥이 정해서 보낸다. 미리보기 수집도 같은 자리).
     · 이 앱은 동욱이 직접 해 보며 배우는 자리다 — 단추는 입력칸에 채우기만 하고 저절로 보내지 않는다. */
  let TALKS = {}, MEDIA = {};
  const talkOf = id => WT.cur() === id && WT.turns().length ? { turns: WT.turns() } : TALKS[id] || null;   // 이 화면에서 쓰는 대화는 이 화면 것이 더 새것
  const talkState = id => (WT.live() || {})[id] ? "run" : WT.state(talkOf(id), TTR.wait).k;
  const mediaOf = t => MEDIA[t.id] || [];
  const money = t => (t.skills || []).includes("biz-settlement");   // 사업 숫자를 다루는 과 — 실제 금액을 남기지 않는다

  /* 입력칸에 채울 말 — 노트에 적힌 부탁 말이 있으면 그대로, 없는 스킬 과는 완료 기준 줄에서 그 스킬을 쓰는 단계를 옮긴다 */
  function fillText(t) {
    if ((t.prompts || []).length) return t.prompts[0];
    const k = (t.crit || []).find(k => (t.skills || []).some(s => k.t.includes(s)));
    return k ? "이 단계를 같이 해 줘. " + critText(k).replace(" — ", ": ") + ". 먼저 내가 준비할 것을 물어봐 줘." : startText(t);
  }
  function startText(t) {
    const k = nextCrit(t);
    return "‘" + name(t) + "’ 실습을 " + (critCount(t).n ? "이어서 할게" : "시작할게") + "." + (k ? " 이번 단계는 ‘" + critText(k).split(" — ")[0] + "’야." : "") + " 내가 먼저 해 볼 것을 하나만 알려 줘.";
  }

  function aiRules(t) {
    const skills = (t.skills || []).map(s => "「" + s + "」").join(" · ");
    return ["[AI 실습 — 같이 하기 칸] 동욱은 지금 AI 실습 앱의 「" + name(t) + "」 과 작업실에서 너와 실습하고 있다(폰일 수 있음). AI와 스킬을 직접 써 보며 배우고, 실제 일에 옮기는 것이 목적이다.",
      "- 한국어 해요체로 짧고 쉽게. 어려운 말은 처음 나올 때 괄호로 뜻을 붙인다. 개념과 「왜」 질문은 아래 [설명하는 법]대로 충분히 설명한다.",
      ER.mediaNote(mediaOf(t)), ER.RULE,
      "- 과 노트: 볼트 `3_Action/" + (t.archived ? "39_보관" : "32_태스크") + "/" + t.title + ".md`. 시작하기 전에 이 노트와 결과 폴더를 읽는다.",
      "- 흐름: " + (PLAN.steps || []).map(s => s.name).join(" → ") + ". 완료 기준: " + JSON.stringify((t.crit || []).map(k => ({ 번호: k.box, 기준: k.t, 완료: k.skip ? "넘김" : critDone(t, k) }))),
      skills ? "- 이 과에서 익힐 스킬: " + skills + ". 실제로 그 스킬을 읽고 쓴다. 쓰지 않았으면 썼다고 말하지 않는다. 비교하기에서는 스킬 없이 한 것과 스킬로 한 것을 나란히 보여 준다." : "",
      money(t) ? "- [돈 정보] 실제 매출·비용·이익 금액을 대화 답과 결과 폴더의 어떤 파일에도 쓰지 않는다. 자료가 있는 자리, 빠진 항목, 계산 순서, 비율이 커졌는지 작아졌는지만 말한다. 예시가 필요하면 꾸민 숫자라고 밝힌다." : "",
      "- 이 과의 결과 폴더: 볼트 「" + t.folder + "/」 (없으면 만든다). 실습하며 만든 것은 이 폴더에 파일로 저장한다. 파일 이름은 사람이 알아보게 쓴다. 이미 있는 파일은 지우거나 덮어쓰지 않는다.",
      (t.cells || []).length ? "- 먼저 만들어 둔 결과(읽기만): " + t.cells.map(c => "볼트 「4_Outputs/강의 실습 앱/결과/" + c + "/」").join(" · ") + ". 시작할 때 이 보고서와 진행.md를 읽는다." : "",
      "- 단계를 하나 끝낼 때마다 이 폴더의 「진행.md」 맨 위에 한 줄을 더한다: 시각 · 한 단계 · 누가 무엇을 했나 · 확인한 결과 · 다음 단계.",
      "- 과를 끝낼 때(또는 동욱이 「보고서」라고 하면) 같은 폴더에 「보고서.md」를 쓴다: 직접 한 일 · 만든 것 · 완료 기준 대조(충족 근거 / 미충족 / 확인 불가) · 배운 것 한 줄 · 실제 일에 쓸 한 가지.",
      "- 발송 · 게시 · 결제 · 삭제, 스킬을 새로 만들거나 고치는 일은 하지 말고 답 맨 끝에 승인 블록을 넣고 멈춘다. 모양: 첫 줄 ```approve · 둘째 줄 「제목: 무엇을 하나」 · 다음 줄부터 한 줄에 하나 「항목 · 지금 · 바꿀 값 · 이유」 · 끝 줄 ```. 실습을 진행하자는 말은 이 승인이 아니다."
    ].concat(TTR.FLOW, TTR.openLines(WT.turns(), TTR.wait)).filter(Boolean).join("\n");
  }
  /* 맨 뒤에 붙는 규칙 — 공통 실습 규칙은 「Brainy가 직접 진행」이라, 이 앱에서는 아래 줄이 앞선다 */
  const AI_LEARN = ["[AI 실습 우선 규칙 — 위 진행 규칙과 다르면 이것이 먼저다]",
    "1. 먼저 동욱이 해 보거나 답하게 한다. 동욱의 답이 오기 전에 완성본이나 정답을 내지 않는다. 막혔다고 하면 도움말을 하나씩 준다.",
    "2. 한 번에 한 단계만 한다. 한 답에는 할 일 하나만 부탁하고 멈춘다.",
    "3. 동욱이 실제로 하지 않은 단계는 끝났다고 하지 않는다. 완료 기준은 네가 체크하지 않는다. 확인한 근거를 말하고 동욱이 오른쪽 진행 칸에서 누르게 한다.",
    "4. 마지막에는 이번 주 실제 업무에 쓸 한 가지를 동욱이 정하게 하고 결과 폴더 보고서에 적는다.",
    "5. 발송 · 게시 · 결제 · 스킬 신설이나 변경은 따로 승인을 받는다."].join("\n");

  function aiCfg(t) {
    const fill = (label, text) => [label, text, "", false];   // 네 번째 값 false — 채우기만, 보내지 않음
    return { ...practiceTalk, choiceRule: practiceTalk.choiceRule + "\n" + AI_LEARN, cls: "panel", title: name(t), who: () => "Brainy", sideName: "진행", steps: false, wait: TTR.wait,
      rules: () => aiRules(t),
      head: () => { const c = critCount(t);
        return '<span class="wt-k">' + t.week + "주 · " + esc(track(t).name) + '</span><b class="wt-t">' + esc(name(t)) + "</b>" + (c.N ? '<span class="wt-n">완료 기준 ' + c.n + "/" + c.N + "</span>" : "") +
          practiceT3({ app: "ai", id: t.id, title: name(t), source: t.title, path: t.folder, hash: "#book/" + t.id, status: stateOf(t.id),
            note: money(t) ? "실제 매출·비용·이익 금액은 대화 답과 결과 폴더 어디에도 쓰지 마. 자료가 있는 자리, 빠진 항목, 계산 순서만 말해 줘." : "" }); },
      prog: () => progHtml(t),
      book: () => bookHtml(t, "room"),
      deco: (text, last) => TTR.approve(text, last, { ...TTR.BTN.pw, rich: s => ER.block(s, { media: mediaOf(t) }) }) || (text ? ER.block(text, { media: mediaOf(t) }) : null),
      folder: t.folder + "/", reportHint: "과를 끝내면 보고서가 여기 생겨요",
      expect: () => { const k = nextCrit(t); return k ? critText(k).split(" — ")[0] : "보고서"; },
      chips: () => [fill(critCount(t).n ? "이어서 하기" : "시작하는 말", startText(t))].concat((t.skills || []).length || (t.prompts || []).length ? [fill("부탁 말 예시", fillText(t))] : [],
        [fill("복습 문제", "‘" + name(t) + "’ 복습 문제를 하나만 내 줘. 답은 내가 말한 뒤에 알려 줘."), fill("어디까지 했지?", "이 과를 어디까지 했고 무엇이 남았는지 세 줄로 알려 줘.")], nextCrit(t) ? [] : [fill("보고서", "이 과 보고서를 써 줘. 실제 일에 쓸 한 가지도 같이 정하자.")]),
      made: () => mediaOf(t),
      hello: '<p><b>이 과는 내가 먼저 해 보고, Brainy와 비교해요.</b></p>' + ((t.skills || []).length ? "" : "<p>아래 말을 입력칸에 넣고, 내 상황에 맞게 고쳐서 보내세요.</p>") + promptBox(t) ,
      foot: "단추는 입력칸에 채우기만 해요 · 체크는 진행 칸에서 내가 눌러요" };
  }

  /* 부탁 말 상자 — 스킬 이름과 예시. 등록 전이면 단추를 잠근다 */
  function promptBox(t) {
    const text = (t.skills || []).length || (t.prompts || []).length ? fillText(t) : startText(t), own = !(t.prompts || []).length;
    return '<div class="ask-box">' + ((t.skills || []).length ? '<p class="k">쓸 스킬</p><p class="sk">' + t.skills.map(s => "<b>" + esc(ORGDEPT.SKN[s] || s) + "</b>" + (ORGDEPT.SKN[s] ? " <span>" + esc(s) + "</span>" : "")).join("<br>") + "</p>" : "") +
      '<p class="k">' + (own ? "시작하는 말" : "부탁 말 예시") + '</p><blockquote>' + esc(text) + "</blockquote>" +
      (money(t) ? '<p class="small">실제 금액은 대화에도 결과 파일에도 적지 않아요.</p>' : "") +
      '<button type="button" class="btn primary" data-aifill="' + esc(t.id) + '"' + (t.exists ? "" : " disabled") + ">Brainy에 채우기</button>" +
      (t.exists ? '<p class="small muted">입력칸에 넣기만 해요. 읽어 보고 직접 보내세요.</p>' : '<p class="small muted">태스크로 등록하면 쓸 수 있어요.</p>') + "</div>";
  }
  function fillGo(id, text) {
    location.hash = "#book/" + id;
    setTimeout(() => { WT.fill(id, text, { send: false, append: true }); WT.mount(); }, 60);
  }
