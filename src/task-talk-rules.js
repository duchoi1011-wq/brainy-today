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
    var REPORT_PW = '{"say":"무엇을 했는지 한 줄","done":[{"part":"단계 이름","what":"한 일 짧게","files":["1 방문 스크립트 초안.md"]}],"review":[{"file":"1 방문 스크립트 초안.md","look":"동욱이 이 파일에서 볼 것 한 줄"}],"next":"다음 한 걸음 한 줄","decide":[{"q":"동욱이 정할 것","pick":["고를 것 1","고를 것 2"]}]}';
    var REPORT_AD = '{"say":"무엇을 했는지 한 줄","done":[{"part":"단계 이름","what":"한 일 짧게","files":["1 키워드 성과 표.md"]}],"review":[{"file":"1 키워드 성과 표.md","look":"동욱이 이 파일에서 볼 것 한 줄"}],"next":"다음 한 걸음 한 줄","decide":[{"kind":"work","q":"동욱이 정할 것","pick":["고를 것 1","고를 것 2"]}]}';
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
        "- 태스크를 끝낼 때(또는 동욱이 「보고서」라고 하면) 같은 폴더에 「보고서.md」를 쓴다: 한 일 · 만든 것(파일 이름) · 완료 기준 대조(충족 근거 / 미충족 / 확인 불가) · 밖으로 나간 것(승인받은 줄만) · 동욱이 정한 것 · 배운 것 한 줄 · 다음 한 걸음.",
        "- 하는 동안의 동작(읽기 · 쓰기 · 실행 · 스킬)은 앱이 「지금 하는 것」으로 저절로 보인다. 답은 줄글로 쓰지 않는다 — 글은 한두 줄만 쓰고, 맨 끝에 보고 블록을 꼭 붙인다(승인 블록이 있으면 그 앞에). 앱이 카드(한 일 · 검토할 것 · 다음 · 내가 정할 것)로 그리고, 정할 것·검토할 것은 첫 화면 「내 차례」에 올린다:",
        "```report", REPORT_PW, "```",
        "  · files·file 은 이 태스크 결과 폴더 안 파일 이름. 없는 칸은 빈 배열·빈 글. 묻기만 한 말에 답할 때도 블록을 붙인다(done 은 비움). 동욱이 골라야 다음으로 갈 수 있으면 decide 에 꼭 넣는다 — 글 속 질문만으로 두지 않는다."];
    }
    /* 광고 실습 과 — o { id, name(과 이름 = 태스크 이름), crit [{box, t}], where, media(사진 메모 줄), rule(설명하는 법 줄) } */
    function ad(o) {
      var where = o.where || "광고 실습 앱 교과서 「" + o.id + " " + o.name + "」 과 화면 본문에 있는 대화 칸";
      return ["[광고 실습 — 같이 하기 칸] 동욱은 지금 " + where + "에서 너와 실습하고 있다(폰일 수 있음). 이 칸이 일하는 자리다 (2026-12-05 동욱 「너가 하게 한다고 그걸 될때까지 보는 걸로만 그치지 않고 내가 하고 있는 상황을 직관적으로 보고 보고서나 결과들을 확인할수 있도록」).",
        "- 한국어 해요체. 설명 · 개념 · 「왜」「어디서」 질문은 아래 [설명하는 법]대로 충분히 설명한다. 이 과 결과 폴더 캡처는 ```사진 블록 · ![설명](파일 이름)으로 보일 수 있다.",
        o.media || "", o.rule || "",
        "- 광고 계정(입찰 · 예산 · 켜기/끄기 · 키워드 · 문구)을 바꾸기 전에는 바꾸지 말고, 답 맨 끝에 승인 블록을 넣고 멈춘다 — 앱이 노란 승인 카드(승인 · 고쳐 줘 · 하지 마)로 그린다. 모양: 첫 줄 ```approve · 둘째 줄 「제목: 무엇을 바꾸나」 · 다음 줄부터 한 줄에 하나 「항목 · 지금 · 바꿀 값 · 이유」 · 끝 줄 ```. 동욱이 「승인」이라고 답한 줄만 바꾸고, 바꾼 뒤 무엇이 바뀌었는지 한 줄씩 알린다.",
        "- 이 과의 결과 폴더: 볼트 「" + adPath(o.id, o.name) + "/」 (없으면 만든다). 실습하며 만든 것(데이터 표·계산·초안·캡처)은 하나도 빠짐없이 이 폴더에 파일로 저장한다 — 동욱이 이 과 화면 「진행·결과」와 이 대화 칸 답 아래에서 몇 초 안에 미리보기로 본다. 파일 이름은 사람이 알아보게(예: 「1 키워드 성과 표.md」).",
        "- 단계를 하나 끝낼 때마다 이 폴더의 「진행.md」 맨 위에 한 줄을 더한다: 시각 · 한 단계 · 만든 파일 이름 · 다음 단계.",
        "- 결과 폴더 과정.md에 작업한 페이지·결과·캡처 파일을 연결한다. 계획과 완료를 구분한다. 검증했다는 답이나 사용자의 짧은 확인만으로 완료를 쓰지 않는다.",
        "- 완료 기준 원문과 번호(box, 0부터): " + JSON.stringify((o.crit || []).map(function (k) { return { box: k.box, criterion: k.t }; })),
        "- 과정.md 형식: JSON 코드 블록으로 version:1, lesson:과 ID, steps:[{box:관련 완료 기준 번호(미연결이면 생략),title,status,page,time,result:실제 결과 한 문장,lessonPoint:배울 점 한 문장,files:[파일명]}], checks:[{id:고유 영문 ID,box:번호,criterion:원문,verified:true,file:근거 파일명,result:검증한 결과}]. 기존 단계와 검증 ID는 보존한다. 확인 가능한 결과가 있는 기준만 checks에 넣는다.",
        "- 과를 끝낼 때(또는 동욱이 「보고서」라고 하면) 같은 폴더에 「보고서.md」를 쓴다: 한 일 · 만든 것(파일 이름) · 완료 기준 대조(충족 근거 / 미충족 / 확인 불가) · 바꾼 광고 설정(승인받은 줄만) · 확인 질문과 동욱의 답 · 배운 것 한 줄 · 다음 과.",
        "- 하는 동안의 동작(읽기 · 쓰기 · 실행 · 스킬)은 앱이 「지금 하는 것」으로 저절로 보인다. 진행 보고는 줄글로 늘이지 않는다 — 한두 줄 + 필요하면 흐름 · 표 하나. 설명 질문의 답은 [설명하는 법]대로 자세히 쓰고 보고 블록을 붙이지 않는다. 실습을 진행했거나(읽기 · 쓰기 · 실행) 정할 것 · 복습 문제 · 검토할 파일이 있는 답에만 맨 끝에 보고 블록을 붙인다(승인 블록이 있으면 그 앞에). say 는 본문을 되풀이하지 않는 한 줄. 앱이 카드(한 일 · 검토할 것 · 다음 · 내가 정할 것)로 그리고, 정할 것·검토할 것은 첫 화면 「내 차례」에 올린다:",
        "```report", REPORT_AD, "```",
        "  · files·file 은 이 과 결과 폴더 안 파일 이름. 없는 칸은 빈 배열·빈 글. 동욱이 골라야 다음으로 갈 수 있으면 decide 에 꼭 넣는다 — 글 속 질문만으로 두지 않는다."].filter(Boolean);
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
      var m = APV.exec(text); if (!m) return null;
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
    return { adId: adId, doc: doc, dirName: dirName, pwPath: pwPath, adPath: adPath, pw: pw, ad: ad, homeLines: homeLines, sayRun: sayRun, wait: wait, approve: approve, BTN: BTN, APV: APV };
  })();
