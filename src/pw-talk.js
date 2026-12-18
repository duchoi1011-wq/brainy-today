  /* ---------- 같이 하기 · 진행·결과 — 프로젝트 작업실 (2026-12-09 동욱 「광고 실습앱처럼 내 프로젝트와 태스크들을 너와함께하는 앱」).
     광고 실습 ad-talk.js 와 같은 공통 부품(work-talk.js · work-media.js). pw.html 의 함수 안에 끼워져 tByKey·stateOf·critDone 을 같이 쓴다.
     · 태스크마다 결과 폴더 하나: 볼트 4_Outputs/프로젝트 작업실/결과/<태스크 이름>/ — Brainy 가 만든 초안·표·그림과 끝낼 때의 보고서.md.
       맥(practice_media.py)이 3초마다 미리보기를 pw.data/media 로 올린다(열쇠 = 폴더 이름 = WT.dirName(태스크 이름)).
     · 대화 칸은 태스크 작업실 본문에 하나(pw.talk/<key>). ▶ Brainy 진행(오늘 · 프로젝트 목록)은 그 태스크를 열고 그 칸에서 바로 보낸다. ---------- */
  var PWM = {};   // pw.data/media works — 폴더 이름 → 미리보기 목록
  function pwDir(t) { return WT.dirName(t.name); }
  function pwPath(t) { return "4_Outputs/프로젝트 작업실/결과/" + pwDir(t); }
  function pwMedia(t) { return PWM[pwDir(t)] || []; }
  WT.setup({ coll: "pw.talk", toast: function (m) { toast(m); } });
  function sayRun(t) { var k = firstOpenCrit(t); return "「" + t.name + "」 진행해 줘 — " + (k ? "완료 기준 「" + String(k.t).replace(/\*\*/g, "") + "」부터 한 단계씩" : "완료 기준이 다 찼으면 남은 것과 보고서부터"); }
  /* 일을 그 태스크로 — 작업실을 열고 그 칸에 말을 넣어 보낸다 */
  function pwGo(t, text) {
    askKey = t.key;
    if (view() === "t" && curTask() === t) { WT.fill(t.key, text, { send: true }); return; }
    location.hash = "#t/" + enc(t.name);   // 칸을 먼저 보이게 한 뒤 채운다 — 숨은 화면에서 보내면 칸으로 내려가지 못한다
    setTimeout(function () { WT.fill(t.key, text, { send: true }); WT.mount(); }, 60);
  }
  function pwRules(t) {
    var H = window.BRAINY_HOOK || {};
    return ["[프로젝트 작업실 — 같이 하기 칸] 동욱은 지금 프로젝트 작업실 앱의 태스크 「" + t.name + "」(프로젝트 「" + (t.project || "없음") + "」) 작업실 본문 대화 칸에서 너와 이 태스크를 진척시키고 있다(폰일 수 있음). 이 칸이 일하는 자리다 (2026-12-09 동욱 「내 프로젝트와 태스크들을 너와함께하는 앱」).",
      "- 한국어 해요체로 짧게. 화면은 글자 그대로 보여서 마크다운 기호(**, `, #, 표)는 쓰지 않는다 — 목록은 줄마다 '• '. 보고·승인 블록만 예외.",
      "- 밖으로 나가거나 되돌리기 어려운 일(문자·메일·게시·업로드·결제·주문·광고 계정 바꾸기·파일 지우기·남에게 보내기)은 하지 말고, 답 맨 끝에 승인 블록을 넣고 멈춘다 — 앱이 노란 승인 카드(승인 · 고쳐 줘 · 하지 마)로 그린다. 모양: 첫 줄 ```approve · 둘째 줄 「제목: 무엇을 하나」 · 다음 줄부터 한 줄에 하나 「항목 · 지금 · 바꿀 값(보낼 것) · 이유」 · 끝 줄 ```. 동욱이 「승인」이라고 답한 줄만 하고, 한 뒤에는 보낸 곳에서 실제로 나간 것을 확인해 알린다.",
      "- 이 태스크의 결과 폴더: 볼트 「" + pwPath(t) + "/」 (없으면 만든다). 이 태스크를 하며 만든 것(초안·표·조사·그림·스크립트)은 하나도 빠짐없이 이 폴더에 파일로 저장한다 — 동욱이 이 작업실 오른쪽 「결과」와 답 아래에서 몇 초 안에 미리보기로 본다. 파일 이름은 사람이 알아보게(예: 「1 방문 스크립트 초안.md」). 볼트 다른 곳(카드·위키·산출물)에 정본이 있는 것은 그 자리에 쓰고, 이 폴더에는 바로가기 한 줄 md 를 둔다.",
      "- 단계를 하나 끝낼 때마다 이 폴더의 「진행.md」 맨 위에 한 줄을 더한다: 시각 · 한 단계 · 만든 파일 이름 · 다음 단계.",
      "- 완료 기준 칸 하나를 실제로 끝냈으면 태스크 노트(볼트 3_Action/32_태스크/T-" + t.name + ".md)에서 그 칸만 [x] 로 바꾸고 「## 로그」에 한 줄 — 3_Action/CLAUDE.md 규칙. 태스크 상태를 「완료」로 바꾸는 건 하지 않는다: 다 찼으면 report decide 로 「완료로 할까요?」를 묻는다(동욱이 오른쪽 「진행」에서 누른다).",
      "- 1_MyBrain/0_Me · 2_LLMWiki/raw 는 고치지 않는다. 가치관·방향을 정하는 선택은 decide 로 묻는다.",
      "- 태스크를 끝낼 때(또는 동욱이 「보고서」라고 하면) 같은 폴더에 「보고서.md」를 쓴다: 한 일 · 만든 것(파일 이름) · 완료 기준 대조(충족 근거 / 미충족 / 확인 불가) · 밖으로 나간 것(승인받은 줄만) · 동욱이 정한 것 · 배운 것 한 줄 · 다음 한 걸음.",
      "- 하는 동안의 동작(읽기 · 쓰기 · 실행 · 스킬)은 앱이 「지금 하는 것」으로 저절로 보인다. 답은 줄글로 쓰지 않는다 — 글은 한두 줄만 쓰고, 맨 끝에 보고 블록을 꼭 붙인다(승인 블록이 있으면 그 앞에). 앱이 카드(한 일 · 검토할 것 · 다음 · 내가 정할 것)로 그리고, 정할 것·검토할 것은 첫 화면 「내 차례」에 올린다:",
      "```report",
      '{"say":"무엇을 했는지 한 줄","done":[{"part":"단계 이름","what":"한 일 짧게","files":["1 방문 스크립트 초안.md"]}],"review":[{"file":"1 방문 스크립트 초안.md","look":"동욱이 이 파일에서 볼 것 한 줄"}],"next":"다음 한 걸음 한 줄","decide":[{"q":"동욱이 정할 것","pick":["고를 것 1","고를 것 2"]}]}',
      "```",
      "  · files·file 은 이 태스크 결과 폴더 안 파일 이름. 없는 칸은 빈 배열·빈 글. 묻기만 한 말에 답할 때도 블록을 붙인다(done 은 비움). 동욱이 골라야 다음으로 갈 수 있으면 decide 에 꼭 넣는다 — 글 속 질문만으로 두지 않는다.",
      H.work ? H.work() : "", H.ctx ? H.ctx() : ""].filter(Boolean).join("\n");
  }
  function pwCfg(t) {
    return { cls: "panel", title: t.name, who: function () { return "Brainy"; }, rules: function () { askKey = t.key; return pwRules(t); },
      head: function () {
        var c = crit(t), st = stateOf(t);
        return '<span class="wt-k">' + esc(t.project || "프로젝트 없음") + '</span><b class="wt-t">' + esc(t.name) + '</b><span class="pill' + (st === "완료" ? " done" : "") + '">' + esc(st) + (statePending(t) ? " · 넣는 중" : "") + "</span>" +
          (c.N ? '<span class="wt-n">완료 기준 ' + c.n + "/" + c.N + "</span>" : "");
      },
      deco: pwDeco, wait: pwWait, expect: function () { return pwExpect(t); },
      prog: function () { return pwTodo(t); },
      book: function () { return pwNote(t); }, bookName: "노트", sideName: "진행",
      folder: pwPath(t) + "/", reportHint: "태스크를 끝내면 여기 생겨요 — 「보고서 써 줘」",
      chips: function () {
        var done = stateOf(t) === "완료";
        return (done ? [] : [["▶ 진행", sayRun(t), "", true], ["다음 단계", "다음 단계 해 줘.", "", true]]).concat([
          ["지금 어디까지?", "이 태스크 지금 어디까지 왔고 무엇이 남았는지 3줄로 알려 줘.", "", true],
          ["30분 한 걸음", "이 태스크에서 오늘 30분 안에 끝낼 한 걸음을 하나만 골라 줘 — 왜 그것인지 한 줄.", "", true],
          ["막힌 곳 같이 보기", "이 태스크가 왜 멈춰 있는지 노트·로그를 보고 막힌 지점을 짚어 줘. 고칠 길 2개를 골라 볼 수 있게.", "", true],
          ["보고서 써 줘", "지금까지 한 것으로 「" + t.name + "」 보고서를 결과 폴더에 써 줘.", "", !!done]]);
      },
      made: function () { return pwMedia(t); },
      hello: "<p><b>이 태스크를 여기서 Brainy와 같이 해요.</b></p><p>▶ 진행을 누르면 맥의 Brainy가 완료 기준을 한 단계씩 직접 하고, 만든 초안·표는 오른쪽 「결과」와 답 아래에 바로 떠요. 완료 기준 체크·상태는 오른쪽 「진행」, 왜 하는지·최근 로그는 「노트」. 밖으로 나가는 일(보내기·게시·결제)은 노란 승인 카드에서 「승인」을 누른 것만 해요.</p>",
      foot: "체크·상태는 오른쪽 「진행」, 왜·로그는 「노트」(폰은 위 탭). 앱이 이상하면 위 ✦ Brainy 창(고치기 전용)에 말해요." };
  }
  /* 오른쪽 「진행」 — 완료 기준(✓ 끝 · 굵게 = 다음 · 누르면 볼트 노트에 체크) + 상태 + 기록 한 줄 */
  function stateSeg(t) {
    var st = stateOf(t), off = canWrite(t) ? "" : " disabled";
    return '<div class="seg stateseg" data-task="' + esc(t.key) + '" role="group" aria-label="상태 — 누르면 볼트 노트에">' + STATES.map(function (v) { return '<button type="button" data-v="' + v + '" aria-pressed="' + (st === v) + '"' + off + ">" + v + "</button>"; }).join("") + "</div>";
  }
  function pwTodo(t) {
    var c = crit(t), off = canWrite(t) ? "" : " disabled", nx = firstOpenCrit(t), anyPend = statePending(t) || (t.crit || []).some(function (k) { return critPending(t, k); }) || pendLogs(t).length > 0;
    var rows = (t.crit || []).map(function (k) {
      var d = critDone(t, k);
      return '<button type="button" data-crit="' + esc(t.key) + '" data-box="' + k.box + '" aria-pressed="' + d + '" class="' + (critPending(t, k) ? "pend" : "") + (k === nx ? " now" : "") + (k.sub ? " sub" : "") + '"' + off + '><span class="box" aria-hidden="true">' + (d ? "✓" : "") + '</span><span class="ct">' + md(k.t) + "</span></button>";
    }).join("");
    var logs = (t.log || []).map(function (l) { return "<span>" + md(l) + "</span>"; }).join("") + pendLogs(t).map(function (l) { return '<span class="p">넣는 중 · ' + esc(l.text) + "</span>"; }).join("");
    return '<div class="pw-todo"><h3>완료 기준 ' + c.n + "/" + (c.N || 0) + (anyPend ? ' <span class="pill pend">볼트에 넣는 중</span>' : "") + "</h3>" + meterHtml(c) +
      (rows ? '<div class="crit" role="group" aria-label="완료 기준 — 누르면 볼트 노트에 체크">' + rows + "</div>" : '<p class="small muted">노트에 「## 완료 기준」 체크 칸이 없어요. 대화 칸에서 「완료 기준 만들어 줘」라고 해요.</p>') +
      '<div class="lstate"><span class="small muted">상태</span>' + stateSeg(t) + "</div>" +
      '<div class="addlog"><input class="note" data-note="' + esc(t.key) + '" placeholder="기록 한 줄 → 노트 로그에" maxlength="300" autocomplete="off" aria-label="기록 한 줄"' + off + '><button type="button" data-addlog="' + esc(t.key) + '"' + off + ">남기기</button></div>" +
      (logs ? '<div class="logs"><b>최근 로그</b>' + logs + "</div>" : "") + "</div>";
  }
  /* 오른쪽 「노트」 — 왜 이 태스크인가 · 다음 한 걸음 · 프로젝트 목표 · 노트 위치 */
  function pwNote(t) {
    var p = proj(t.project);
    return '<div class="pw-note" data-learnpick data-pxscope="' + esc("pw:" + (t.key || t.name)) + '" data-learntitle="' + esc(t.name) + '" data-learnsrc="' + esc("태스크 · " + t.name) + '">' + (t.why ? '<section class="panel nb"><h3>왜 이게 다음 한 걸음인가</h3><p>' + md(t.why) + "</p></section>" : "") +
      (t.next ? '<section class="panel nb"><h3>다음 한 걸음 (노트)</h3><p>' + md(t.next) + "</p></section>" : "") +
      (p ? '<section class="panel nb"><h3>프로젝트 「' + esc(p.name) + '」</h3>' + (p.deliverable ? "<p><b>끝났다고 말할 결과</b> " + esc(p.deliverable) + "</p>" : "") + (p.about ? '<p class="muted">' + esc(p.about) + "</p>" : "") + '<p><a href="#p/' + enc(p.name) + '">이 프로젝트 태스크 모두 →</a></p></section>' : "") +
      '<section class="panel nb"><h3>정보</h3><ul>' + (t.estimate ? "<li>예상 " + esc(t.estimate) + "</li>" : "") + (t.due ? "<li>기한 " + esc(t.due) + "</li>" : "") + (t.owner ? "<li>담당 " + esc(t.owner) + "</li>" : "") + (t.created ? "<li>만든 날 " + esc(t.created) + "</li>" : "") +
      "<li>정본 볼트 <code>3_Action/" + (t.archived ? "39_보관" : "32_태스크") + "/T-" + esc(t.name) + ".md</code></li></ul></section></div>";
  }
  /* 승인 카드 — Brainy 답 끝의 ```approve 블록 (광고 실습 adDeco 와 같은 꼴). 마지막 답일 때만 단추 */
  var APV = /```approve\s*\n([\s\S]*?)\n?```/;
  function pwWait(text) { return APV.test(text || ""); }
  function pwDeco(text, last) {
    var m = APV.exec(text); if (!m) return null;
    var title = "", rows = [];
    m[1].split("\n").forEach(function (ln) {
      ln = ln.trim(); if (!ln) return;
      var tm = /^제목\s*[:：]\s*(.+)$/.exec(ln); if (tm) { title = tm[1]; return; }
      rows.push(ln.replace(/^[•\-]\s*/, "").split(/\s+·\s+/));
    });
    var card = '<div class="ad-ok" role="group" aria-label="승인 요청"><p class="h">⚠ 승인이 필요해요' + (title ? " · " + esc(title) : "") + "</p>" +
      rows.map(function (p) { return '<div class="r"><b>' + esc(p[0] || "") + "</b>" + (p.length > 2 ? '<span class="ch">' + esc(p[1]) + " → <b>" + esc(p[2]) + "</b></span>" : p[1] ? "<span>" + esc(p[1]) + "</span>" : "") + (p[3] ? '<span class="why">' + esc(p.slice(3).join(" · ")) + "</span>" : "") + "</div>"; }).join("") +
      (last ? '<div class="b"><button type="button" class="btn primary" data-wt-fill="승인 — 위 표대로 해 줘" data-wt-send="1">승인</button><button type="button" class="btn" data-wt-fill="고쳐 줘 — ">고쳐 줘</button><button type="button" class="btn" data-wt-fill="하지 마 — 이건 하지 말고 다음 단계로 가 줘" data-wt-send="1">하지 마</button></div>'
        : '<p class="done">이 요청에는 답했어요 — 아래 대화를 보세요.</p>') + "</div>";
    var before = text.slice(0, m.index).trim(), after = text.slice(m.index + m[0].length).trim();
    return '<div class="tx">' + esc(before) + "</div>" + card + (after ? '<div class="tx">' + esc(after) + "</div>" : "");
  }

  /* ---------- 오늘 첫 화면 — ✋ 내 차례 · ● 지금 하는 것 · 📋 맡긴 것 (광고 실습 adBoard 와 같은 셈).
     모든 태스크의 대화(pw.talk/<key>)를 읽어 WT.state 로 상태를 낸다. 「봤어요」는 pw.talk/_seen 한 문서(key → 본 시각). ---------- */
  var TALKS = {}, SEENS = {};
  function pwTalk(t) { return WT.cur() === t.key && WT.turns().length ? { turns: WT.turns() } : TALKS[t.key] || null; }
  function clip(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function pwExpect(t) {
    var k = firstOpenCrit(t), v = pwTalk(t), me = ((v && v.turns) || []).filter(function (y) { return y.role === "user"; }).pop();
    if (me && !/진행|다음 단계|해 ?줘|만들|보고서|이어서|승인/.test(me.content || "") || me && /읽기만|만들지 말|설명|\?$/.test(String(me.content || "").trim()))
      return "질문이라 답만 와요 — 결과 폴더에 새 파일은 안 생겨요";
    return k ? "완료 기준 「" + clip(String(k.t).replace(/\*\*|`/g, ""), 48) + "」을 채울 초안·표가 결과 폴더에 생기고, 답 끝에 한 일 · 볼 것 · 정할 것 카드가 와요"
      : "완료 기준을 다 채웠어요 — 결과 폴더에 「보고서」가 생겨요";
  }
  function pwSt(t) { return WT.state(pwTalk(t), pwWait); }
  function pwLive(t) { return (WT.live() || {})[t.key] || null; }
  function pwTag(t) { var s = pwSt(t); return pwLive(t) || s.k === "run" ? '<span class="st run">● 하는 중</span>' : s.k === "mine" ? '<span class="st mine">✋ 내 차례</span>' : ""; }
  function pwOpenTalk(t) { location.hash = "#t/" + enc(t.name); setTimeout(function () { WT.fill(t.key, "", { view: true }); WT.mount(); }, 60); }
  function pwFill(t, text) { location.hash = "#t/" + enc(t.name); setTimeout(function () { WT.fill(t.key, text, { send: false }); WT.mount(); }, 60); }
  function pwSeen(key) { if (!DB) return; SEENS[key] = new Date().toISOString(); DB.doc("pw.talk/_seen").set(JSON.parse(JSON.stringify(SEENS))).catch(function () { toast("「봤어요」를 저장하지 못했어요 — 인터넷을 봐 주세요."); }); pwBoard(); }
  function pwFind(t, f) { var n = String(f || "").split("/").pop(); return pwMedia(t).filter(function (m) { return String(m.p).split("/").pop() === n; })[0] || null; }
  var PILL = { run: ["● 하는 중", "run"], mine: ["✋ 내 결정 기다림", "mine"], done: ["✓ 끝남", "done"], stop: ["■ 멈춤", "stop"] };
  function pill(k, extra) { var p = PILL[k] || ["", ""]; return '<span class="st ' + p[1] + '">' + p[0] + (extra ? " · " + esc(extra) : "") + "</span>"; }
  function pwMine() {
    var out = [];
    TASKS.forEach(function (t) {
      var s = pwSt(t), seen = SEENS[t.key] || "", head = '<span class="tn">' + esc(t.name) + '</span> <span class="small muted">· ' + esc(t.project || "") + "</span>";
      if (s.k === "mine" && s.ap) {
        var m = APV.exec(s.ai.content || ""), tm = m && /^\s*제목\s*[:：]\s*(.+)$/m.exec(m[1]);
        out.push({ at: s.ai.at, h: '<div class="mi ap"><p class="mh">⚠ 승인 — ' + esc(tm ? tm[1] : "밖으로 나가는 일") + '</p><p class="ms">' + head + '</p><div class="ma"><button type="button" class="btn primary" data-pwopen="' + esc(t.key) + '">승인 카드 보기</button></div></div>' });
      }
      s.dec.forEach(function (d) {
        out.push({ at: s.ai.at, h: '<div class="mi"><p class="mh">✋ 정할 것 — ' + esc(d.q) + '</p><p class="ms">' + head + ((d.pick || []).length ? " · 하나를 누르면 그 태스크 대화 칸에 채워져요(보내기는 내가)." : " · 고를 것은 작업실 대화의 답 아래에 있어요.") + "</p>" +
          '<div class="ma">' + (d.pick || []).map(function (o) { return '<button type="button" class="chip" data-pwpick="' + esc(t.key) + "|" + esc(d.q + " — " + o + "(으)로 할게.") + '">' + esc(o) + "</button>"; }).join("") + '<button type="button" class="btn' + ((d.pick || []).length ? "" : " primary") + '" data-pwopen="' + esc(t.key) + '">' + ((d.pick || []).length ? "대화에서 보기" : "작업실에서 고르기 →") + "</button></div></div>" });
      });
      var rv = (s.k === "mine" || s.k === "done") && s.ai && String(s.ai.at) > seen ? s.rv : [];
      var rep = WM.report(pwMedia(t)), newRep = rep && WM.toDate(rep.at) && (!seen || WM.toDate(rep.at) > WM.toDate(seen)) && !rv.some(function (v) { return /보고서/.test(v.file); });
      if (rv.length || newRep) {
        var F = rv.map(function (v) { return { m: pwFind(t, v.file), v: v }; }); if (newRep) F.push({ m: rep, v: { file: "보고서.md", look: "태스크를 끝낸 보고서 — 완료 기준 대조를 봐요" } });
        var M = F.map(function (x) { return x.m; }).filter(Boolean);
        out.push({ at: (s.ai && s.ai.at) || rep.at, h: '<div class="mi"><p class="mh">👀 볼 것 ' + F.length + '개</p><p class="ms">' + head + "</p>" + F.map(function (x) {
          return '<div class="mv">' + (x.m ? WM.cards([x.m], "pwmine|" + t.key, 1, M) : '<span class="small muted">「' + esc(String(x.v.file).split("/").pop()) + "」 — 미리보기는 몇 초 뒤 떠요</span>") + (x.v.look ? '<p class="small">' + esc(x.v.look) + "</p>" : "") + "</div>"; }).join("") +
          '<div class="ma"><button type="button" class="btn" data-pwseen="' + esc(t.key) + '">봤어요 ✓</button><button type="button" class="btn" data-pwopen="' + esc(t.key) + '">작업실에서 보기</button></div></div>' });
      }
      if (s.k === "stop" && s.ai && String(s.ai.at) > seen && Date.now() - (+WM.toDate(s.ai.at) || 0) < 3 * 864e5)
        out.push({ at: s.ai.at, h: '<div class="mi"><p class="mh">■ 멈췄어요 — ' + esc(s.why || "") + '</p><p class="ms">' + head + " · 맡긴 말: 「" + esc(clip(s.me.content, 40)) + "」</p>" +
          '<div class="ma"><button type="button" class="btn primary" data-pwresume="' + esc(t.key) + '">이어서 해 줘</button><button type="button" class="btn" data-pwseen="' + esc(t.key) + '">그만둘게요</button></div></div>' });
    });
    out.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    // 기한 지난 태스크 — Brainy 일 뒤에 한 칸으로 (UI·UX 설계 1차). 「새 기한 정하기」는 그 태스크 대화 칸에 말을 채운다(보내기는 내가)
    var od = TASKS.filter(function (t) { return isOpen(t) && t.due && days(t.due, today()) < 0; }).sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); });
    var od1 = od.filter(function (t) { return !t.ad; })[0];   // 광고 실습 과는 그 앱이 말을 받지 않는다 — 이 앱 태스크에만 말 채우기 (app-verifier 2026-12-09 1번)
    if (od.length) out.push({ at: "", h: '<div class="mi"><p class="mh">⏰ 기한 지난 태스크 ' + od.length + '</p><p class="ms">' + od.slice(0, 4).map(function (t) { return '<a href="' + tHref(t) + '">' + esc(t.name) + "</a> " + esc(String(t.due).slice(5).replace("-", "/")); }).join(" · ") + (od.length > 4 ? " 외 " + (od.length - 4) + "개" : "") + "</p>" +
      '<div class="ma">' + (od1 ? '<button type="button" class="btn" data-pwpick="' + esc(od1.key) + "|" + esc("기한(" + od1.due + ")이 지났어. 노트와 로그를 보고 지금 어디까지 왔는지, 새 기한을 언제로 할지 제안해 줘.") + '">새 기한 정하기 — ' + esc(clip(od1.name, 16)) + "</button>" : "") +
        od.filter(function (t) { return t.ad; }).slice(0, 2).map(function (t) { return '<a class="btn" href="' + tHref(t) + '">광고 실습에서 열기 — ' + esc(clip(t.name, 14)) + "</a>"; }).join("") + "</div></div>" });
    return out;
  }
  function pwDoing() {
    var L = [];
    TASKS.forEach(function (t) {
      var s = pwSt(t), lv = pwLive(t), here = !!lv;
      if (!here && s.k !== "run") return;
      var st = here ? lv.st : (s.ai.steps || []), t0 = here ? lv.t0 : +WM.toDate(s.ai.at), last = st[st.length - 1];
      var nowTx = last ? WT.act(last, true) : here && lv.doing ? lv.doing : "맥이 받아 준비하는 중";
      L.push('<div class="dg"><p class="dh"><span class="dot" aria-hidden="true"></span><b>' + esc(t.name) + '</b><span class="clk">' + esc(WT.clock(Math.round((Date.now() - t0) / 1000))) + "</span></p>" +
        '<p class="dn">지금: <b>' + esc(nowTx) + "</b>" + (st.length ? ' <span class="muted">· 동작 ' + ((here && lv.n) || s.ai.nsteps || st.length) + "개째</span>" : "") + "</p>" +
        (st.length > 1 ? '<ol class="ds">' + st.slice(0, -1).slice(-3).map(function (x) { return "<li>✓ " + esc(WT.act(x, false)) + "</li>"; }).join("") + "</ol>" : "") +
        '<p class="small">맡긴 말: 「' + esc(clip((s.me || {}).content || "", 50)) + '」</p><p class="dx"><b>끝나면</b> ' + esc(pwExpect(t)) + '</p><a class="btn" href="' + tHref(t) + '">작업실에서 보기 →</a></div>');
    });
    return L;
  }
  function pwAsks() {
    var L = [];
    TASKS.forEach(function (t) {
      var v = pwTalk(t), T2 = (v && v.turns) || [], last = pwSt(t);
      T2.forEach(function (x, i) {
        if (x.role !== "user") return;
        var nx = -1; for (var j = i + 1; j < T2.length; j++) { if (T2[j].role === "user") { nx = j; break; } }
        var ai = T2.slice(i + 1, nx < 0 ? T2.length : nx).filter(function (y) { return y.role === "assistant"; })[0], k, why = "";
        if (pwLive(t) && nx < 0) k = "run";
        else if (!ai) { k = "stop"; why = "답 없음"; }
        else if (ai.wait) { if (Date.now() - (+WM.toDate(ai.at) || 0) < WT.RUN_MAX) k = "run"; else { k = "stop"; why = "화면이 닫힘"; } }
        else if (ai.err) { k = "stop"; why = /멈췄어요/.test(ai.content || "") ? "내가 멈춤" : "오류"; }
        else k = nx < 0 && last.k === "mine" ? "mine" : "done";
        var from = WM.toDate(x.at), to = nx < 0 ? null : WM.toDate(T2[nx].at);
        var made = pwMedia(t).filter(function (m) { var d = WM.toDate(m.at); return !WM.isLog(m) && d && from && d >= from - 5000 && (!to || d < to); });
        var say = ai && !ai.wait ? (WT.report(ai.content).r || {}).say || "" : "";
        L.push({ at: x.at, h: '<li><span class="when">' + esc(WM.at(x.at)) + '</span><div class="ab"><p><span class="tn">' + esc(clip(t.name, 28)) + "</span> 「" + esc(clip(x.content, 60)) + "」</p>" +
          '<p class="small">' + pill(k, why) + (say ? ' <span class="muted">' + esc(clip(say, 60)) + "</span>" : "") + (made.length ? ' <span class="muted">· 만든 것 ' + made.length + "</span>" : "") + (ai && ai.secs ? ' <span class="muted">· ' + esc(WT.mmss(ai.secs)) + " 걸림</span>" : "") + "</p></div>" +
          '<button type="button" class="btn sm" data-pwopen="' + esc(t.key) + '">' + (k === "mine" ? "답하러 가기" : k === "run" ? "보러 가기" : "작업실에서 보기") + "</button></li>" });
      });
    });
    return L.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  }
  function pwBoard() {
    if (!D) return;
    var top = $("pw-top"), asks = $("pw-asks"), dg = $("pw-doing"); if (!top || !asks || !dg) return;
    var M = pwMine(), Dg = pwDoing(), A = pwAsks(), lastDone = A[0];
    var h = '<section class="panel admine' + (M.length ? " on" : "") + '" aria-label="내 차례"><h2>✋ 내 차례' + (M.length ? " · " + M.length : "") + "</h2>" +
      (M.length ? M.map(function (x) { return x.h; }).join("") : '<p class="small muted">지금 Brainy가 나를 기다리는 일이 없어요. 승인 · 정할 것 · 볼 것이 생기면 여기 맨 위에 떠요.</p>') + "</section>";
    if (top._h !== h) { top.innerHTML = h; top._h = h; }
    var g = Dg.length ? '<section class="panel addoing" aria-label="지금 하는 것"><h2>● 지금 하는 것 · ' + Dg.length + "</h2>" + Dg.join("") + "</section>"
      : '<section class="panel addoing idle" aria-label="지금 하는 것"><h2>● 지금 하는 것</h2><p class="small muted">없음' + (lastDone ? " · 마지막으로 맡긴 일 " + esc(WM.at(lastDone.at)) : " — ▶ 를 누르면 Brainy가 맥에서 하는 일이 여기 떠요.") + "</p></section>";
    if (dg._h !== g) { dg.innerHTML = g; dg._h = g; }
    var n = 5, a = '<section class="panel adasks" aria-label="맡긴 것"><h2>📋 맡긴 것' + (A.length ? " · " + A.length : "") + "</h2>" +
      (A.length ? '<ol class="asks">' + A.slice(0, n).map(function (x) { return x.h; }).join("") + "</ol>" + (A.length > n ? '<details><summary class="small">앞에 맡긴 것 ' + (A.length - n) + '개 더</summary><ol class="asks">' + A.slice(n).map(function (x) { return x.h; }).join("") + "</ol></details>" : "")
        : '<p class="small muted">아직 맡긴 일이 없어요. 「오늘 할 태스크」에서 ▶ 를 누르면 여기 시각 · 내 말 · 상태 · 결과가 쌓여요.</p>') + "</section>";
    if (asks._h !== a) { var dd = asks.querySelector(".adasks details"), op = !!(dd && dd.open); asks.innerHTML = a; asks._h = a; if (op && asks.querySelector(".adasks details")) asks.querySelector(".adasks details").open = true; }
  }
  setInterval(function () { if (D && view() === "today" && (WT.busy() || TASKS.some(function (t) { return pwSt(t).k === "run"; }))) pwBoard(); }, 1000);
  document.addEventListener("click", function (e) {
    var o = e.target.closest("[data-pwopen]"); if (o) { var t = tByKey(o.getAttribute("data-pwopen")); if (t) pwOpenTalk(t); return; }
    var p = e.target.closest("[data-pwpick]"); if (p) { var v = p.getAttribute("data-pwpick"), k = v.indexOf("|"), pt = tByKey(v.slice(0, k)); if (pt) pwFill(pt, v.slice(k + 1)); return; }
    var s = e.target.closest("[data-pwseen]"); if (s) { pwSeen(s.getAttribute("data-pwseen")); return; }
    var r = e.target.closest("[data-pwresume]"); if (r) { var rt = tByKey(r.getAttribute("data-pwresume")); if (rt) pwGo(rt, "멈춘 곳부터 이어서 해 줘."); return; }
  });
