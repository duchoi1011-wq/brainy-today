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
  WT.setup({ coll: "ad.talk", toast: adToast });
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
      "- 한국어 해요체로 짧게. 화면은 글자 그대로 보여서 마크다운 기호(**, `, #, 표)는 쓰지 않는다 — 목록은 줄마다 '• '. 바꿀 표는 줄마다 「키워드 · 지금 · 바꿀 값 · 이유」.",
      "- 이 과의 결과 폴더: 볼트 「" + adPath(t) + "/」 (없으면 만든다). 실습하며 만든 것(데이터 표·계산·초안·캡처)은 하나도 빠짐없이 이 폴더에 파일로 저장한다 — 동욱이 이 과 화면 「진행·결과」와 이 대화 칸 답 아래에서 몇 초 안에 미리보기로 본다. 파일 이름은 사람이 알아보게(예: 「1 키워드 성과 표.md」).",
      "- 단계를 하나 끝낼 때마다 이 폴더의 「진행.md」 맨 위에 한 줄을 더한다: 시각 · 한 단계 · 만든 파일 이름 · 다음 단계.",
      "- 과를 끝낼 때(또는 동욱이 「보고서」라고 하면) 같은 폴더에 「보고서.md」를 쓴다: 한 일 · 만든 것(파일 이름) · 완료 기준 대조(충족 근거 / 미충족 / 확인 불가) · 바꾼 광고 설정(승인받은 줄만) · 확인 질문과 동욱의 답 · 배운 것 한 줄 · 다음 과.",
      H.work ? H.work() : "", H.ctx ? H.ctx() : ""].filter(Boolean).join("\n");
  }
  function adCfg(t) {
    return { cls: "panel", title: "💬 같이 하기 — 이 과", who: function () { return "Brainy"; }, rules: function () { askId = t.id; return adRules(t); },
      chips: function () {
        var done = stateOf(t.id) === "완료";
        return (done ? [] : [["▶ 진행", sayRun(t), "", true], ["다음 단계", "다음 단계 해 줘.", "", true]]).concat([
          ["지금 어디까지?", "이 과 지금 어디까지 왔고 무엇이 남았는지 3줄로 알려 줘.", "", false],
          ["보고서 써 줘", "지금까지 한 것으로 「" + t.id + " " + name(t) + "」 보고서를 결과 폴더에 써 줘.", "", !!done],
          ["더 쉽게 설명", "(" + t.id + " " + name(t) + ") 이 과를 더 쉽게 설명해 줘", "", true],
          ["확인 문제 하나 더", "(" + t.id + " " + name(t) + ") 확인 문제 하나 더 내 줘 — 답은 내가 말한 뒤에", "", true]]);
      },
      made: function () { return adMedia(t); },
      hello: "<p><b>이 과를 여기서 Brainy와 같이 해요.</b></p><p>▶ 진행을 누르면 맥의 Brainy가 따라 하기를 한 단계씩 직접 하고, 만든 표·초안은 이 칸 답 아래와 위 「진행·결과」에 바로 떠요. 광고 계정은 바꿀 표를 보고 「승인」이라고 답한 줄만 바꿔요.</p>",
      foot: "완료 기준 체크·상태는 아래에서 해요. 앱이 이상하면 오른쪽 아래 Brainy 창(고치기 전용)에 말해요." };
  }
  /* 「진행·결과」 — 완료 기준이 얼마나 됐나 · 결과 폴더에 쌓인 것 · 보고서. 내용이 바뀔 때만 다시 그린다 */
  function adProgHtml(t) {
    var K = t.crit || [], n = K.filter(function (k) { return critDone(t.id, k); }).length;
    var L = adMedia(t).slice().reverse(), lk = "adp|" + t.id, rep = adReport(L), st = stateOf(t.id);
    return "<h3>📈 진행 · 결과</h3>" +
      (K.length ? '<div class="pg"><span>완료 기준 ' + n + "/" + K.length + '</span><span class="pgb" role="img" aria-label="완료 기준 ' + K.length + "개 중 " + n + '개"><i style="width:' + Math.round(n / K.length * 100) + '%"></i></span></div>' : "") +
      '<p class="small muted" style="margin-top:6px">상태 ' + esc(st) + (statePending(t.id) ? " · 볼트에 넣는 중" : "") + "</p>" +
      (rep ? '<div class="chips2" style="margin-top:10px"><button type="button" class="run-btn" data-lb="' + esc(lk) + "|" + L.indexOf(rep) + '">📄 보고서 열기 · ' + esc(WM.at(rep.at)) + "</button></div>" : "") +
      (L.length ? '<p class="small" style="margin-top:10px"><b>만든 것 · ' + L.length + '</b> <span class="muted">· 최근부터 · 마지막 ' + esc(WM.at(L[0].at)) + " · 누르면 크게</span></p>" + WM.strip(L, lk)
        : '<p class="small muted" style="margin-top:10px">아직 이 과에서 만든 파일이 없어요. 아래 같이 하기 칸에서 ▶ 진행을 누르면 Brainy가 만든 것이 여기 쌓여요.</p>') +
      '<p class="small muted" style="margin-top:6px">결과 폴더: 볼트 「' + esc(adPath(t)) + "」</p>";
  }
  function adProg() {
    var box = $("ad-prog"), t = view() === "book" ? curLesson() : null; if (!box || !t) return;
    var h = adProgHtml(t); if (box._h !== h) { box.innerHTML = h; box._h = h; }
  }
  /* 실행 화면 과 줄 밑 — 그 과에서 만든 것 몇 개 */
  function adPeek(t) {
    var L = adMedia(t).slice().reverse(); if (!L.length) return "";
    return '<p class="small" style="margin-top:6px"><b>만든 것 · ' + L.length + "</b>" + (adReport(L) ? ' <span class="muted">· 보고서 있음</span>' : "") + ' · <a href="#book/' + esc(t.id) + '">과에서 보기</a></p>' + WM.strip(L, "adn|" + t.id, 6);
  }
  function adPeeks() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-peek]"), function (el) {
      var t = taskBy(el.getAttribute("data-peek")), h = t ? adPeek(t) : "";
      if (el._h !== h) { el.innerHTML = h; el._h = h; }
    });
  }
