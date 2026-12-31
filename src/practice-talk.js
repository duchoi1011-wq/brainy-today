/* 광고·강의 실습의 같이 하기 공통 규칙과 질문 카드 */
  // 작업한 기록과 완료 판정은 분리한다. 열람은 기록을 바꾸지 않는다.
  function practiceOverview(rows, media, key) {
    if (!rows.length || !rows.some(r => r.fact || r.done) && !WM.report(media)) return "";
    const left = rows.filter(r => !r.done);
    const report = WM.report(media);
    return '<section class="practice-overview"><h3>실습 흐름 · ' + (rows.length-left.length) + '/' + rows.length + ' 완료</h3><ol>' +
      rows.map((r,i) => '<li class="' + (r.done ? "finished" : "waiting") + '"><span aria-hidden="true">' + (r.done ? "✓" : i+1) +
        '</span><div><b>' + esc(r.title) + '</b> <small>' + (r.done ? "완료" : "남음") + '</small><p>' +
        esc(r.fact || (r.done ? "세부 기록 없음" : "진행 기록 없음")) + '</p></div></li>').join("") +
      '</ol><strong>' + (left.length ? "남은 단계 · " + left.length + "개" : "실습 기준 충족 · 결과를 점검해 보세요") + '</strong>' +
      (report ? WM.cards([report], "practice-review|" + key, 1) : "") +
      '<p class="small">' + (left.length ? "모자란 것과 할 것은 위 완료 기준에서 보고 바로 진행해요. " : "") + '복습은 대화의 「복습 문제 풀기」에서 확인해요.</p></section>';
  }
  var practiceChoiceRule = [
    "실습 진행 요청에는 허용된 일을 직접 수행하고, 각 단계의 실제 결과와 이유를 기록한다. 사용자의 선택·권한·승인이 필요한 일은 보류하고 독립적으로 할 수 있는 범위는 계속한다. 실제 결과, 미확인 사항, 배울 점은 결과 폴더 기록에 적고 대화에는 걸린 곳과 바로 갈 길(ways)을 남긴다. 점검·복습 요청에는 실행을 반복하지 않는다.",
    "실습 보고의 질문은 한 종류만 쓴다. 진행 중엔 복습을 자동으로 내지 않는다. 답이 있는 정보는 교과서와 결과를 확인해 서비스 이름과 함께 설명한다.",
    "업무 선택은 동욱이 결정해야 진행되는 것만 report.decide에 {kind:'work',q:질문,pick:[선택지]}로 쓴다. 승인 요청과 섞지 않는다.",
    "문제 요청은 report.quiz에 {q:문제,pick:[보기],answer:정답 보기와 동일한 문장,why:근거 한 줄}을 넣고 decide는 빈 배열로 둔다. 정확한 도구명을 교과서에서 확인해 정답 보기에 포함한다. 정답이 불확실하면 문제 대신 설명한다.",
    '실습을 진행한 답 · 복습 문제 · 업무 선택 · 검토할 파일이 있는 답에만 끝에 첫 줄 ```report, 다음 줄 JSON, 마지막 줄 ```를 쓴다. 단순 진행 보고 예시 {"say":"지금 상황 한 줄","ways":[{"go":"요청한 결과물을 완성하거나 문제를 해결할 방법","gain":"무엇이 풀리나"}],"decide":[]}. say 는 본문과 다른 한 줄(본문 되풀이 금지). 개념 · 「왜」「어디서」 같은 설명 질문의 답에는 report 를 붙이지 않고 자연스러운 설명으로 끝낸다. 답변을 요구하는 질문을 덧붙이지 않는다(바로 갈 길 ways 는 질문이 아니다). 「왜 안 돼?」 「안 됐어」처럼 막혔다는 말은 설명 질문이 아니다 — 직접 확인해 풀고 report.fix 를 넣는다.',
    "report는 유효한 JSON으로 쓴다. 별도의 choices 블록은 생략한다. 앞선 질문의 의미를 물으면 실제 문항과 보기를 대조한다. 어디서 하는지 물으면 확인한 서비스명과 화면 경로를 말한다. 누락이나 오류는 그대로 인정하고 바로잡는다. 이유를 지어내지 않는다.",
    "[우선순위] 설명 질문의 답 모양은 앞의 [설명하는 법]이 앱 상태 · 진행 규칙의 「짧게」보다 먼저다. 작업 · 퀴즈 · 결정 · 승인 블록 규칙은 그대로 지킨다."
  ].join("\n");

  function practicePrepareReport(report, options) {
    const decisions = Array.isArray(report.decide) ? report.decide.filter(d => d && typeof d.q === "string" && d.q.trim()) : [];
    // 예전 대화에서 업무 결정으로 저장한 지식 확인 문항도 복습으로 분류한다.
    const review = decisions.find(d => d.kind === "quiz" || !d.kind && /어느 서비스를 쓸까요|결제했는지 어디서 확인할까요|확인 문제|다음 중 .*정답|정답은/.test(d.q));
    const quiz = report.quiz && typeof report.quiz.q === "string" ? report.quiz : review;
    const attach = d => ({ ...d, pick: Array.isArray(d.pick) && d.pick.length ? d.pick : options });
    return TALK_WAYS.prepare({ ...report, quiz: quiz ? attach(quiz) : null, decide: decisions.filter(d => d !== review).map(attach) }, options);
  }

  function practiceHistory(text) {
    const { say, r } = WT.report(text);
    if (!r) return text;
    const questions = r.decide.map(d => ["업무 선택", d]);
    if (r.quiz) questions.push(["복습 문제", r.quiz]);
    const f = WT.fixOf(r);
    if (!questions.length && !f && WT.choices(text).length) return text;
    const ways = WT.choices(text).length ? [] : TALK_WAYS.of(r);
    return [say, r.say !== say && r.say, f && [(f.solved ? "풀린 것 · " : "막힌 것 · ") + f.stuck, f.cause && (f.sure ? "원인(확인함) · " : "원인(추정) · ") + f.cause, f.did && "이미 한 것 · " + f.did, f.you && "동욱이 할 것 · " + f.you, f.then && "그다음 · " + f.then].filter(Boolean).join("\n"), ways.length && "바로 갈 길 · " + ways.map((w, i) => (i + 1) + ") " + w.go).join(" "), r.next, r.quiz?.why && "채점 근거 · " + r.quiz.why, ...questions.map(([label, d]) => label + " · " + d.q + " / " + d.pick.join(" · "))].filter(Boolean).join("\n");
  }

  function practiceQuestionCard(r, options, last, say) {
    if (/`{3}approve/.test(say)) return "";
    const quiz = r && r.quiz;
    const decisions = r ? r.decide : [];
    // 마지막 답이 하는 중 말로 끝났고 고를 것 · 볼 것이 없으면 「답 끝남 · 결과 미확인」 안내(task-talk-rules.js — 강의 실습은 course.html 이 그 파일을 같이 넣어야 뜬다)
    const dangle = last && typeof TTR !== "undefined" && TTR.danglingParts && !quiz && !decisions.length && !options.length ? TTR.danglingParts(say, r, options) : "";
    if (dangle) return TTR.endNoteHtml(dangle);
    if (WT.fixOf(r) && !quiz && !decisions.length && !options.length) return "";   // 할 것은 맨 위 막힌 것 카드가 말한다
    if (r && !quiz && !decisions.length && !options.length && !r.review?.length && !/`{3}ask/.test(say))
      return "";   // 진행 보고 — 바로 갈 길은 work-talk.js cards 가 그린다
    if (!quiz && !decisions.length && options.length) return practiceQuestion({ q: "", pick: options }, "reply", last);
    return decisions.map(d => practiceQuestion(d, "work", last)).join("") + (quiz ? practiceQuestion(quiz, "quiz", last) : "");
  }

  function practiceQuestion(d, type, last) {
    const study = type === "quiz";
    const title = study ? "복습 문제" : type === "work" ? "업무 선택" : "답변 예시";
    const items = d.pick.filter(x => typeof x === "string" && x.trim()).slice(0, 6);
    const canGrade = study && items.includes(d.answer) && typeof d.why === "string" && d.why.trim();
    const hint = study ? (canGrade ? "보기 선택은 채점만 해요. 건너뛰어도 돼요." : "채점 정보가 없는 문제예요. 건너뛰어도 돼요.") : "고른 뒤 입력칸에서 확인하고 보내세요.";
    const buttons = items.map((item, index) => {
      const attr = study ? 'data-practice-answer="' + (item === d.answer) + '"' : 'data-wt-fill="' + esc((d.q ? d.q + " — " : "") + item) + '"';
      const label = (study ? String.fromCharCode(65 + index) + ". " : "") + item;
      return (study ? canGrade : last) ? '<button class="wt-pick" type="button" ' + attr + '>' + esc(label) + '</button>' : '<span>' + esc(label) + '</span>';
    }).join("");
    return '<section class="practice-question ' + type + '" aria-label="' + title + '"><strong>' + title + '</strong>' +
      (d.q ? '<p>' + esc(d.q) + '</p>' : '') + (last ? '<small>' + hint + '</small>' : '') +
      '<div class="wt-cho">' + buttons + (last && !study ? '<button type="button" class="wt-pick wt-own" data-wt-write>직접 쓰기</button>' : '') + '</div>' +
      (canGrade ? '<div role="status"></div><p hidden class="practice-why">' + esc(d.why) + '</p>' : '') + '</section>';
  }

  document.addEventListener("click", function (event) {
    const button = event.target.closest("[data-practice-answer]");
    if (!button) return;
    const card = button.closest(".practice-question");
    const correct = button.dataset.practiceAnswer === "true";
    card.querySelector('[role="status"]').textContent = correct ? "정답이에요." : "다시 골라 보세요.";
    card.querySelector(".practice-why").hidden = !correct;
  });

  const practiceTalk = { questionCard: practiceQuestionCard, history: practiceHistory, choiceRule: practiceChoiceRule };
