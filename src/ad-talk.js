  /* ---------- 같이 하기 · 진행·결과 — 광고 실습 (2026-12-05 동욱 「내 모든 강의 실습, 광고 실습 앱도 이렇게 만들어. 직접 내가 자료들을 보고 확인하고
     어떤 부분들이 되어가는 지 확인하고 되어가는 과정을 볼수있는 이 방식대로 … 내가 하고 있는 상황을 직관적으로 보고 보고서나 결과들을 확인할수 있도록」)
     콘텐츠 관제·강의 실습과 같은 공통 부품(work-talk.js · work-media.js). ad.html 의 함수 안에 끼워져 taskBy·name·critDone 을 같이 쓴다.
     · 과마다 결과 폴더 하나: 볼트 4_Outputs/광고 실습 앱/결과/<과 번호> <과 이름>/ — Brainy 가 만든 표·초안·캡처와 끝낼 때의 보고서.md.
       맥(practice_media.py)이 3초마다 미리보기를 ad.data/media 로 올린다(열쇠 = 과 번호) → 교과서 과 「진행·결과」와 대화 칸 답 아래에 뜬다.
     · 대화 칸은 교과서 과 화면 본문에 하나(ad.talk/<과 번호>). ▶ Brainy 진행(실행 화면·교과서)은 그 과를 열고 그 칸에서 바로 보낸다. ---------- */
  var ADM = {};   // ad.data/media works — 과 번호 → 미리보기 목록
  function adDir(t) { return t.id + " " + WT.dirName(name(t)); }
  function adPath(t) { return "4_Outputs/광고 실습 앱/결과/" + adDir(t); }
  function adMedia(t) { return ADM[t.id] || []; }
  function adReport(L) { return L.filter(function (i) { return i.k === "md" && /보고서/.test(i.p); }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); })[0] || null; }
  function adToast(m) {
    var e = $("ad-toast");
    if (!e) { e = document.createElement("div"); e.id = "ad-toast"; e.setAttribute("role", "status"); document.body.appendChild(e); }
    e.textContent = m; e.hidden = false; clearTimeout(adToast.t); adToast.t = setTimeout(function () { e.hidden = true; }, 5000);
  }
  WT.setup({ coll: "ad.talk", toast: adToast, prepareReport: adPrepareReport }); TV.setup({ toast: adToast });   // 체화 단어장으로 보내기도 같은 알림
  var adChoiceRule = [
    "실습 보고의 질문은 한 종류만 쓴다. 진행 중엔 복습을 자동으로 내지 않는다. 답이 있는 정보는 교과서와 결과를 확인해 서비스 이름과 함께 설명한다.",
    "업무 선택은 동욱이 결정해야 진행되는 것만 report.decide에 {kind:'work',q:질문,pick:[선택지]}로 쓴다. 승인 요청과 섞지 않는다.",
    "문제 요청은 report.quiz에 {q:문제,pick:[보기],answer:정답 보기와 동일한 문장,why:근거 한 줄}을 넣고 decide는 빈 배열로 둔다. 정확한 도구명을 교과서에서 확인해 정답 보기에 포함한다. 정답이 불확실하면 문제 대신 설명한다.",
    "report는 유효한 JSON으로 쓴다. 별도의 choices 블록은 생략한다. 앞선 질문의 의미를 물으면 실제 문항과 보기를 대조한다. 이유를 지어내지 않는다."
  ].join("\n");

  function adPrepareReport(report, options) {
    const decisions = Array.isArray(report.decide) ? report.decide.filter(d => d && typeof d.q === "string" && d.q.trim()) : [];
    // 예전 대화에서 업무 결정으로 저장한 지식 확인 문항도 복습으로 분류한다.
    const review = decisions.find(d => !d.kind && /어느 서비스를 쓸까요|결제했는지 어디서 확인할까요|확인 문제|다음 중|정답은/.test(d.q));
    const quiz = report.quiz && typeof report.quiz.q === "string" ? report.quiz : review;
    const attach = d => ({ ...d, pick: Array.isArray(d.pick) && d.pick.length ? d.pick : options });
    return { ...report, quiz: quiz ? attach(quiz) : null, decide: decisions.filter(d => d !== review).map(attach) };
  }

  function adHistory(text) {
    const { say, r } = WT.report(text);
    if (!r) return text;
    const questions = r.decide.map(d => ["업무 선택", d]);
    if (r.quiz) questions.push(["복습 문제", r.quiz]);
    if (!questions.length && WT.choices(text).length) return text;
    return [say || r.say, r.next, ...questions.map(([label, d]) => label + " · " + d.q + " / " + d.pick.join(" · "))].filter(Boolean).join("\n");
  }

  function adQuestionCard(r, options, last, say) {
    if (adWait(say)) return "";
    const quiz = r && r.quiz;
    const decisions = r ? r.decide : [];
    if (!quiz && !decisions.length && options.length) return adQuestion({ q: "", pick: options }, "reply", last);
    return decisions.map(d => adQuestion(d, "work", last)).join("") + (quiz ? adQuestion(quiz, "quiz", last) : "");
  }

  function adQuestion(d, type, last) {
    const study = type === "quiz";
    const title = study ? "복습 문제" : type === "work" ? "업무 선택" : "답변 예시";
    const items = d.pick.filter(x => typeof x === "string" && x.trim()).slice(0, 6);
    const canGrade = study && items.includes(d.answer) && typeof d.why === "string" && d.why.trim();
    const hint = study ? "건너뛰어도 실습을 계속할 수 있어요." : "고른 뒤 입력칸에서 확인하고 보내세요.";
    const buttons = items.map((item, index) => {
      const attr = study ? 'data-ad-answer="' + (item === d.answer) + '"' : 'data-wt-fill="' + esc((d.q ? d.q + " — " : "") + item) + '"';
      const label = (study ? String.fromCharCode(65 + index) + ". " : "") + item;
      return (study ? canGrade : last) ? '<button class="wt-pick" type="button" ' + attr + '>' + esc(label) + '</button>' : '<span>' + esc(label) + '</span>';
    }).join("");
    return '<section class="ad-question ' + type + '" aria-label="' + title + '"><strong>' + title + '</strong>' +
      (d.q ? '<p>' + esc(d.q) + '</p>' : '') + (last ? '<small>' + hint + '</small>' : '') +
      '<div class="wt-cho">' + buttons + (last && !study ? '<button type="button" class="wt-pick wt-own" data-wt-write>직접 쓰기</button>' : '') + '</div>' +
      (canGrade ? '<div role="status"></div><p hidden class="ad-why">' + esc(d.why) + '</p>' : '') + '</section>';
  }

  document.addEventListener("click", function (event) {
    const button = event.target.closest("[data-ad-answer]");
    if (!button) return;
    const card = button.closest(".ad-question");
    const correct = button.dataset.adAnswer === "true";
    card.querySelector('[role="status"]').textContent = correct ? "정답이에요." : "다시 골라 보세요.";
    card.querySelector(".ad-why").hidden = !correct;
  });

  function sayRun(t) { return t.id + " 진행 · " + name(t) + " — 따라 하기 1단계부터 해 줘"; }
  /* 일을 그 과로 — 교과서 그 과를 열고, 그 과 대화 칸에 말을 넣어 보낸다 */
  function adGo(id, text) {
    var t = taskBy(id); if (!t) return;
    askId = t.id;
    if (view() === "book" && ui.lesson === t.id) { WT.fill(t.id, text, { send: true }); return; }
    location.hash = "#book/" + t.id;   // 과를 먼저 보이게 한 뒤 채운다 — 숨은 화면에서 보내면 칸으로 내려가지 못한다
    setTimeout(function () { WT.fill(t.id, text, { send: true }); WT.mount(); }, 60);
  }
  function adRules(t) {
    var H = window.BRAINY_HOOK || {};
    return ["[광고 실습 — 같이 하기 칸] 동욱은 지금 광고 실습 앱 교과서 「" + t.id + " " + name(t) + "」 과 화면 본문에 있는 대화 칸에서 너와 실습하고 있다(폰일 수 있음). 이 칸이 일하는 자리다 (2026-12-05 동욱 「너가 하게 한다고 그걸 될때까지 보는 걸로만 그치지 않고 내가 하고 있는 상황을 직관적으로 보고 보고서나 결과들을 확인할수 있도록」).",
      "- 한국어 해요체로 첫 줄에 답을 쓴다. 비교는 짧은 마크다운 표, 순서는 번호·화살표, 용어는 쉬운 말 한 줄과 예로 보여 준다. HTML 대신 표와 목록을 쓴다.",
      "- 광고 계정(입찰 · 예산 · 켜기/끄기 · 키워드 · 문구)을 바꾸기 전에는 바꾸지 말고, 답 맨 끝에 승인 블록을 넣고 멈춘다 — 앱이 노란 승인 카드(승인 · 고쳐 줘 · 하지 마)로 그린다. 모양: 첫 줄 ```approve · 둘째 줄 「제목: 무엇을 바꾸나」 · 다음 줄부터 한 줄에 하나 「항목 · 지금 · 바꿀 값 · 이유」 · 끝 줄 ```. 동욱이 「승인」이라고 답한 줄만 바꾸고, 바꾼 뒤 무엇이 바뀌었는지 한 줄씩 알린다.",
      "- 이 과의 결과 폴더: 볼트 「" + adPath(t) + "/」 (없으면 만든다). 실습하며 만든 것(데이터 표·계산·초안·캡처)은 하나도 빠짐없이 이 폴더에 파일로 저장한다 — 동욱이 이 과 화면 「진행·결과」와 이 대화 칸 답 아래에서 몇 초 안에 미리보기로 본다. 파일 이름은 사람이 알아보게(예: 「1 키워드 성과 표.md」).",
      "- 단계를 하나 끝낼 때마다 이 폴더의 「진행.md」 맨 위에 한 줄을 더한다: 시각 · 한 단계 · 만든 파일 이름 · 다음 단계.",
      "- 결과 폴더 과정.md에 작업한 페이지·결과·캡처 파일을 연결한다. 계획과 완료를 구분한다. 검증했다는 답이나 사용자의 짧은 확인만으로 완료를 쓰지 않는다.",
      "- 완료 기준 원문과 번호(box, 0부터): " + JSON.stringify((t.crit || []).map(function (k) { return { box: k.box, criterion: k.t }; })),
      "- 과정.md 형식: JSON 코드 블록으로 version:1, lesson:과 ID, steps:[{title,status,page,time,result,files:[파일명]}], checks:[{id:고유 영문 ID,box:번호,criterion:원문,verified:true,file:근거 파일명,result:검증한 결과}]. 기존 단계와 검증 ID는 보존한다. 확인 가능한 결과가 있는 기준만 checks에 넣는다.",
      "- 과를 끝낼 때(또는 동욱이 「보고서」라고 하면) 같은 폴더에 「보고서.md」를 쓴다: 한 일 · 만든 것(파일 이름) · 완료 기준 대조(충족 근거 / 미충족 / 확인 불가) · 바꾼 광고 설정(승인받은 줄만) · 확인 질문과 동욱의 답 · 배운 것 한 줄 · 다음 과.",
      "- 하는 동안의 동작(읽기 · 쓰기 · 실행 · 스킬)은 앱이 「지금 하는 것」으로 저절로 보인다. 답은 줄글로 쓰지 않는다 — 글은 한두 줄만 쓰고, 맨 끝에 보고 블록을 꼭 붙인다(승인 블록이 있으면 그 앞에). 앱이 카드(한 일 · 검토할 것 · 다음 · 내가 정할 것)로 그리고, 정할 것·검토할 것은 첫 화면 「내 차례」에 올린다:",
      "```report",
      '{"say":"무엇을 했는지 한 줄","done":[{"part":"단계 이름","what":"한 일 짧게","files":["1 키워드 성과 표.md"]}],"review":[{"file":"1 키워드 성과 표.md","look":"동욱이 이 파일에서 볼 것 한 줄"}],"next":"다음 한 걸음 한 줄","decide":[{"q":"동욱이 정할 것","pick":["고를 것 1","고를 것 2"]}]}',
      "```",
      "  · files·file 은 이 과 결과 폴더 안 파일 이름. 없는 칸은 빈 배열·빈 글. 묻기만 한 말에 답할 때도 블록을 붙인다(done 은 비움). 동욱이 골라야 다음으로 갈 수 있으면 decide 에 꼭 넣는다 — 글 속 질문만으로 두지 않는다.",
      H.work ? H.work() : "", H.ctx ? H.ctx() : ""].filter(Boolean).join("\n");
  }
  function adCfg(t) {
    return { cls: "panel", title: t.id + " " + name(t), who: function () { return "Brainy"; }, rules: function () { askId = t.id; return adRules(t); },
      head: function () {
        var c = adCrit(t), st = stateOf(t.id);
        return '<span class="wt-k">' + esc(t.id) + " · " + t.week + '주차</span><b class="wt-t">' + esc(name(t)) + '</b><span class="pill' + (st === "완료" ? " done" : "") + '">' + esc(st) + (statePending(t.id) ? " · 넣는 중" : "") + "</span>" +
          (c.N ? '<span class="wt-n">완료 기준 ' + c.n + "/" + c.N + "</span>" : "");   // 지금 상태 알약(● 하는 중 · ✋ 내 차례 · ■ 멈춤)은 공용 WT 가 붙인다
      },
      questionCard: adQuestionCard, history: adHistory, choiceRule: adChoiceRule,
      deco: adDeco, wait: adWait, expect: function () { return adExpect(t); }, tool: adToolName,
      prog: function () { return adSw("prog") + adMapButton(t) + adTodo(t); },   // 넓은 화면 오른쪽 위 [진행 | 교과서] (ad.html adSw · 2026-12-05 설계 2차)
      folder: adPath(t) + "/", reportHint: "과를 끝내면 여기 생겨요 — 「보고서 써 줘」",
      chips: function () {
        var done = stateOf(t.id) === "완료";
        return (done ? [] : [["▶ 진행", sayRun(t), "", true], ["다음 단계", "다음 단계 해 줘.", "", true]]).concat([
          ["지금 어디까지?", "이 과 지금 어디까지 왔고 무엇이 남았는지 3줄로 알려 줘.", "", false],
          ["보고서 써 줘", "지금까지 한 것으로 「" + t.id + " " + name(t) + "」 보고서를 결과 폴더에 써 줘.", "", !!done],
          ["더 쉽게 설명", "(" + t.id + " " + name(t) + ") 이 과를 더 쉽게 설명해 줘", "", true],
          ["복습 문제 풀기", "(" + t.id + " " + name(t) + ") 복습 문제 하나 내 줘. 채점용 정답과 근거는 quiz 안에만 넣어 줘.", "", true]]);
      },
      made: function () { return adMedia(t); },
      hello: "<p><b>이 과를 여기서 Brainy와 같이 해요.</b></p><p>▶ 진행을 누르면 맥의 Brainy가 따라 하기를 한 단계씩 직접 하고, 완료 기준 체크·상태와 지금 단계는 오른쪽 「진행」(폰은 진행 탭), 교과서 내용은 오른쪽 「교과서」(폰은 교과서 탭), 만든 표·초안은 「만든 것」과 답 아래에 바로 떠요. 광고 계정은 노란 승인 카드에서 「승인」을 누른 것만 바꿔요.</p>",
      foot: "완료 기준 체크·상태는 오른쪽 「진행」, 한눈에·외울 것·확인 문제는 오른쪽 「교과서」에서 봐요(폰은 위 탭). 앱이 이상하면 위 ✦ Brainy 창(고치기 전용)에 말해요." };
  }
  /* 작업실 위 상태 줄 · 오른쪽 진행 막대 (시안 A — 2026-12-05 동욱 컨펌). 체크·상태가 바뀌면 WT.paint 가 다시 그린다 */
  function adCrit(t) { var K = t.crit || []; return { n: K.filter(function (k) { return critDone(t.id, k); }).length, N: K.length }; }
  function adProg() { WT.paint(); }
  /* 오른쪽 「진행」 — 완료 기준을 할 일 목록으로(✓ 끝 · 굵게 = 다음 · 누르면 볼트 노트에 체크) + 상태. 누름은 ad.html 의 data-crit · stateseg 처리 그대로 */
  function adTodo(t) {
    var proof = adProof(t, adTrace(t));
    var c = adCrit(t), off = canWrite(t) ? "" : " disabled", nx = firstOpenCrit(t);
    var rows = (t.crit || []).map(function (k) {
      var d = critDone(t.id, k);
      var automatic = d && proof.some(function (p) { return p.box === k.box; });
      return '<button type="button" data-crit="' + esc(t.id) + '" data-box="' + k.box + '" aria-pressed="' + d + '" class="' + (critPending(t.id, k) ? "pend" : "") + (k === nx ? " now" : "") + '"' + off + '><span class="box" aria-hidden="true">' + (d ? "✓" : "") + '</span><span class="ct">' + md(k.t) + (automatic ? '<small class="muted"> · 근거 확인</small>' : "") + "</span></button>";
    }).join("");
    return '<div class="ad-todo" data-row="' + esc(t.id) + '"><h3>완료 기준 ' + c.n + "/" + (c.N || 0) + ' <span class="pill pend" data-pend="' + esc(t.id) + '" hidden>볼트에 넣는 중</span></h3>' +
      (c.N ? '<div class="meter" role="img" aria-label="완료 기준 ' + c.N + "개 중 " + c.n + '개"><i style="width:' + Math.round(c.n / c.N * 100) + '%"></i></div>' : "") +
      (t.exists ? "" : '<p class="small warn">볼트에 「' + esc(t.title) + '」 노트가 없어 체크할 수 없어요.</p>') +
      (rows ? '<div class="crit" role="group" aria-label="' + esc(t.id) + ' 완료 기준 — 누르면 볼트 노트에 체크">' + rows + "</div>" : '<p class="small muted">노트에 완료 기준 칸이 없어요.</p>') +
      '<div class="lstate"><span class="small muted">상태</span>' + stateSeg(t) + "</div></div>";
  }
  function adRich(text) { return '<div class="ad-rich">' + mdBlock(text) + '</div>'; }
  /* 승인 카드 — Brainy 답 끝의 ```approve 블록을 노란 카드로 (UI·UX 기준 §3 되돌릴 수 없는 동작). 마지막 답일 때만 단추 */
  var APV = /```approve\s*\n([\s\S]*?)\n?```/;
  function adWait(text) { return APV.test(text || ""); }   // 이 답이 승인 카드를 기다리나 — WT.state 가 「✋ 내 차례」로
  function adDeco(text, last) {
    var m = APV.exec(text);
    if (!m) return text ? adRich(text) : null;
    var title = "", rows = [];
    m[1].split("\n").forEach(function (ln) {
      ln = ln.trim(); if (!ln) return;
      var tm = /^제목\s*[:：]\s*(.+)$/.exec(ln); if (tm) { title = tm[1]; return; }
      var p = ln.replace(/^[•\-]\s*/, "").split(/\s+·\s+/); rows.push(p);
    });
    var card = '<div class="ad-ok" role="group" aria-label="승인 요청"><p class="h">⚠ 승인이 필요해요' + (title ? " · " + esc(title) : "") + "</p>" +
      rows.map(function (p) {
        return '<div class="r"><b>' + esc(p[0] || "") + "</b>" + (p.length > 2 ? '<span class="ch">' + esc(p[1]) + " → <b>" + esc(p[2]) + "</b></span>" : p[1] ? "<span>" + esc(p[1]) + "</span>" : "") + (p[3] ? '<span class="why">' + esc(p.slice(3).join(" · ")) + "</span>" : "") + "</div>";
      }).join("") +
      (last ? '<div class="b"><button type="button" class="btn primary" data-wt-fill="승인 — 위 표대로 바꿔 줘" data-wt-send="1">승인</button><button type="button" class="btn" data-wt-fill="고쳐 줘 — ">고쳐 줘</button><button type="button" class="btn" data-wt-fill="하지 마 — 바꾸지 말고 다음 단계로 가 줘" data-wt-send="1">하지 마</button></div>'
        : '<p class="done">이 요청에는 답했어요 — 아래 대화를 보세요.</p>') + "</div>";
    var before = text.slice(0, m.index).trim(), after = text.slice(m.index + m[0].length).trim();
    return (before ? adRich(before) : "") + card + (after ? adRich(after) : "");
  }
  /* 실행 화면 과 줄 밑 — 그 과에서 만든 것 몇 개 */
  function adPeek(t) {
    var L = adMedia(t).filter(function (i) { return !WM.isLog(i); }).slice().reverse(); if (!L.length) return "";
    return '<p class="small" style="margin:10px 0 6px"><b>만든 것 · ' + L.length + "</b>" + (WM.report(L) ? ' <span class="muted">· 보고서 있음</span>' : "") + ' · <a href="#book/' + esc(t.id) + '">과 작업실에서 보기</a></p>' + WM.cards(L, "adn|" + t.id, 3);
  }
  function adPeeks() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-peek]"), function (el) {
      var t = taskBy(el.getAttribute("data-peek")), h = t ? adPeek(t) : "";
      if (el._h !== h) { el.innerHTML = h; el._h = h; }
    });
  }

  /* ---------- 실행(오늘) 첫 화면 — ✋ 내 차례 · ● 지금 하는 것 · 맡긴 것 · 쓰는 스킬·도구 (2026-12-05 동욱 「광고 실습 앱이나 이제 학습실 실외도 이 방향 똑같이 따라 가서
     만들어 최대한 내가 뭘 하고 있는지 직접 진행 중을 확인하고 컨펌 할 내용들을 너와 대화하면서 진행 하는 이 모든 방식이 … 보여줘야돼」 · 광고 실습 검증 지침 §0).
     모든 과의 대화(ad.talk/<과 번호>)를 읽어 WT.state 로 상태를 낸다. 「봤어요」는 ad.talk/_seen 한 문서(과 번호 → 본 시각) — 다른 기기에서도 같다. ---------- */
  var TALKS = {}, SEENS = {};
  function adTalk(id) { return WT.cur() === id && WT.turns().length ? { turns: WT.turns() } : TALKS[id] || null; }   // 이 화면에서 쓰는 칸은 이 화면 것이 더 새것
  function adClip(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function adPlain(s) { return String(s || "").replace(/\*\*|`/g, ""); }
  function adExpect(t) {   // 「끝나면 무엇이 나오나」 — 다음 완료 기준과 결과 폴더
    var k = firstOpenCrit(t), v = adTalk(t.id), me = ((v && v.turns) || []).filter(function (y) { return y.role === "user"; }).pop();
    if (me && !/진행|다음 단계|해 ?줘|만들|보고서|이어서|승인/.test(me.content || "") || me && /읽기만|만들지 말|설명|\?$/.test(String(me.content || "").trim()))   // 질문 — 파일이 생긴다고 약속하지 않는다
      return "질문이라 답만 와요 — 결과 폴더에 새 파일은 안 생겨요";
    return k ? "완료 기준 「" + adClip(adPlain(k.t), 48) + "」을 채울 표·초안이 결과 폴더에 생기고, 답 끝에 한 일 · 볼 것 · 정할 것 카드가 와요"
      : "완료 기준을 다 채웠어요 — 결과 폴더에 「보고서」가 생겨요";
  }
  function adTools() { return (PLAN && PLAN.tools) || []; }
  function adToolOf(key) { return adTools().filter(function (tl) { return (tl.match || []).some(function (m) { try { return new RegExp(m, "i").test(key); } catch (e) { return false; } }); }); }
  function adToolName(w) { var L = adToolOf("도구 " + w).filter(function (tl) { return tl.id !== "brainy"; }); return L.length ? L[0].name : ""; }
  function adSt(t) { return WT.state(adTalk(t.id), adWait); }
  function adOpenTalk(id) { location.hash = "#book/" + id; setTimeout(function () { WT.fill(id, "", { view: true }); WT.mount(); }, 60); }
  function adFill(id, text) { location.hash = "#book/" + id; setTimeout(function () { WT.fill(id, text, { send: false }); WT.mount(); }, 60); }
  function adSeen(id) { if (!DB) return; SEENS[id] = new Date().toISOString(); DB.doc("ad.talk/_seen").set(JSON.parse(JSON.stringify(SEENS))).catch(function () { adToast("「봤어요」를 저장하지 못했어요 — 인터넷을 봐 주세요."); }); adBoard(); }
  function adFind(t, f) { var L = adMedia(t), n = String(f || "").split("/").pop(); return L.filter(function (m) { return String(m.p).split("/").pop() === n; })[0] || null; }
  var PILL = { run: ["● 하는 중", "run"], mine: ["✋ 내 결정 기다림", "mine"], done: ["✓ 끝남", "done"], stop: ["■ 멈춤", "stop"] };
  function adPill(k, extra) { var p = PILL[k] || ["", ""]; return '<span class="st ' + p[1] + '">' + p[0] + (extra ? " · " + esc(extra) : "") + "</span>"; }

  /* 내 차례 — Brainy 가 동욱을 기다리는 모든 것: 승인 카드 · 정할 것 · 볼 것(보고 블록 review · 새 보고서) · 멈춘 일 */
  function adMine() {
    var out = [];
    TASKS.forEach(function (t) {
      var s = adSt(t), seen = SEENS[t.id] || "", head = '<span class="tid">' + esc(t.id) + "</span> " + esc(name(t));
      if (s.k === "mine" && s.ap) {
        var m = APV.exec(s.ai.content || ""), rows = m ? m[1].split("\n").filter(function (l) { return l.trim() && !/^제목\s*[:：]/.test(l.trim()); }).length : 0, tm = m && /^\s*제목\s*[:：]\s*(.+)$/m.exec(m[1]);
        out.push({ at: s.ai.at, h: '<div class="mi ap"><p class="mh">⚠ 승인 — ' + esc(tm ? tm[1] : "광고 계정 바꾸기") + '</p><p class="ms">' + head + " · 바꿀 줄 " + rows + "개. 표를 보고 「승인 · 고쳐 줘 · 하지 마」 중 하나를 눌러요.</p>" +
          '<div class="ma"><button type="button" class="btn primary" data-adopen="' + esc(t.id) + '">승인 카드 보기</button></div></div>' });
      }
      s.dec.forEach(function (d) {
        out.push({ at: s.ai.at, h: '<div class="mi"><p class="mh">업무 선택 — ' + esc(d.q) + '</p><p class="ms">' + head + " · 하나를 누르면 그 과 대화 칸에 채워져요(보내기는 내가).</p>" +
          '<div class="ma">' + (d.pick || []).map(function (o) { return '<button type="button" class="chip" data-adpick="' + esc(t.id) + "|" + esc(d.q + " — " + o) + '">' + esc(o) + "</button>"; }).join("") + '<button type="button" class="btn" data-adopen="' + esc(t.id) + '">대화에서 보기</button></div></div>' });
      });
      var rv = (s.k === "mine" || s.k === "done") && s.ai && String(s.ai.at) > seen ? s.rv : [];
      var rep = WM.report(adMedia(t)), newRep = rep && WM.toDate(rep.at) && (!seen || WM.toDate(rep.at) > WM.toDate(seen)) && !rv.some(function (v) { return /보고서/.test(v.file); });
      if (rv.length || newRep) {
        var F = rv.map(function (v) { return { m: adFind(t, v.file), v: v }; }); if (newRep) F.push({ m: rep, v: { file: "보고서.md", look: "과를 끝낸 보고서 — 완료 기준 대조와 바꾼 광고 설정을 봐요" } });
        var M = F.map(function (x) { return x.m; }).filter(Boolean);
        out.push({ at: (s.ai && s.ai.at) || rep.at, h: '<div class="mi"><p class="mh">👀 볼 것 ' + F.length + "개</p><p class=\"ms\">" + head + "</p>" + F.map(function (x) {
          return '<div class="mv">' + (x.m ? WM.cards([x.m], "admine|" + t.id, 1, M) : '<span class="small muted">「' + esc(String(x.v.file).split("/").pop()) + "」 — 미리보기는 몇 초 뒤 떠요</span>") + (x.v.look ? '<p class="small">' + esc(x.v.look) + "</p>" : "") + "</div>"; }).join("") +
          '<div class="ma"><button type="button" class="btn" data-adseen="' + esc(t.id) + '">봤어요 ✓</button><button type="button" class="btn" data-adopen="' + esc(t.id) + '">작업실에서 보기</button></div></div>' });
      }
      if (s.k === "stop" && s.ai && String(s.ai.at) > seen && Date.now() - (+WM.toDate(s.ai.at) || 0) < 3 * 864e5)
        out.push({ at: s.ai.at, h: '<div class="mi"><p class="mh">■ 멈췄어요 — ' + esc(s.why || "") + '</p><p class="ms">' + head + " · 맡긴 말: 「" + esc(adClip(s.me.content, 40)) + "」 — 이어서 맡길지 정해요.</p>" +
          '<div class="ma"><button type="button" class="btn primary" data-adresume="' + esc(t.id) + '">이어서 해 줘</button><button type="button" class="btn" data-adseen="' + esc(t.id) + '">그만둘게요</button></div></div>' });
    });
    out.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    return out;
  }
  /* 지금 하는 것 — 도는 칸마다 과 · 몇 분째 · 지금 동작(사람 말) · 앞 단계 ✓ · 끝나면 무엇이 나오나 */
  function adLive(id) { return (WT.live() || {})[id] || null; }   // 이 화면에서 도는 칸
  function adDoing() {
    var L = [];
    TASKS.forEach(function (t) {
      var s = adSt(t), lv = adLive(t.id), here = !!lv;
      if (!here && s.k !== "run") return;
      var st = here ? lv.st : (s.ai.steps || []), t0 = here ? lv.t0 : +WM.toDate(s.ai.at), last = st[st.length - 1];
      var nowTx = last ? WT.act(last, true, adToolName) : here && lv.doing ? lv.doing : "맥이 받아 준비하는 중";
      L.push('<div class="dg"><p class="dh"><span class="dot" aria-hidden="true"></span><b>' + esc(t.id) + " " + esc(name(t)) + '</b><span class="clk">' + esc(WT.clock(Math.round((Date.now() - t0) / 1000))) + "</span></p>" +
        '<p class="dn">지금: <b>' + esc(nowTx) + "</b>" + (st.length ? ' <span class="muted">· 동작 ' + ((here && lv.n) || s.ai.nsteps || st.length) + "개째</span>" : "") + "</p>" +
        (st.length > 1 ? '<ol class="ds">' + st.slice(0, -1).slice(-3).map(function (x) { return "<li>✓ " + esc(WT.act(x, false, adToolName)) + "</li>"; }).join("") + "</ol>" : "") +
        '<p class="small">맡긴 말: 「' + esc(adClip((s.me || {}).content || "", 50)) + '」</p><p class="dx"><b>끝나면</b> ' + esc(adExpect(t)) + '</p><a class="btn" href="#book/' + esc(t.id) + '">작업실에서 보기 →</a></div>');
    });
    return L;
  }
  /* 맡긴 것 — 모든 과에서 내가 보낸 말 하나마다 한 줄: 시각 · 과 · 내 말 · 상태 · 결과 */
  function adAsks() {
    var L = [];
    TASKS.forEach(function (t) {
      var v = adTalk(t.id), T2 = (v && v.turns) || [], last = adSt(t);
      T2.forEach(function (x, i) {
        if (x.role !== "user") return;
        var nx = -1; for (var j = i + 1; j < T2.length; j++) { if (T2[j].role === "user") { nx = j; break; } }
        var ai = T2.slice(i + 1, nx < 0 ? T2.length : nx).filter(function (y) { return y.role === "assistant"; })[0], k, why = "";
        if (adLive(t.id) && nx < 0) k = "run";
        else if (!ai) { k = "stop"; why = "답 없음"; }
        else if (WT.unsent(ai)) { k = "stop"; why = "맥에 닿지 않음"; }   // 첫 판 · 작업실 머리와 같은 판정 (WT.state 와 한 함수)
        else if (ai.wait) { if (Date.now() - (+WM.toDate(ai.at) || 0) < WT.RUN_MAX) k = "run"; else { k = "stop"; why = "화면이 닫힘"; } }
        else if (ai.err) { k = "stop"; why = /멈췄어요/.test(ai.content || "") ? "내가 멈춤" : "오류"; }
        else k = nx < 0 && last.k === "mine" ? "mine" : "done";
        var from = WM.toDate(x.at), to = nx < 0 ? null : WM.toDate(T2[nx].at);
        var made = adMedia(t).filter(function (m) { var d = WM.toDate(m.at); return !WM.isLog(m) && d && from && d >= from - 5000 && (!to || d < to); });
        var say = ai && !ai.wait ? (WT.report(ai.content).r || {}).say || "" : "";
        L.push({ at: x.at, h: '<li><span class="when">' + esc(WM.at(x.at)) + '</span><div class="ab"><p><span class="tid">' + esc(t.id) + "</span> 「" + esc(adClip(x.content, 60)) + "」</p>" +
          '<p class="small">' + adPill(k, why) + (say ? ' <span class="muted">' + esc(adClip(say, 60)) + "</span>" : "") + (made.length ? ' <span class="muted">· 만든 것 ' + made.length + "</span>" : "") + (ai && ai.secs ? ' <span class="muted">· ' + esc(WT.mmss(ai.secs)) + " 걸림</span>" : "") + "</p></div>" +
          '<button type="button" class="btn sm" data-adopen="' + esc(t.id) + '">' + (k === "mine" ? "답하러 가기" : k === "run" ? "보러 가기" : "작업실에서 보기") + "</button></li>" });
      });
    });
    return L.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  }
  /* 쓰는 스킬·도구 — 목록은 볼트 「광고 실습 계획.json」 tools, 마지막 사용은 대화에 남은 동작에서 */
  function adToolLast() {
    var R = {};
    function see(t, st, t0) { (st || []).forEach(function (x) { var key = x.k + " " + (x.w || ""), when = t0 + (x.at || 0) * 1000;
      adToolOf(key).forEach(function (tl) { if (!R[tl.id] || when > R[tl.id].when) R[tl.id] = { when: when, x: x, t: t }; }); }); }
    function ran(t, y) {   // 동작이 없는 답(질문에 답만)도 「맥 Brainy」 를 쓴 것 — match 에 "." 가 있는 도구
      var when = (+WM.toDate(y.at) || 0) + (y.secs || 0) * 1000;
      adTools().forEach(function (tl) { if ((tl.match || []).indexOf(".") >= 0 && (!R[tl.id] || when > R[tl.id].when)) R[tl.id] = { when: when, note: t.id + " · 답함", t: t }; }); }
    TASKS.forEach(function (t) { var v = adTalk(t.id); ((v && v.turns) || []).forEach(function (y) { if (y.role !== "assistant") return; if (y.steps) see(t, y.steps, +WM.toDate(y.at) || 0); if (!y.live && !y.err && y.content) ran(t, y); });
      var lv = adLive(t.id); if (lv) see(t, lv.st, lv.t0); });
    var tw0 = Object.keys(TW).map(function (k) { return TW[k] && TW[k].updatedAt || ""; }).sort().pop();
    adTools().forEach(function (tl) { if (tl.src === "taskwork" && tw0) R[tl.id] = { when: +WM.toDate(tw0), note: "상태·체크를 볼트에 넣음" }; });
    return R;
  }
  function adToolsHtml() {
    var T3 = adTools(); if (!T3.length) return "";
    var R = adToolLast(), lastAll = Object.keys(R).map(function (k) { return R[k]; }).sort(function (a, b) { return b.when - a.when; })[0];
    var line = function (r) { return r.note || ((r.t ? r.t.id + " · " : "") + WT.act(r.x, false, adToolName)); };
    return '<details class="panel adtools"><summary><b>🧩 쓰는 스킬·도구 ' + T3.length + "</b>" + (lastAll ? ' <span class="muted small">· 마지막: ' + esc(WM.at(new Date(lastAll.when).toISOString())) + " " + esc(adClip(line(lastAll), 40)) + "</span>" : ' <span class="muted small">· 아직 쓴 기록 없음</span>') + "</summary>" +
      "<ul>" + T3.map(function (tl) { var r = R[tl.id]; return '<li><b>' + esc(tl.name) + '</b><span class="small">' + esc(tl.what || "") + '</span><span class="small muted">' + (r ? "마지막 " + esc(WM.at(new Date(r.when).toISOString())) + " · " + esc(adClip(line(r), 50)) : "아직 안 씀") + "</span></li>"; }).join("") +
      '</ul><p class="small muted">목록은 볼트 「광고 실습 계획.json」의 tools · 마지막 사용은 같이 하기 대화의 동작 기록에서 읽어요.</p></details>';
  }
  function adBoard() {
    if (!PLAN) return;
    var top = $("ad-top"), asks = $("ad-asks"); if (!top || !asks) return;
    var M = adMine(), D = adDoing(), A = adAsks();
    var lastDone = A[0];
    var h = '<section class="panel admine' + (M.length ? " on" : "") + '" aria-label="내 차례"><h2>✋ 내 차례' + (M.length ? " · " + M.length : "") + "</h2>" +
      (M.length ? M.map(function (x) { return x.h; }).join("") : '<p class="small muted">지금 Brainy가 나를 기다리는 일이 없어요. 승인 · 정할 것 · 볼 것이 생기면 여기 맨 위에 떠요.</p>') + "</section>" +
      (D.length ? '<section class="panel addoing" aria-label="지금 하는 것"><h2>● 지금 하는 것 · ' + D.length + "</h2>" + D.join("") + "</section>"
        : '<p class="adidle small muted"><b>● 지금 하는 것</b> 없음' + (lastDone ? " · 마지막으로 맡긴 일 " + esc(WM.at(lastDone.at)) : "") + "</p>");
    if (top._h !== h) { top.innerHTML = h; top._h = h; }
    var n = 6, a = '<section class="panel adasks" aria-label="맡긴 것"><h2>📋 맡긴 것' + (A.length ? " · " + A.length : "") + '</h2>' +
      (A.length ? '<ol class="asks">' + A.slice(0, n).map(function (x) { return x.h; }).join("") + "</ol>" + (A.length > n ? '<details><summary class="small">앞에 맡긴 것 ' + (A.length - n) + "개 더</summary><ol class=\"asks\">" + A.slice(n).map(function (x) { return x.h; }).join("") + "</ol></details>" : "")
        : '<p class="small muted">아직 맡긴 일이 없어요. 위 「오늘 할 과」에서 ▶ 를 누르면 여기 시각 · 내 말 · 상태 · 결과가 쌓여요.</p>') + "</section>" + adToolsHtml();
    if (asks._h !== a) { var dd = asks.querySelector(".adasks details"), op = !!(dd && dd.open); asks.innerHTML = a; asks._h = a; if (op && asks.querySelector(".adasks details")) asks.querySelector(".adasks details").open = true; }   // 펼친 「더」는 다시 그려도 펼친 채로
  }
  setInterval(function () { if (PLAN && view() === "run" && (WT.busy() || TASKS.some(function (t) { return adSt(t).k === "run"; }))) adBoard(); }, 1000);
  document.addEventListener("click", function (e) {
    var o = e.target.closest("[data-adopen]"); if (o) { adOpenTalk(o.getAttribute("data-adopen")); return; }
    var p = e.target.closest("[data-adpick]"); if (p) { var v = p.getAttribute("data-adpick"), k = v.indexOf("|"); adFill(v.slice(0, k), v.slice(k + 1)); return; }
    var s = e.target.closest("[data-adseen]"); if (s) { adSeen(s.getAttribute("data-adseen")); return; }
    var r = e.target.closest("[data-adresume]"); if (r) { adGo(r.getAttribute("data-adresume"), "멈춘 곳부터 이어서 해 줘."); return; }
  });
