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
  WT.setup({ coll: "ad.talk", toast: adToast }); TV.setup({ toast: adToast });   // 체화 단어장으로 보내기도 같은 알림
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
      "- 한국어 해요체로 짧게. 화면은 글자 그대로 보여서 마크다운 기호(**, `, #, 표)는 쓰지 않는다 — 목록은 줄마다 '• '.",
      "- 광고 계정(입찰 · 예산 · 켜기/끄기 · 키워드 · 문구)을 바꾸기 전에는 바꾸지 말고, 답 맨 끝에 승인 블록을 넣고 멈춘다 — 앱이 노란 승인 카드(승인 · 고쳐 줘 · 하지 마)로 그린다. 모양: 첫 줄 ```approve · 둘째 줄 「제목: 무엇을 바꾸나」 · 다음 줄부터 한 줄에 하나 「항목 · 지금 · 바꿀 값 · 이유」 · 끝 줄 ```. 동욱이 「승인」이라고 답한 줄만 바꾸고, 바꾼 뒤 무엇이 바뀌었는지 한 줄씩 알린다.",
      "- 이 과의 결과 폴더: 볼트 「" + adPath(t) + "/」 (없으면 만든다). 실습하며 만든 것(데이터 표·계산·초안·캡처)은 하나도 빠짐없이 이 폴더에 파일로 저장한다 — 동욱이 이 과 화면 「진행·결과」와 이 대화 칸 답 아래에서 몇 초 안에 미리보기로 본다. 파일 이름은 사람이 알아보게(예: 「1 키워드 성과 표.md」).",
      "- 단계를 하나 끝낼 때마다 이 폴더의 「진행.md」 맨 위에 한 줄을 더한다: 시각 · 한 단계 · 만든 파일 이름 · 다음 단계.",
      "- 과를 끝낼 때(또는 동욱이 「보고서」라고 하면) 같은 폴더에 「보고서.md」를 쓴다: 한 일 · 만든 것(파일 이름) · 완료 기준 대조(충족 근거 / 미충족 / 확인 불가) · 바꾼 광고 설정(승인받은 줄만) · 확인 질문과 동욱의 답 · 배운 것 한 줄 · 다음 과.",
      H.work ? H.work() : "", H.ctx ? H.ctx() : ""].filter(Boolean).join("\n");
  }
  function adCfg(t) {
    return { cls: "panel", title: t.id + " " + name(t), who: function () { return "Brainy"; }, rules: function () { askId = t.id; return adRules(t); },
      head: function () {
        var c = adCrit(t), st = stateOf(t.id);
        return '<span class="wt-k">' + esc(t.id) + " · " + t.week + '주차</span><b class="wt-t">' + esc(name(t)) + '</b><span class="pill' + (st === "완료" ? " done" : "") + '">' + esc(st) + (statePending(t.id) ? " · 넣는 중" : "") + "</span>" +
          (c.N ? '<span class="wt-n">완료 기준 ' + c.n + "/" + c.N + "</span>" : "") + (adWaiting() ? '<span class="pill pend">● 승인 기다림</span>' : "");
      },
      deco: adDeco,
      prog: function () { return adTodo(t); },
      folder: adPath(t) + "/", reportHint: "과를 끝내면 여기 생겨요 — 「보고서 써 줘」",
      chips: function () {
        var done = stateOf(t.id) === "완료";
        return (done ? [] : [["▶ 진행", sayRun(t), "", true], ["다음 단계", "다음 단계 해 줘.", "", true]]).concat([
          ["지금 어디까지?", "이 과 지금 어디까지 왔고 무엇이 남았는지 3줄로 알려 줘.", "", false],
          ["보고서 써 줘", "지금까지 한 것으로 「" + t.id + " " + name(t) + "」 보고서를 결과 폴더에 써 줘.", "", !!done],
          ["더 쉽게 설명", "(" + t.id + " " + name(t) + ") 이 과를 더 쉽게 설명해 줘", "", true],
          ["확인 문제 하나 더", "(" + t.id + " " + name(t) + ") 확인 문제 하나 더 내 줘 — 답은 내가 말한 뒤에", "", true]]);
      },
      made: function () { return adMedia(t); },
      hello: "<p><b>이 과를 여기서 Brainy와 같이 해요.</b></p><p>▶ 진행을 누르면 맥의 Brainy가 따라 하기를 한 단계씩 직접 하고, 완료 기준 체크·상태와 지금 단계는 오른쪽(폰은 「결과」 탭), 만든 표·초안은 「만든 것」과 답 아래에 바로 떠요. 광고 계정은 노란 승인 카드에서 「승인」을 누른 것만 바꿔요.</p>",
      foot: "완료 기준 체크·상태는 오른쪽 「진행」(폰은 결과 탭)에서 해요 · 확인 문제는 아래 Q 단추로 Brainy와 맞춰 봐요. 앱이 이상하면 오른쪽 아래 Brainy 창(고치기 전용)에 말해요." };
  }
  /* 작업실 위 상태 줄 · 오른쪽 진행 막대 (시안 A — 2026-12-05 동욱 컨펌). 체크·상태가 바뀌면 WT.paint 가 다시 그린다 */
  function adCrit(t) { var K = t.crit || []; return { n: K.filter(function (k) { return critDone(t.id, k); }).length, N: K.length }; }
  function adProg() { WT.paint(); }
  /* 오른쪽 「진행」 — 완료 기준을 할 일 목록으로(✓ 끝 · 굵게 = 다음 · 누르면 볼트 노트에 체크) + 상태. 누름은 ad.html 의 data-crit · stateseg 처리 그대로 */
  function adTodo(t) {
    var c = adCrit(t), off = canWrite(t) ? "" : " disabled", nx = firstOpenCrit(t);
    var rows = (t.crit || []).map(function (k) {
      var d = critDone(t.id, k);
      return '<button type="button" data-crit="' + esc(t.id) + '" data-box="' + k.box + '" aria-pressed="' + d + '" class="' + (critPending(t.id, k) ? "pend" : "") + (k === nx ? " now" : "") + '"' + off + '><span class="box" aria-hidden="true">' + (d ? "✓" : "") + '</span><span class="ct">' + md(k.t) + "</span></button>";
    }).join("");
    return '<div class="ad-todo" data-row="' + esc(t.id) + '"><h3>완료 기준 ' + c.n + "/" + (c.N || 0) + ' <span class="pill pend" data-pend="' + esc(t.id) + '" hidden>볼트에 넣는 중</span></h3>' +
      (c.N ? '<div class="meter" role="img" aria-label="완료 기준 ' + c.N + "개 중 " + c.n + '개"><i style="width:' + Math.round(c.n / c.N * 100) + '%"></i></div>' : "") +
      (t.exists ? "" : '<p class="small warn">볼트에 「' + esc(t.title) + '」 노트가 없어 체크할 수 없어요.</p>') +
      (rows ? '<div class="crit" role="group" aria-label="' + esc(t.id) + ' 완료 기준 — 누르면 볼트 노트에 체크">' + rows + "</div>" : '<p class="small muted">노트에 완료 기준 칸이 없어요.</p>') +
      '<div class="lstate"><span class="small muted">상태</span>' + stateSeg(t) + "</div></div>";
  }
  /* 승인 카드 — Brainy 답 끝의 ```approve 블록을 노란 카드로 (UI·UX 기준 §3 되돌릴 수 없는 동작). 마지막 답일 때만 단추 */
  var APV = /```approve\s*\n([\s\S]*?)\n?```/;
  function adWaiting() { var L = WT.turns(), x = L[L.length - 1]; return !!(x && x.role === "assistant" && !x.wait && !x.err && APV.test(x.content || "")); }
  function adDeco(text, last) {
    var m = APV.exec(text); if (!m) return null;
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
    return '<div class="tx">' + esc(before) + "</div>" + card + (after ? '<div class="tx">' + esc(after) + "</div>" : "");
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
