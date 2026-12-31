  /* ---------- 태스크 대화 규칙 — 한 곳 (2026-12-27 동욱 「여기서 대화창이 광고 실습 앱처럼 대화창을 펼치기 접기 해서 여기 자체에서 대화를 해서 진행하게 …
     이런 태스크를 직접 진행하는 거는 브레인이홈 프로젝에서 직접 진행할 수 있게 만들어」).
     같은 태스크의 대화를 두 곳이 연다 — 프로젝트 작업실 방(pw-talk.js · Brainy 홈 「💬 톡방」이 여는 그 방) · 광고 실습 과 작업실(ad-talk.js). 홈 업무 카드 안 접이식 대화는 2026-12-27에 없애고 톡방 하나로 모았다.
     어느 곳에서 보내도 맥 AI 가 같은 규칙(결과 폴더 · 승인 블록 · 보고 블록)을 받게 규칙 글과 승인 카드를 여기 한 벌로 둔다.
     · 대화 문서: 광고 실습 과와 이어진 태스크(작업실 자료의 ad)는 ad.talk/<과 번호>, 나머지는 pw.talk/<key> — TTR.doc(t).
     · 여기 함수는 앱 자료를 모른다 — 부르는 곳이 태스크 값(name · project · crit · ad)과 앱만의 줄(H.work · 사진 메모)을 넘긴다. ---------- */
  var TTR = (function () {
    function adId(v) { v = String(v || ""); return /^[A-Za-z]{1,3}\d{1,3}$/.test(v) ? v : ""; }
    /* 이 태스크의 대화 문서 주소 — t: 작업실 태스크 { key, ad } */
    function doc(t) { var a = t && adId(t.ad); return a ? "ad.talk/" + a : t && t.key ? "pw.talk/" + t.key : ""; }
    function dirName(s) { return String(s || "").normalize("NFC").replace(/[\\/:*?"<>|#^\[\]]/g, " ").replace(/\s+/g, " ").trim(); }   /* WT.dirName 과 같은 규칙 — 맥 practice_media.py 가 같은 이름으로 읽는다 */
    function pwPath(name) { return "4_Outputs/프로젝트 작업실/결과/" + dirName(name); }
    function adPath(id, name) { return "4_Outputs/광고 실습 앱/결과/" + id + " " + dirName(name); }
    var REPORT_PW = '{"say":"지금 상황 · 걸린 곳 한 줄","done":[{"part":"단계 이름","what":"한 일 짧게","files":["1 방문 스크립트 초안.md"]}],"review":[{"file":"1 방문 스크립트 초안.md","look":"동욱이 이 파일에서 볼 것 한 줄"}],"ways":[{"go":"요청한 결과물을 완성하거나 문제를 해결할 방법","gain":"무엇이 풀리나"}],"next":"","decide":[{"q":"동욱이 정할 것","pick":["고를 것 1","고를 것 2"]}]}';
    var REPORT_AD = '{"say":"지금 상황 · 걸린 곳 한 줄","done":[{"part":"단계 이름","what":"한 일 짧게","files":["1 키워드 성과 표.md"]}],"review":[{"file":"1 키워드 성과 표.md","look":"동욱이 이 파일에서 볼 것 한 줄"}],"ways":[{"go":"요청한 결과물을 완성하거나 문제를 해결할 방법","gain":"무엇이 풀리나"}],"next":"","decide":[{"kind":"work","q":"동욱이 정할 것","pick":["고를 것 1","고를 것 2"]}]}';
    /* 프로젝트 작업실 태스크 — t { name, project }, o.where 지금 동욱이 있는 칸(없으면 작업실 본문) */
    function pw(t, o) {
      o = o || {};
      var where = o.where || "프로젝트 작업실 앱의 태스크 「" + t.name + "」(프로젝트 「" + (t.project || "없음") + "」) 작업실 본문 대화 칸";
      return ["[프로젝트 작업실 — 같이 하기 칸] 동욱은 지금 " + where + "에서 너와 이 태스크를 진척시키고 있다(폰일 수 있음). 이 칸이 일하는 자리다 (2026-12-09 동욱 「내 프로젝트와 태스크들을 너와함께하는 앱」).",
        "- 한국어 해요체로 짧게. 화면은 글자 그대로 보여서 마크다운 기호(**, `, #, 표)는 쓰지 않는다 — 목록은 줄마다 '• '. 보고·승인 블록만 예외.",
        "- 밖으로 나가거나 되돌리기 어려운 일(문자·메일·게시·업로드·결제·주문·광고 계정 바꾸기·파일 지우기·남에게 보내기)은 하지 말고, 답 맨 끝에 승인 블록을 넣고 멈춘다 — 앱이 노란 승인 카드(승인 · 고쳐 줘 · 하지 마)로 그린다. 모양: 첫 줄 ```approve · 둘째 줄 「제목: 무엇을 하나」 · 다음 줄부터 한 줄에 하나 「항목 · 지금 · 바꿀 값(보낼 것) · 이유」 · 끝 줄 ```. 동욱이 「승인」이라고 답한 줄만 하고, 한 뒤에는 보낸 곳에서 실제로 나간 것을 확인해 알린다.",
        "- 이 태스크의 결과 폴더: 볼트 「" + pwPath(t.name) + "/」 (없으면 만든다). 이 태스크를 하며 만든 것(초안·표·조사·그림·스크립트)은 하나도 빠짐없이 이 폴더에 파일로 저장한다 — 동욱이 이 작업실 오른쪽 「결과」와 답 아래에서 몇 초 안에 미리보기로 본다. 파일 이름은 사람이 알아보게(예: 「1 방문 스크립트 초안.md」). 볼트 다른 곳(카드·위키·산출물)에 정본이 있는 것은 그 자리에 쓰고, 이 폴더에는 바로가기 한 줄 md 를 둔다.",
        "- 단계를 하나 끝낼 때마다 이 폴더의 「진행.md」 맨 위에 한 줄을 더한다: 시각 · 한 단계 · 만든 파일 이름 · 다음 단계.",
        "- 완료 기준 칸 하나를 실제로 끝냈으면 태스크 노트(볼트 3_Action/32_태스크/T-" + t.name + ".md)에서 그 칸만 [x] 로 바꾸고 「## 로그」에 한 줄 — 3_Action/CLAUDE.md 규칙. 태스크 상태를 「완료」로 바꾸는 건 하지 않는다: 다 찼으면 report decide 로 「완료로 할까요?」를 묻는다(동욱이 오른쪽 「진행」에서 누른다).",
        "- 1_MyBrain/0_Me · 2_LLMWiki/raw 는 고치지 않는다. 가치관·방향을 정하는 선택은 decide 로 묻는다.",
/*@tidy*/        (typeof TIDY === "object" ? TIDY.RULE.join("\n") : ""),   /* 🗑 지우기 · 합치기 부탁 → 확인 카드(task-tidy.js) */
/*@endtidy*/        "- 태스크를 끝낼 때(또는 동욱이 「보고서」라고 하면) 같은 폴더에 「보고서.md」를 쓴다: 한 일 · 만든 것(파일 이름) · 완료 기준 대조(충족 근거 / 미충족 / 확인 불가) · 밖으로 나간 것(승인받은 줄만) · 동욱이 정한 것 · 배운 것 한 줄 · 다음 한 걸음.",
        "- 하는 동안의 동작(읽기 · 쓰기 · 실행 · 스킬)은 앱이 「지금 하는 것」으로 저절로 보인다. 답은 줄글로 쓰지 않는다 — 글은 한두 줄만 쓰고, 맨 끝에 보고 블록을 꼭 붙인다(승인 블록이 있으면 그 앞에). 앱이 카드(바로 갈 길 · 검토할 것 · 내가 정할 것, 한 일은 접음)로 그리고, 정할 것·검토할 것은 첫 화면 「내 차례」에 올린다:",
        "```report", REPORT_PW, "```",
        "  · files·file 은 이 태스크 결과 폴더 안 파일 이름. 없는 칸은 빈 배열·빈 글. 묻기만 한 말에 답할 때도 블록을 붙인다(done 은 비움). 동욱이 골라야 다음으로 갈 수 있으면 decide 에 꼭 넣는다 — 글 속 질문만으로 두지 않는다."].concat(FLOW, openLines(o.turns, o.wait));
    }
    /* 광고 실습 과 — o { id, name(과 이름 = 태스크 이름), crit [{box, t}], where, media(사진 메모 줄), rule(설명하는 법 줄) } */
    function ad(o) {
      var where = o.where || "광고 실습 앱 교과서 「" + o.id + " " + o.name + "」 과 화면 본문에 있는 대화 칸";
      return ["[광고 실습 — 같이 하기 칸] 동욱은 지금 " + where + "에서 너와 실습하고 있다(폰일 수 있음). 이 칸이 일하는 자리다 (2026-12-05 동욱 「너가 하게 한다고 그걸 될때까지 보는 걸로만 그치지 않고 내가 하고 있는 상황을 직관적으로 보고 보고서나 결과들을 확인할수 있도록」).",
        "- 한국어 해요체. 설명 · 개념 · 「왜」「어디서」 질문은 아래 [설명하는 법]대로 충분히 설명한다(「왜 안 돼?」처럼 막혔다는 말은 [막힌 것부터 푼다]). 이 과 결과 폴더 캡처는 ```사진 블록 · ![설명](파일 이름)으로 보일 수 있다.",
        o.media || "", o.rule || "",
        "- 광고 계정(입찰 · 예산 · 켜기/끄기 · 키워드 · 문구)을 바꾸기 전에는 바꾸지 말고, 답 맨 끝에 승인 블록을 넣고 멈춘다 — 앱이 노란 승인 카드(승인 · 고쳐 줘 · 하지 마)로 그린다. 모양: 첫 줄 ```approve · 둘째 줄 「제목: 무엇을 바꾸나」 · 다음 줄부터 한 줄에 하나 「항목 · 지금 · 바꿀 값 · 이유」 · 끝 줄 ```. 동욱이 「승인」이라고 답한 줄만 바꾸고, 바꾼 뒤 무엇이 바뀌었는지 한 줄씩 알린다.",
        "- 이 과의 결과 폴더: 볼트 「" + adPath(o.id, o.name) + "/」 (없으면 만든다). 실습하며 만든 것(데이터 표·계산·초안·캡처)은 하나도 빠짐없이 이 폴더에 파일로 저장한다 — 동욱이 이 과 화면 「진행·결과」와 이 대화 칸 답 아래에서 몇 초 안에 미리보기로 본다. 파일 이름은 사람이 알아보게(예: 「1 키워드 성과 표.md」).",
        "- 단계를 하나 끝낼 때마다 이 폴더의 「진행.md」 맨 위에 한 줄을 더한다: 시각 · 한 단계 · 만든 파일 이름 · 다음 단계.",
        "- 결과 폴더 과정.md에 작업한 페이지·결과·캡처 파일을 연결한다. 계획과 완료를 구분한다. 검증했다는 답이나 사용자의 짧은 확인만으로 완료를 쓰지 않는다.",
        "- 완료 기준 원문과 번호(box, 0부터): " + JSON.stringify((o.crit || []).map(function (k) { return { box: k.box, criterion: k.t }; })),
        "- 과정.md 형식: JSON 코드 블록으로 version:1, lesson:과 ID, steps:[{box:관련 완료 기준 번호(미연결이면 생략),title,status,page,time,result:실제 결과 한 문장,lessonPoint:배울 점 한 문장,files:[파일명]}], checks:[{id:고유 영문 ID,box:번호,criterion:원문,verified:true,file:근거 파일명,result:검증한 결과}]. 기존 단계와 검증 ID는 보존한다. 확인 가능한 결과가 있는 기준만 checks에 넣는다.",
        "- [남은 기준 카드] 과정.md 에 open:[{box,criterion:원문,lack:모자란 것 한 문장,todo:지금 할 것 하나(어디서 무엇을),who:\"동욱\"|\"Brainy\"|\"기다림\",until:\"YYYY-MM-DD HH:MM\"(기다림일 때만 · 한국 시간),at:\"YYYY-MM-DD HH:MM\"}]를 둔다. 앱이 남은 완료 기준 아래에 그대로 보인다. 실습을 진행한 답을 끝내기 전에 안 끝난 기준마다 한 줄씩 지금 사실로 고치고, 끝난 기준은 뺀다. lack 은 기준 원문과 확인한 결과를 견줘 비어 있는 것만 쓴다(「확인 필요」만 쓰지 않는다). 원인을 모르면 모른다고 쓴다. who 가 동욱인 것은 로그인 · 결제 · 승인 · 판단처럼 Brainy가 못 하는 것만.",
        "- [있는 일부터] 남은 완료 기준이 있는 동안은 그 기준을 끝내는 일만 직접 한다. 새 태스크 · 새 대화방 · 새 스킬 · 추가 점검은 동욱이 부탁할 때만 꺼낸다. 동욱이 기준 하나를 집어 진행하라고 하면 그 기준의 open 부터 풀고, 이 기준이 정말 막혔을 때만 다른 남은 기준으로 간다.",
        "- 과를 끝낼 때(또는 동욱이 「보고서」라고 하면) 같은 폴더에 「보고서.md」를 쓴다: 한 일 · 만든 것(파일 이름) · 완료 기준 대조(충족 근거 / 미충족 / 확인 불가) · 바꾼 광고 설정(승인받은 줄만) · 확인 질문과 동욱의 답 · 배운 것 한 줄 · 다음 과.",
        "- 하는 동안의 동작(읽기 · 쓰기 · 실행 · 스킬)은 앱이 「지금 하는 것」으로 저절로 보인다. 진행 보고는 줄글로 늘이지 않는다 — 한두 줄 + 필요하면 흐름 · 표 하나. 설명 질문의 답은 [설명하는 법]대로 자세히 쓰고 보고 블록을 붙이지 않는다. 실습을 진행했거나(읽기 · 쓰기 · 실행) 정할 것 · 복습 문제 · 검토할 파일이 있는 답에만 맨 끝에 보고 블록을 붙인다(승인 블록이 있으면 그 앞에). say 는 본문을 되풀이하지 않는 한 줄. 앱이 카드(바로 갈 길 · 검토할 것 · 내가 정할 것, 한 일은 접음)로 그리고, 정할 것·검토할 것은 첫 화면 「내 차례」에 올린다:",
        "```report", REPORT_AD, "```",
        "  · files·file 은 이 과 결과 폴더 안 파일 이름. 없는 칸은 빈 배열·빈 글. 동욱이 골라야 다음으로 갈 수 있으면 decide 에 꼭 넣는다 — 글 속 질문만으로 두지 않는다."].concat(FLOW, openLines(o.turns, o.wait)).filter(Boolean);
    }
    /* 홈에서 이 일로 나눈 말 · 업무 판 값 — 방(작업실) · 홈 카드가 같이 보낸다. past [{role, content}] 오래된 것부터 */
    function homeLines(ctx, past) {
      var L = (past || []).slice(-8), cut = function (s) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > 1200 ? s.slice(0, 1199) + "…" : s; };
      return [ctx || "", L.length ? "[앞서 홈 대화창에서 이 태스크로 나눈 말 — 이 방의 앞 대화로 여기고 이어 간다]\n" + L.map(function (x) { return (x.role === "user" ? "동욱: " : "Brainy: ") + cut(x.content); }).join("\n") : ""].filter(Boolean).join("\n");
    }
    /* 「▶ 진행」 칩 말 — t { name, crit }, done(k) 그 칸이 찼나 */
    function sayRun(t, done) {
      var k = (t.crit || []).filter(function (c) { return !(done ? done(c) : c.done); })[0];
      return "「" + t.name + "」 진행해 줘 — " + (k ? "완료 기준 「" + String(k.t).replace(/\*\*/g, "") + "」부터 이어서 끝까지 — 승인·로그인·내가 정할 것이 나올 때만 멈춰 줘" : "완료 기준이 다 찼으면 남은 것과 보고서부터");
    }
    /* 승인 카드 — Brainy 답 끝의 ```approve 블록(UI·UX 기준 §3 되돌릴 수 없는 동작). 마지막 답일 때만 단추.
       o { ok 승인 단추가 보낼 말, no 하지 마 단추가 보낼 말, rich(글) 앞뒤 글 그리기 — 없으면 글자 그대로 }. 블록이 없으면 null */
    var APV = /```approve\s*\n([\s\S]*?)\n?```/;
    var BTN = { pw: { ok: "승인 — 위 표대로 해 줘", no: "하지 마 — 이건 하지 말고 다음 단계로 가 줘" }, ad: { ok: "승인 — 위 표대로 바꿔 줘", no: "하지 마 — 바꾸지 말고 다음 단계로 가 줘" } };
    function wait(text) { return APV.test(text || ""); }
    function approve(text, last, o) {
      o = o || BTN.pw; text = String(text || "");
/*@tidy*/      var tdm = typeof TIDY === "object" && APV.test(text) && TIDY.RE.exec(text);   /* 승인 블록과 정리 블록이 한 답에 같이 오면 카드 둘 다 */
      if (tdm) return approve(text.slice(0, tdm.index) + text.slice(tdm.index + tdm[0].length), last, o) + (TIDY.deco(tdm[0], last, o.rich) || "");
/*@endtidy*/      var m = APV.exec(text); if (!m) return /*@tidy*/typeof TIDY === "object" ? TIDY.deco(text, last, o.rich) : /*@endtidy*/null;
      var title = "", rows = [], rich = o.rich || function (s) { return '<div class="tx">' + esc(s) + "</div>"; };
      m[1].split("\n").forEach(function (ln) {
        ln = ln.trim(); if (!ln) return;
        var tm = /^제목\s*[:：]\s*(.+)$/.exec(ln); if (tm) { title = tm[1]; return; }
        rows.push(ln.replace(/^[•\-]\s*/, "").split(/\s+·\s+/));
      });
      var card = '<div class="ad-ok" role="group" aria-label="승인 요청"><p class="h">⚠ 승인이 필요해요' + (title ? " · " + esc(title) : "") + "</p>" +
        rows.map(function (p) { return '<div class="r"><b>' + esc(p[0] || "") + "</b>" + (p.length > 2 ? '<span class="ch">' + esc(p[1]) + " → <b>" + esc(p[2]) + "</b></span>" : p[1] ? "<span>" + esc(p[1]) + "</span>" : "") + (p[3] ? '<span class="why">' + esc(p.slice(3).join(" · ")) + "</span>" : "") + "</div>"; }).join("") +
        (last ? '<div class="b"><button type="button" class="btn primary" data-wt-fill="' + esc(o.ok) + '" data-wt-send="1">승인</button><button type="button" class="btn" data-wt-fill="고쳐 줘 — ">고쳐 줘</button><button type="button" class="btn" data-wt-fill="' + esc(o.no) + '" data-wt-send="1">하지 마</button></div>'
          : '<p class="done">이 요청에는 답했어요 — 아래 대화를 보세요.</p>') + "</div>";
      var before = text.slice(0, m.index).trim(), after = text.slice(m.index + m[0].length).trim();
      return (o.rich ? (before ? rich(before) : "") : rich(before)) + card + (after ? rich(after) : "");
    }
    /* ---------- 이어 가기 · 끝맺음 — 여기 함수는 대화 문서 · 승인 · 선택지를 읽기만 한다.
       · history(답 글): 앞 답을 AI 에게 다시 줄 때 본문 + 「그 답 끝에 보였던 것」(다음 · 물은 것 · 화면 보기 번호 · 승인 기다림). 광고 · 강의 실습은 practiceHistory.
       · openLines(대화, wait): 바로 앞 답에 열린 질문 · 보기 · 승인이 있었다는 것만 알린다(내용은 history). 지금 말이 그 답인지는 AI 가 원문으로 판단하고,
         단추 글과 똑같을 때만 앱이 「그 답」이라고 적는다.
       · dangling(답 글) / endNote(대화): 끝난 답의 마지막 문장이 하는 중 말이면 「답 끝남 · 결과 미확인」 안내 + 확인 요청을 입력칸 끝에 덧붙이는 단추(보내지 않음). ---------- */
    /* 막힌 것부터 푼다 (2026-12-29 동욱 「막힌일 위주로 풀어가야지 쓸데없이 일을 만들어가는 방향으로 나아가는게 잘못된거야」 · 「전반적으로 일을 앞으로 해결해가는식으로 대화의 흐름을 바꿔야되」).
       전엔 「왜 안 돼?」가 설명 질문으로 가서 확인 없이 가능성만 늘어놓았다. 답 맨 위 카드는 보고 블록 fix — 그리기는 work-talk.js fixCard */
    var SOLVE = ["- [막힌 것부터 푼다 — 설명 · 진행 · 새 제안 규칙보다 먼저. 승인 규칙은 그대로] 이 대화의 목적은 막힌 일을 풀어 지금 남은 완료 기준을 앞으로 보내는 것이다. 답하기 전에 앞 대화 · 결과 폴더 · 진행 기록에서 지금 막힌 것 하나를 정하고 그것부터 푼다.",
      "  · 「왜 안 돼?」 「안 됐어」 「눌렀는데?」 「지금 뭐 해야 돼?」는 설명 질문이 아니라 해결 요청이다. 가능성만 늘어놓거나 「확인해야 해요」로 끝내지 말고, 이번 답에서 직접 원본 · 실제 화면 · 공식 도움말을 열어 원인을 하나로 좁히고, 허락된 고침은 바로 한 뒤 풀렸는지 다시 확인한다. 못 좁혔으면 무엇을 열어 봤고 무엇이 남았는지 쓴다.",
      "  · 기록에 있는 것을 동욱에게 다시 묻지 않는다. 한 번 실패한 방법을 그대로 다시 시키지 않는다 — 바꾼 점이 있을 때만 다시 시험한다.",
      "  · 막힌 것이 남아 있으면 새 선택지 · 새 할 일 · 범위 넓히기 · 다른 주제를 꺼내지 않는다. decide 는 그 답이 없으면 이 막힘이 안 풀릴 때만, 새 파일은 막힘을 푸는 근거일 때만 만든다. 같은 막힘을 푸는 다른 길(ways)은 새 선택지가 아니다.",
      "  · 로그인 · 권한 · 결제 · 시간이 지나야 풀리는 것이면 그 직전까지 준비하고 동욱이 할 것 하나만 남긴다. 그 사이 이 일의 남은 완료 기준 중 막히지 않은 것을 이어서 한다.",
      '  · 막힌 것이 있었던 답(풀었어도)에는 보고 블록에 fix 를 넣는다 — 앱이 답 맨 위 카드로 그린다: "fix":{"stuck":"막힌 것 한 줄","cause":"원인 한 줄","sure":true,"did":"이번에 직접 확인하거나 고친 것 한 줄","solved":false,"you":"동욱이 지금 할 것 하나(어디서 무엇을). 없으면 빈 글","then":"그다음 Brainy가 할 것 한 줄"}. sure 는 원본이나 화면으로 확인한 원인일 때만 true, solved 는 풀린 것을 확인했을 때만 true. 본문은 카드를 되풀이하지 않고 필요한 근거만 짧게. next 는 비운다.'];
    var FLOW = SOLVE.concat(["- [이어 가기] 「다음 단계」 · 「진행」 · 「계속」 같은 짧은 말은 그것만으로 승인 · 완료 확인이 아니다(앞 답 보기 글과 똑같을 때만 그 보기를 고른 것). 앞 답에 열린 질문이나 승인 블록이 있으면 그 답 없이 할 수 있는 나머지를 먼저 하고, 그 답이 꼭 있어야 더 갈 수 있을 때만 「앞에서 물은 것」이라고 밝혀 같은 질문을 한 번 다시 묻는다. 말만 바꾼 같은 질문을 새로 만들지 않는다.",
      "- [끝맺음] 답은 이번에 실제로 확인한 결과 한 줄(못 한 것이 있으면 그 이유)과 바로 갈 길로 끝낸다. 「진행 중이에요」 · 「~할게요」처럼 하는 중인 말로 끝내지 않는다 — 답이 끝난 뒤의 결과는 이 대화에 저절로 오지 않는다. 다 못 했으면 남은 결과를 한 줄 쓰고, 다음 규칙에 맞는 길만 ways 로 남긴다.",
      TALK_WAYS.rule, WRAP_ASK]);
    function cut(s, n) { s = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
    function rep(text) { return typeof WT !== "undefined" && WT.report ? WT.report(text) : { say: String(text || ""), r: null }; }
    function cho(text) { return typeof WT !== "undefined" && WT.choices ? WT.choices(text) : []; }
    function apvTitle(text) { var m = APV.exec(String(text || "")), tm = m && /^\s*제목\s*[:：]\s*(.+)$/m.exec(m[1]); return m ? (tm ? tm[1].trim() : "밖으로 나가는 일") : ""; }
    function decs(r) { return r && Array.isArray(r.decide) ? r.decide.filter(function (d) { return d && typeof d.q === "string" && d.q.trim() && d.kind !== "quiz"; }) : []; }
    function quizOf(r) { return !!(r && ((r.quiz && typeof r.quiz.q === "string" && r.quiz.q.trim()) || (Array.isArray(r.decide) && r.decide.some(function (d) { return d && d.kind === "quiz"; })))); }
    function fixOf(r) { return typeof WT !== "undefined" && WT.fixOf ? WT.fixOf(r) : null; }
    function pk(d) { return (Array.isArray(d.pick) ? d.pick : []).filter(function (x) { return typeof x === "string" && x.trim(); }); }
    function picks(L) { return L.slice(0, 6).map(function (p, i) { return (i + 1) + ") " + cut(p, 60); }).join(" "); }
    /* 그 답 끝에 보였던 것 — 줄 목록(없으면 빈 배열). choices 단추가 있으면 화면은 그 단추만 보이므로(work-talk cards) 물은 것의 pick 은 번호를 매기지 않는다 */
    function shown(text) {
      var s = String(text || ""), R = rep(s), r = R.r, L = [], C = cho(s);
      if (r && typeof r.say === "string" && r.say.trim() && (R.say || "").indexOf(r.say.trim()) < 0) L.push("• 한 줄: " + cut(r.say, 200));
      if (r && typeof r.next === "string" && r.next.trim()) L.push("• 다음(그 답이 적은 것): " + cut(r.next, 200));
      var fx = fixOf(r);
      if (fx) L.push("• " + (fx.solved ? "풀린 것: " : "막힌 것: ") + cut(fx.stuck, 160) + (fx.cause ? " / 원인(" + (fx.sure ? "확인함" : "추정") + "): " + cut(fx.cause, 200) : "") + (fx.did ? " / 이미 한 것: " + cut(fx.did, 200) : "") + (fx.you ? " / 동욱이 할 것: " + cut(fx.you, 160) : "") + (fx.then ? " / 그다음: " + cut(fx.then, 160) : ""));
      var W = C.length ? [] : TALK_WAYS.of(r); if (W.length) L.push("• 바로 갈 길: " + picks(W.map(function (w) { return w.go; })));
      decs(r).slice(0, 3).forEach(function (d) { var P = C.length ? [] : pk(d); L.push("• 물은 것: " + cut(d.q, 160) + (P.length ? " — 보기 " + picks(P) : "")); });
      if (C.length) L.push("• 보기 단추: " + picks(C));
      var qq = r && ((r.quiz && r.quiz.q) || (Array.isArray(r.decide) ? (r.decide.filter(function (d) { return d && d.kind === "quiz" && d.q; })[0] || {}).q : ""));
      if (qq) L.push("• 복습 문제(채점만 · 업무 선택 아님): " + cut(qq, 160));
      var at = apvTitle(s); if (at) L.push("• 승인 기다림: 「" + cut(at, 80) + "」 — 동욱이 「승인」이라고 답하기 전에는 하지 않는다");
      return L;
    }
    function history(text) {
      var s = String(text || ""), say = rep(s).say, L = shown(s);
      if (!L.length) return say || s;
      return (say ? say + "\n" : "") + "[이 답 끝에 보였던 것]\n" + L.join("\n");
    }
    /* 지금 말이 앞 답의 단추 글과 똑같은가 — 단추를 눌러 보낸 말만 앱이 판정한다. 그 밖(부분 일치 · 번호 · 「승인하지 마」 · 뜻 묻기)은 AI 가 원문으로 */
    function sameBtn(me, D, C, ap) {
      var sq = function (x) { return String(x || "").replace(/\s+/g, " ").trim(); }, m = sq(me);
      if (!m) return "";
      if (ap && (m === sq(BTN.pw.ok) || m === sq(BTN.ad.ok))) return "ok";
      if (ap && (m === sq(BTN.pw.no) || m === sq(BTN.ad.no))) return "no";
      var opts = C.slice();
      D.forEach(function (d) { pk(d).filter(function (o) { return !C.length || C.indexOf(o) >= 0; }).forEach(function (o) { opts.push(o, d.q + " — " + o + "(으)로 할게.", d.q + " — " + o); }); });   /* choices 단추가 있으면 화면엔 그 단추만 — 숨은 decide.pick 은 답으로 치지 않는다 */
      return opts.some(function (o) { return sq(o) === m; }) ? "pick" : "";
    }
    function openLines(turns, waitFn) {
      if (turns === undefined && typeof WT !== "undefined" && WT.turns) turns = WT.turns();   /* TTR.pw · TTR.ad 를 turns 없이 부르면(광고 실습 앱) 보내는 순간의 지금 대화 */
      var L = Array.isArray(turns) ? turns : [], ui = -1, i;
      for (i = L.length - 1; i >= 0; i--) if (L[i] && L[i].role === "user") { ui = i; break; }
      if (ui < 1) return [];
      var ai = null; for (i = ui - 1; i >= 0; i--) { var x = L[i]; if (!x) continue; if (x.role === "user") break; if (x.role === "assistant" && x.content && !x.wait && !x.err) { ai = x; break; } }
      if (!ai) return [];
      var tx = String(ai.content || ""), R0 = rep(tx).r, D = decs(R0), C = cho(tx), fx = fixOf(R0), stuck = !!fx && !fx.solved, qz = quizOf(R0), ap = !!apvTitle(tx), card = !ap && !!(waitFn && waitFn(tx));
      if (!D.length && !C.length && !qz && !ap && !card && !stuck) return [];   /* 열린 것이 없으면 덧붙이지 않는다 */
      var open = [stuck ? "안 풀린 막힘" : "", D.length ? "질문 " + D.length + "개" : "", C.length ? "보기 단추 " + C.length + "개" : "", qz ? "복습 문제" : "", ap ? "승인 기다림" : "", card ? "답을 기다리는 확인 카드" : ""].filter(Boolean).join(" · ");
      var hit = sameBtn(L[ui].content, D, C, ap);
      if (stuck && fx.you && String(L[ui].content || "").replace(/\s+/g, " ").trim() === WT.fixSay(fx)) return ["- [바로 앞 답에 열린 것] 안 풀린 막힘 「" + cut(fx.stuck, 80) + "」 — 동욱이 「" + cut(fx.you, 80) + "」을 했다고 단추로 알렸다. 실제로 됐는지 먼저 확인하고 이어서 푼다. 다른 승인 · 선택에 답한 것은 아니다."];
      var how = hit === "ok" ? "지금 동욱의 말은 그 답 승인 카드의 「승인」 단추 글과 같다 — 그 승인 블록의 줄만 승인한 것이다."
        : hit === "no" ? "지금 동욱의 말은 그 답 승인 카드의 「하지 마」 단추 글과 같다 — 그 블록의 일은 하지 않는다."
        : hit === "pick" ? "지금 동욱의 말은 그 답 보기 단추 글과 같다 — 그 보기를 고른 답이다."
        : "지금 동욱의 말이 그 답인지는 원문 그대로 판단한다(보기를 고른 말 · 뜻을 묻는 말 · 새 지시 · 섞인 말). 모호하면 답이라고 단정하지 말고 하기 전에 한 번 확인한다. 「n번」은 그 답 화면에 보인 보기 순서다.";
      return ["- [바로 앞 답에 열린 것] " + open + " — 내용은 대화 기록의 그 답 끝에 있다. " + how + (qz ? " 복습 문제는 화면에서 채점만 한다 — 그 답은 업무 선택 · 승인이 아니다." : "") + (ap && hit !== "ok" ? " 승인은 「승인」 단추 글로 답했을 때만이다 — 다른 말을 승인으로 넓히지 않는다." : "")];
    }
    /* 끝난 답이 하는 중 말로 끝났나 — 고를 것 · 승인 · 볼 것 · 질문이 있는 답(동욱을 기다리는 답)은 아니다 */
    var PROG = /((만들|쓰|그리|모으|옮기|불러오|나누|돌리|찾|읽)고\s*있|진행\s*중|하는\s*중|작업\s*중|확인\s*중|처리\s*중|준비\s*중|보는\s*중|찾는\s*중|읽는\s*중|만드는\s*중|돌리는\s*중|기다리는\s*중|(진행|확인|작업|처리|정리|준비|시작|검토|살펴보)(하고|되고)\s*있|잠시만|잠깐만|곧\s*(알려|보여|올려|정리|끝)|[할볼릴갈올들줄]게요|하겠습니다|진행합니다|시작합니다)/;
    var FIN = /(했어요|했습니다|끝났|마쳤|완료(했|됐|되었)|만들었|저장했|확인했|고쳤|바꿨|적었|남겼|올렸|못\s*했|실패|막혔|없어요|됐어요)/;
    function lastLine(say, r) {
      var b = String(say || "").replace(/```[\s\S]*?(```|$)/g, " ").trim();
      if (!b && r && typeof r.say === "string") b = r.say.trim();
      var S = b.split(/\n+/).reduce(function (a, ln) { return a.concat(ln.match(/[^.!?。…]+[.!?。…]*/g) || []); }, []).map(function (x) { return x.trim(); }).filter(function (x) { return x && !/^[•\-*·]+$/.test(x); });
      return S.length ? S[S.length - 1] : "";
    }
    /* 확인된 결과 뒤의 단순 다음 제안(「다음엔 표지를 볼게요」) — 「이제 2단계를 진행할게요」처럼 지금 하는 말은 아니다 */
    var NEXT = /^(다음(엔|에는|에|은|으로는?)\s|다음\s*(단계|차례|번)(에서|에는|엔|는|로|으로)?\s)/;
    function doneOk(r) {   /* report.done 에 실제로 끝난 결과(파일 · 한 일)가 있나 — 하는 중 말뿐인 한 일은 결과가 아니다 */
      return !!(r && Array.isArray(r.done) && r.done.some(function (d) {
        if (!d) return false;
        if (Array.isArray(d.files) && d.files.some(function (f) { return typeof f === "string" && f.trim(); })) return true;
        var w = typeof d.what === "string" ? d.what.trim() : ""; return !!w && !(PROG.test(w) && !FIN.test(w));
      }));
    }
    function danglingParts(say, r, C) {
      if (APV.test(say || "") || /```ask/.test(say || "") || (C && C.length)) return "";
      if (fixOf(r)) return "";
      if (r && (decs(r).length || (Array.isArray(r.review) && r.review.some(function (v) { return v && v.file; })) || quizOf(r))) return "";
      if (doneOk(r)) return "";
      var l = lastLine(say, r);
      if (!l || /[?？]\s*$/.test(l) || !PROG.test(l) || FIN.test(l)) return "";
      if (NEXT.test(l) && FIN.test(String(say || "").replace(/```[\s\S]*?(```|$)/g, " ").split(l)[0])) return "";
      return l;
    }
    function dangling(text) { var s = String(text || ""), R = rep(s); return danglingParts(R.say, R.r, cho(s)); }
    var RECHECK = "방금 답이 「하는 중」이라는 말에서 끝났어. 결과 폴더와 진행 기록에서 실제로 끝난 것과 아직 안 된 것을 확인해서 알려 줘. 승인이 필요한 일은 하지 말고, 확인된 결과와 다음 한 행동으로 끝내 줘.";
    /* 안내 단추는 data-wt-fill 을 쓰지 않는다 — 공용 단추는 입력칸을 덮어써서 쓰던 글이 지워진다. 그린 대화(data-tt-room)와 지금 대화가 같을 때만 WT.fill append(쓰던 글 뒤에 붙임 · 같은 글이 있으면 그대로 · 받는 이 그대로) */
    function endNoteHtml(l) {
      var room = typeof WT !== "undefined" && WT.cur ? WT.cur() || "" : "";
      return '<div class="wr nx tt-end" role="note"><h4>⚠ 이 답은 여기서 끝났어요 · 결과 미확인</h4><p>마지막 말이 「' + esc(cut(l, 40)) + '」예요. 그 뒤 결과는 이 대화에 저절로 오지 않아요 — 결과 · 진행 기록을 보거나 아래 단추로 확인을 요청해요.</p>' +
        '<div class="wt-cho"><button type="button" class="wt-pick" data-tt-refill="1" data-tt-room="' + esc(room) + '">결과 다시 확인하기 — 입력칸에 덧붙이기</button></div><p class="small muted">쓰던 글은 그대로 두고 끝에 붙여요. 보내기는 ↑ 로 직접 해요.</p></div>';
    }
    function refill(ev) {
      var b = ev && ev.target && ev.target.closest ? ev.target.closest("[data-tt-refill]") : null;
      if (!b || typeof WT === "undefined" || !WT.fill || !WT.cur) return false;
      var cur = WT.cur() || "";
      if (!cur || (b.getAttribute("data-tt-room") || "") !== cur) { if (typeof toast === "function") toast("다른 대화의 안내예요 — 그 대화를 열고 다시 눌러 주세요."); return false; }
      WT.fill(cur, RECHECK, { append: true });
      return true;
    }
    if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("click", refill);
    function endNote(turns) {
      var L = Array.isArray(turns) ? turns : [], x = L[L.length - 1];
      if (!x || x.role !== "assistant" || x.wait || x.err || !x.content || (typeof WT !== "undefined" && WT.busy && WT.busy())) return "";
      var l = dangling(x.content); return l ? endNoteHtml(l) : "";
    }
    return { adId: adId, doc: doc, dirName: dirName, pwPath: pwPath, adPath: adPath, pw: pw, ad: ad, homeLines: homeLines, sayRun: sayRun, wait: wait, approve: approve, BTN: BTN, APV: APV,
      SOLVE: SOLVE, FLOW: FLOW, history: history, openLines: openLines, dangling: dangling, danglingParts: danglingParts, endNote: endNote, endNoteHtml: endNoteHtml, refill: refill, RECHECK: RECHECK };
  })();
