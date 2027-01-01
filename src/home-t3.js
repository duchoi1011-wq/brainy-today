  /* ---------- 🧵 T3 Code와 함께하기 (2026-12-14 처음 · 2026-12-18 동욱 「태스크 · 프로젝트마다 T3 Code와 함께하기 또는 ○○ 앱에서 진행을 홈에서 골라, 내용 확인 · 컨펌 뒤 바로 넘긴다」
       · 2026-12-18 다시 — 동욱 「브레이니에서 티스리로 넘어가는 거 너무 이상하게 진행하고 있어 지금 직관적이지도 않고 제대로 넘어가지도 않고 있어」)
     · 고르기: 태스크 줄(오늘 · 프로젝트 탭)과 프로젝트 상세 머리에서 「🧵 T3 Code와 함께하기」 / 「○○ 앱에서 진행」. 동욱이 정한 방법(marks/prio.how)이 먼저,
       없으면 추천 — 개발 · 자동화 · 복잡한 일은 T3, 학습 · 단계별 실습은 그 앱의 그 자리. 어느 쪽이든 다른 쪽 단추도 늘 있다.
     · 넘기기는 두 번 누름: 「🧵 T3 Code와 함께하기」 → 넘길 내용 요약(일 · 프로젝트 · 상태 · 다음 걸음)을 보고 → 「✓ 확인 — … 열기」 한 번이 바로 T3 초안을 연다.
       (예전의 「확인 — 링크 만들기」 → 링크 누르기 중간 단계는 뺐다.) 칸을 열기 전엔 링크가 없다.
     · 프로젝트: 앱 · 웹 링크 모두 단일 T3 프로젝트 「일진행」으로 — 공식 repo=owner/repo 방식, 주소는 repo 가 먼저 · prompt 가 다음(T3_REPO 한 상수). 사람에게 프로젝트를 고르라고 요구하지 않는다.
     · 먼저 보이는 길은 맥 · 폰(터치) 모두 앱 직접 열기 — 공식 프롬프트 링크(https://t3.codes/docs/prompt-links · 공식 웹 버튼의 실제 href 도 t3code://new?…):
       t3code://new?repo=<owner/repo>&prompt=<전체 글> — 새 탭 · 중간 웹(Open in app) 없이 실제 a 링크를 누르면 바로 앱 초안. 글이 기기 안에서만 간다. 레이블은 기기별로(맥 / 폰 T3 앱).
       보조(앱이 안 열릴 때만) https://app.t3.codes/new?repo=<owner/repo>&prompt=<짧은 글> — 웹 주소에 실리므로 일 이름 · 사람 이름을 싣지 않고
         작업실 찾기 번호와 노트를 찾는 방법만 싣는다. T3(맥)가 딱 하나일 때만 이어 간다.
       안 열리면: 같은 칸에 보조 웹 단추와 「글 복사」(→ T3 새 대화에 붙여 넣기)가 늘 있다.
       T3는 글 8,000자까지 받는다(넘으면 안 엶 → T3_MAX 7,500) · 자동 전송은 없다 — 초안에서 보내기(Send)를 눌러야 시작.
     · 확인은 본 내용 그대로에만: 칸을 연 순간의 글(S.t3Seen)과 지금 글이 다르면(중요도 · 다음 걸음 …) 열기 단추 대신 「바뀐 내용 확인」. 누를 때도 링크 글이 본 글과 같은지 다시 본다.
       칸을 닫았다 열거나 다른 화면으로 가면 처음부터.
     · 누른 뒤: 누른 시각을 marks/prio.sent 에 — 줄에 「🧵 초안 열기 요청 M/D HH:MM」(한국 시각, 누른 것이지 보낸 것이 아님).
       화면을 떠났으면 「T3 쪽으로 넘어갔어요」, 아니면 안 열렸을 때 할 일을 보인다 — 안 열렸다고 단정하지 않는다(브라우저가 「앱 열기 허용?」을 묻는 동안엔 화면이 그대로다).
     · 넘긴 글: 홈에서 확인한 범위(그 일과 완료 기준) 안에서는 T3가 다시 묻지 않고 진행 · 검증, 발송 · 게시 · 결제 · 공개 배포 · 지우기만 따로 확인.
       끝나거나 멈추면 태스크 노트(status · 완료 기준 · 로그)와 메모리.md 에 상태 · 결과 · 다음 걸음 — 밤 점검 · 동기화로 홈 태스크 줄에 다시 보인다.
     · 여러 개 한꺼번에(아래 「🧵 여러 일 한꺼번에 T3로」): 고르고 → 넘길 내용 보기 → 일마다 「✓ 확인 — 열기」 한 번씩(브라우저가 한 번에 앱 하나만 연다).
     · 넘길 일 종류(2026-12-19 넓힘 — 동욱 「결산과 예약 후크등을 … 컴펌하는 칸 … 앱이나 t3로 바로가게」): task(태스크 · 열쇠 = 태스크 key) · proj(프로젝트 · p:<이름>)
       · alert(오늘 탭 ✅ 확인 · 컨펌의 예약 · 후크 한 줄 · al:<sync/alerts id>) · settle(그 칸의 결산 묶음 · st:ledger). 확인 칸 · 열기 · 복사 · 바뀐 내용 확인 · 누른 시각(marks/prio.sent — 문서 통째 JSON 이라 열쇠의 : · . 도 그대로 된다)은 모두 같은 길.
       웹 보조 글에는 alert 는 id 의 SHA-1 앞 10자와 찾는 방법만, settle 은 고정 문장만(결산 글 · 예약 이름을 웹 주소에 싣지 않는다).
     · ask(2026-12-20 동욱 「내가 직접 상황을 물어보게」 — 「확인」 탭 💬 묻기 · 열쇠 aq:<sync/alerts id | settle | all>): 내가 쓴 질문 + 그 줄 맥락(결과 · 근거 · 설명).
       답만 하는 초안 — 읽고 확인까지, 고치기 · 다시 돌리기 · 설정 바꾸기는 제안으로만. 질문 글은 웹 주소에 싣지 않는다(웹 길은 찾기 번호만, 질문은 초안에 직접). ---------- */
  var T3_MAX = 7500;   /* T3 프롬프트 링크 한도 8,000자보다 조금 아래 */
  /* 단일 T3 프로젝트 「일진행」 — 공식 repo=owner/repo 방식. 앱 · 웹 링크 모두 같은 repo, 순서는 repo → prompt.
     일진행을 찾는 용도로만 쓰는 빈 저장소. 이 연결로 업무 파일을 올리지 않는다. */
  var T3_REPO = "duchoi1011-wq/brainy-handoff";
  var T3_WEB = "https://app.t3.codes/new?repo=" + encodeURIComponent(T3_REPO) + "&prompt=", T3_APP = "t3code://new?repo=" + encodeURIComponent(T3_REPO) + "&prompt=";
  var T3_PJ = "T3의 「일진행」에서 열어요. 내용을 확인하고 보내세요.";   /* 프로젝트를 고르라고 요구하지 않는다 — 링크가 repo 로 「일진행」을 정한다 */
  var T3_REC = /개발|코드|자동화|스크립트|버그|배포|빌드|연동|API|설정|마이그|대시보드|봇|크롤|동기화|앱 (만들|고치)|기능|데이터 정리|분석|리팩/i;
  var APP_REC = /강의|실습|수강|Part\s*\d|CH\s*\d|단어|암기|외우|연습|훈련|운동|자세|복습|말하기/i;
  var LEARN_KEYS = ["course", "ad", "vocab", "palace", "bigrock", "pose", "shortcuts"];
  function t3Touch() { return (navigator.maxTouchPoints > 1 && !/Windows/.test(navigator.userAgent)) || matchMedia("(pointer:coarse)").matches; }
  /* 진행 방법 — 정한 것 › 추천. { how: "t3" | "app", why, set: 직접 정했나 } */
  function howOf(t) {
    var v = ((S.prio && S.prio.how) || {})[t.key];
    if (v === "t3" || v === "app") return { how: v, why: "직접 정함", set: true };
    var tx = t.title + " " + (t.next || ""), ta = taskApp(t);
    if (APP_REC.test(tx) || (ta.app && LEARN_KEYS.indexOf(ta.app.key) >= 0)) return { how: "app", why: "학습 · 단계별 실습은 " + (ta.app ? appLabel(ta.app, t) : "그 앱") + "에서" + (ta.ad ? " (작업실이 이어 둔 과)" : ""), set: false };
    if (T3_REC.test(tx) || !ta.app || ta.app.key === "pw") return { how: "t3", why: "개발 · 자동화 · 여러 단계 일은 T3와 함께", set: false };
    return { how: "app", why: ta.app.name + "에서 하는 일", set: false };
  }
  /* 열쇠 — pw_app.py key(): sha1(이름)[:10]. 이름은 공백 한 칸(tkey 와 같게) · NFC */
  function t3Key(name) {
    var b = new TextEncoder().encode(String(name || "").normalize("NFC"));
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error("no subtle"));
    return crypto.subtle.digest("SHA-1", b).then(function (h) { return Array.prototype.map.call(new Uint8Array(h), function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join("").slice(0, 10); });
  }
  /* 넘길 일 — 태스크(지도 모델 t) 또는 프로젝트(snapshot 프로젝트 p) */
  function t3ItTask(t) { return { k: t.key, kind: "task", t: t, name: t.key }; }
  function t3ItProj(p) { return { k: "p:" + p.name, kind: "proj", p: p, name: p.name }; }
  function t3ItAlert(x) { return { k: "al:" + x.id, kind: "alert", x: x, name: x.id }; }   /* name(=id)의 SHA-1 앞 10자가 웹 보조 글의 찾기 번호 */
  function t3ItSettle() { return { k: "st:ledger", kind: "settle", name: "st:ledger" }; }
  /* 질문 — id: 예약 · 후크 줄 id · settle(결산) · all(전체 상황). 질문 글은 S.cfQ[id] (home-confirm.js 의 묻기 칸) */
  function t3ItAsk(id) {
    var x = id === "settle" || id === "all" ? null : ALERTS.norm(S.alDoc).filter(function (z) { return z.id === id; })[0];
    if (id !== "settle" && id !== "all" && !x) return null;
    return { k: "aq:" + id, kind: "ask", id: id, x: x || null, name: x ? x.id : "aq:" + id };
  }
  function t3AskQ(it) { return String((S.cfQ || {})[it.id] || "").trim().slice(0, 1000); }
  function t3AskWhat(it) { return it.x ? (it.x.kind === "hook" ? "후크 · " : "예약 · ") + it.x.title : it.id === "settle" ? "결산" : "전체 상황(결산 · 예약 · 후크)"; }
  /* 결산 묶음 재료 — 열린 결산 대기(ledgerOpen) · 새 점검 결과(repFresh), 둘 다 brainy-home.html 의 같은 함수 */
  function t3SettleData() { return { led: ledgerOpen(), rep: repFresh() }; }
  /* 예약 · 후크 한 줄이 어디서 왔나 — 종류별로 볼 곳(경로는 맥 기준 · 이름표는 id 에서) */
  function t3AlertRead(x) {
    var tail = x.id.replace(/^[a-z0-9]+:/, "");
    if (x.kind === "launchd") return ["맥 `~/Library/LaunchAgents/" + tail + ".plist` 와 그 plist 의 StandardOutPath · StandardErrorPath 로그 끝부분", "`launchctl list " + tail + "` 의 마지막 종료 코드"];
    if (x.kind === "claude") return ["Claude 예약 작업 id 「" + tail + "」 — 볼트 `.claude/scripts/cw_app.py` 의 `_task_file()` 이 가리키는 예약 목록과 그 예약의 마지막 실행 세션"];
    if (x.kind === "t3") return ["T3 Code 예약 작업 task_id 「" + tail + "」 — 맥 `~/.t3/userdata/statev2.sqlite` 의 scheduled_tasks(`sqlite3 -readonly` 로 읽기만) 마지막 실행 상태와 그 실행 스레드"];
    if (x.kind === "hook") return ["`~/.claude/settings.json` 의 hooks 에서 이 장치(" + tail + ")가 걸린 자리와 그 스크립트(`~/.claude/tools/`)", "오류 기록 `~/.claude/usage/hook-errors.log` 의 이 장치 줄"];
    return [];
  }
  /* 지금 상태 · 설명 · 다음 걸음 — home-map.js 의 작업실 데이터(stLive · whatOf · nextOf · critCount · pwLast) 그대로 */
  function t3St(t) { return stLive(t); }
  function t3OpenTasks(p) { return tasksAll().filter(function (x) { return x.group === p.name && t3St(x) !== "done"; }); }
  function t3Cnt(t) { return critCount(t); }
  function t3What(t) {
    var w = whatOf(t), x = pwOf(t), tx = (w && w.tx) || (x && String(x.why || "").trim()) || "";
    return tx ? clip(noT(tx), 300) : "";
  }
  function t3Next(t) { if (t3St(t) === "done") return ""; var n = nextOf(t); return n && !n.all ? noT(n.tx) : ""; }   /* 옛 t.next 로 되돌아가지 않는다 — 다 끝났거나 없으면 비움 */
  function t3Last(t) { var l = pwLast(t); return l && l.tx ? (l.d ? l.d.slice(5).replace("-", "/") + " " : "") + clip(noT(l.tx), 140) : ""; }
  function t3State(t) { var st = t3St(t), c = t3Cnt(t); return (ST_KO[st] || t.status || "—") + (t.due ? " · 기한 " + t.due : "") + (c.N ? " · 완료 기준 " + c.n + "/" + c.N : "") + (prioOf(t) ? " · 중요도 " + prioOf(t) + " " + PRIO[prioOf(t)] : ""); }
  /* 진행 방식 — who: 맥 앱 글은 「동욱이」, 웹 주소에 싣는 짧은 글은 사람 이름 없이 「사용자가」 */
  /* kind: task · proj 는 태스크 노트 기준, alert · settle 은 태스크 노트가 없어 그 종류에 맞는 마무리(메모리.md · 결산 원장) */
  function t3Rule(who, kind) {
    if (kind === "ask") return [who + " Brainy 홈 「확인」 탭에서 질문을 쓰고 「확인」을 눌러 이 초안을 열었어요. 질문에 답만 해요 — 기록 · 설정 · 로그를 읽어 확인하는 것까지만 하고 다시 묻지 않아요.",
      "고치기 · 다시 돌리기 · 설정 바꾸기 · 예약 켜고 끄기 · 밖으로 보내기는 하지 않아요. 고칠 것이 보이면 답 끝에 「고칠 것 제안」으로만 적고, " + who + " 정하면 그때 진행해요.",
      "답은 짧게: 한 줄 결론 → 확인한 근거(어느 기록 · 몇 시) → 확인 못 한 것 → (있으면) 고칠 것 제안."];
    var R = [who + " Brainy 홈에서 넘길 내용을 보고 「확인」을 눌러 이 초안을 열었어요. 확인한 범위(" + (kind === "alert" ? "아래 예약 · 후크 한 줄의 원인 찾기 · 고치기 · 다시 돌려 확인" : kind === "settle" ? "아래 결산 대기 · 점검 결과 정리" : "아래 일과 그 완료 기준") + ") 안에서는 다시 묻지 말고 맥락을 읽은 뒤 바로 진행하고 스스로 검증해요.",
      "따로 확인받을 것: 밖으로 나가는 것(발송 · 게시 · 공개 배포) · 결제 · 지우기처럼 되돌리기 어려운 일 — 그 직전에만 묻기."];
    R.push("실제 업무를 마친 답에는 결과·검증 뒤 피드백 고리 §6대로 ‘어떤 스킬을 개선할까요?’를 한 번 묻고 추천 1~3개·복수 선택·0 그대로 마감을 보여 줘요. 진행 중·이번 수정만·선택 반영 직후에는 생략하고, 선택 전에는 바꾸지 않아요. " + (typeof TOPEN !== "undefined" ? TOPEN.scopeRule : "상위 절차와 다른 부서 스킬·새 자동화도 살펴요."));
    if (kind === "alert") return R.concat(["기존 예약을 다시 실행해서 발송 · 게시 · 데이터 변경이 일어날 수 있으면 먼저 확인받아요. 예약 작업을 새로 등록하거나 끄고 켜는 일, 설정 파일(settings.json · plist)을 바꾸는 일은 고칠 곳과 이유를 한 줄로 보여 주고 확인받은 뒤에만 해요.",
      "끝나거나 멈추면: 원인 · 고친 것 · 다시 돌린 결과 · 다음 걸음을 에이전트 볼트 해당 프로젝트 `메모리.md` 에 적어요(어느 프로젝트인지는 INDEX.md 에서 찾고, 없으면 없다고 말해요). 다음 실행 결과는 Brainy 홈 「✅ 확인 · 컨펌」 칸에 다시 떠요."]);
    if (kind === "settle") return R.concat(["결산 대기는 한 번에 한 항목씩 — 뜻 · 왜 올라왔는지 · 추천(응 / 고쳐서 / 나중에 / 빼)과 근거를 짧게 말하고, " + who + " 정한 것만 반영해요. 정하지 않은 항목은 그대로 둬요.",
      "끝나거나 멈추면: 정한 것 · 남은 것을 결산 원장에 반영하고 에이전트 볼트 해당 프로젝트 `메모리.md` 에 한 줄 남겨요. 반영되면 Brainy 홈 「✅ 확인 · 컨펌」의 결산 대기 수가 줄어요."]);
    if (kind === "task") R = R.concat(["같은 일 이어하기: 시작 전에 T3에서 위 「같은 일 번호」(wk-…)로 기존 스레드를 찾아요. 진행 중인 스레드가 있으면 새로 진행하지 말고 그 스레드와 상태만 알려 주고 멈춰요(중복 실행 금지). 끝난 스레드가 있으면 그 결과를 먼저 읽고 이어서 해요. 새로 시작하면 첫 답 첫 줄에 그 번호를 적어요.",
      "결과 보고: 끝나거나 멈추면 이 스레드 답 끝에 「같은 일 번호 · 한 일 · 확인한 결과와 근거 · 다음」을 적어요. 초안 열기(요청) · 실행 · 결과는 서로 다른 것으로 적고, 실행하지 않은 것을 결과로 쓰지 않아요. 태스크 노트에 남길 로그 줄은 /log 후보에 같은 일 번호를 넣어 보여 줘요 — Brainy 홈은 그 번호가 적힌 로그만 이 일의 T3 기록으로 보여 줘요."]);
    return R.concat([
      "완료 기준 체크: 노트 원문 · 앱에서 체크해 반영 대기 중인 것 · 실제 결과를 대조해, 직접 확인한 기준만 체크 후보로 올려요. 결과가 불분명하면 후보로 올리지 않아요. 체크하지 못한 항목 · 막힌 이유 · 다음 행동은 답에 적어요.",
      "같은 일 번호 · 프로젝트 · 제목을 대조한 뒤 이번에 정해진 업무 변경만 기존 태스크에 기록 후보로 올리고 반영 여부를 확인해요. 단순 대화로 완료 처리하거나 새 일을 만들지 않아요. 초안 · 스레드를 연 것만으로 동기화 · 실행된 것으로 적지 않아요.",
      "기준이 전부 체크돼도 상태를 자동으로 완료 처리하지 않아요 — 결과와 최근 로그에 남은 일이 없는지 대조해 마무리를 확인한 뒤에만 끝내요.",
      "끝나거나 멈추면: 볼트 태스크 노트에 넣을 것(status · 완료 기준 체크 · 로그 한 줄)은 /log 후보로 보여 주고 " + who + " 확인한 것만 넣어요 — 확인 전에는 태스크 노트 · 로그를 직접 고치지 않아요. 상태 · 결과 · 다음 걸음은 그 프로젝트 `메모리.md` 작업 기록에 남겨요."]);
  }
  /* 한도(T3_MAX)를 넘으면 가변 부분(완료 기준 · 열린 태스크 목록)만 줄인다 — 규칙 · 읽을 것 · 원문 위치(tail)는 늘 온전히. 한 글자(서로게이트 쌍)는 반으로 자르지 않는다 */
  function t3Clip(s, n) { if (s.length <= n) return s; var c = s.slice(0, Math.max(n - 1, 0)); if (/[\uD800-\uDBFF]$/.test(c)) c = c.slice(0, -1); return c + "…"; }
  /* items: 한 줄씩의 목록, 생략하면 「외 N개 생략」을 알린다. 한도 안에 하나도 못 넣어도 생략 수는 남긴다 */
  function t3Fill(items, budget, omitTx) {
    var out = [], used = 0, i, line, left;
    for (i = 0; i < items.length; i++) {
      left = items.length - i - 1;
      line = items[i];
      if (used + line.length + 1 + (left ? omitTx(left).length + 1 : 0) > budget) {
        if (!out.length && budget - omitTx(items.length).length - 2 > 20) { out.push(t3Clip(line, budget - omitTx(items.length).length - 2 - 30) + " (길어서 줄임 — 노트 원문에서 확인)"); i++; }   /* 첫 줄이 너무 길면 그 줄만 줄여 넣는다 */
        break;
      }
      out.push(line); used += line.length + 1;
    }
    if (i < items.length) out.push(omitTx(items.length - out.length));
    return out;
  }
  /* 남은 완료 기준 — critLive 의 원문 순서 그대로. 다음 걸음과 정확히 같은 기준은 거기서 이미 쓰므로 빼고, 다 체크됐는데 상태가 열려 있으면 마무리 대조를 안내 */
  function t3CritItems(t) {
    var C = critLive(t), st = t3St(t); if (!C.length || st === "done") return { head: "", items: [] };
    var nx = t3Next(t).normalize("NFC").trim(), open = C.filter(function (c) { return !c.done; });
    if (!open.length) return { head: "완료 기준: 전부 체크됨(" + C.length + "/" + C.length + ") — 그래도 상태가 열려 있어요. 결과와 최근 로그에 남은 일이 없는지 대조한 뒤 마무리를 확인해요.", items: [] };
    var rest = open.filter(function (c) { return !(nx && noT(c.t).normalize("NFC").trim() === nx); });
    return { head: "남은 완료 기준 " + open.length + "/" + C.length + "개 (노트 원문 순서" + (C.some(function (c) { return c.pend; }) ? " · 앱에서 변경한 항목 포함" : "") + ")" + (rest.length < open.length ? " — 「다음 걸음」과 같은 1개는 위에 있어 뺐어요" : "") + ":",
      items: rest.map(function (c) { return (c.sub ? "   · " : "- [ ] ") + noT(c.t); }) };
  }
  function t3Prompt(it) {
    var L = ["Brainy 홈에서 넘긴 일이에요.", ""], V = { head: "", items: [] }, T = [], omitTx = "태스크 노트 원문에서 확인해요";
    if (it.kind === "ask") {
      var aq = t3AskQ(it), ax = it.x, inf = ax ? ALERTS.infoOf(ax, S.alInfo) : null;
      L = ["Brainy 홈 「확인」 탭에서 넘긴 질문이에요.", "", "질문: " + (aq || "(비어 있음)"), "", "맥락(홈에 보이던 것):", "- 대상: " + t3AskWhat(it)];
      if (ax) {
        L.push("- 종류: " + ALERTS.kindLabel(ax.kind) + (ax.when ? " · 언제: " + ax.when : ""));
        L.push("- " + ALERTS.lastLabel(ax) + ": " + (ax.last ? kstText(ax.last) + " (한국 시각)" + (ALERTS.lastIsLog(ax) ? " — 로그 파일이 바뀐 시각이라 실제 실행 시각과 다를 수 있어요" : "") : "기록 없음") + " · 결과: " + ax.ok + (ax.note ? " — " + ax.note : ""));
        if (inf.what) L.push("- 하는 일: " + inf.what);
        if (inf.reason) L.push("- 왜 하는지: " + inf.reason);
        if (inf.src) L.push("- 홈이 읽은 근거: " + inf.src);
        T.push("", "읽을 것", "1. 볼트 `.claude/scripts/alerts_app.py` 가 모은 항목 id 「" + ax.id + "」 — 맥에서 `python3 alerts_app.py` 로 지금 상태를 다시 모아 봐요(읽기만)");
        t3AlertRead(ax).forEach(function (r, i) { T.push((i + 2) + ". " + r); });
      } else if (it.id === "settle") {
        var SD = t3SettleData();
        L.push("- 결산 대기 " + SD.led.length + "개 · 새 점검 결과 " + SD.rep.length + "개" + (S.ledger && S.ledger.updatedAt ? " · 결산 원장 " + kstText(S.ledger.updatedAt) + " 기준" : ""));
        V = { head: "결산 대기 목록:", items: SD.led.map(function (z) { return "- " + z.n + "번 " + String(z.text || ""); }) };
        omitTx = "결산 원장 원문에서 확인해요";
        T.push("", "읽을 것", "1. 볼트 `3_Action/결산 원장.md` — 결산 대기 원문과 왜 올라왔는지(읽기만)", "2. 볼트 `.claude/scripts/alerts_app.py` 로 하루 결산 · 결산 되살리기 예약의 마지막 결과(읽기만)");
      } else {
        var GA = ALERTS.groups(S.alDoc, S.alMarks), all = GA.sched.fresh.concat(GA.hook.fresh, GA.sched.done, GA.hook.done, GA.sched.quiet, GA.hook.quiet), SD2 = t3SettleData();
        L.push("- 결산 대기 " + SD2.led.length + "개 · 새 점검 결과 " + SD2.rep.length + "개 · 예약 · 후크 " + all.length + "줄(새 결과 " + (GA.sched.fresh.length + GA.hook.fresh.length) + ")" + (S.alDoc && S.alDoc.updatedAt ? " · 맥이 본 시각 " + kstText(S.alDoc.updatedAt) : ""));
        V = { head: "예약 · 후크 목록(확인할 것 먼저):", items: all.map(function (z) { return "- [" + z.ok + "] " + ALERTS.kindLabel(z.kind) + " · " + z.title + (z.last ? " · " + ALERTS.lastLabel(z) + " " + kstText(z.last) : "") + (z.note ? " — " + z.note : ""); }) };
        omitTx = "맥에서 `python3 alerts_app.py` 로 전체를 봐요";
        T.push("", "읽을 것", "1. 맥에서 볼트 `.claude/scripts/alerts_app.py` 를 돌려 지금 상태 전체(읽기만)", "2. 결산은 볼트 `3_Action/결산 원장.md`(읽기만)");
      }
    } else if (it.kind === "alert") {
      var x = it.x, bad = ALERTS.needs(x);
      L.push("일(" + (x.kind === "hook" ? "후크 — 자동으로 도는 검사" : "예약 작업") + " 확인): " + x.title);
      L.push("종류: " + ALERTS.kindLabel(x.kind) + (x.when ? " · 주기: " + x.when : ""));
      L.push(ALERTS.lastLabel(x) + ": " + (x.last ? kstText(x.last) + " (한국 시각)" + (ALERTS.lastIsLog(x) ? " — 로그 파일이 바뀐 시각이라 실제 실행 시각과 다를 수 있어요" : "") : "기록 없음") + " · 결과: " + x.ok);
      if (x.note) L.push("메모: " + x.note);
      L.push("할 일: " + (bad ? "기록에서 " + (x.ok === "기다림" ? "무엇을 기다리는지" : "실패한 원인") + "을 찾아 고치고, 다시 돌려 결과가 정상인지 확인해요."
        : x.ok === "성공" ? "결과가 실제로 맞게 나왔는지(만든 파일 · 올린 문서 · 로그 끝)를 보고, 이상 없으면 그렇다고만 알려 줘요. 고칠 것이 없으면 아무것도 바꾸지 않아요."
        : "지금 상태(" + x.ok + ")가 맞는지 기록으로 확인하고, 멈췄거나 결과를 못 읽은 이유가 있으면 찾아 알려 줘요."));
      T.push("", "읽을 것", "1. 볼트 `.claude/scripts/alerts_app.py` 가 모은 항목 id 「" + x.id + "」 — 맥에서 `python3 alerts_app.py` 로 지금 상태를 다시 모아 봐요");
      t3AlertRead(x).forEach(function (r, i) { T.push((i + 2) + ". " + r); });
      T.push((t3AlertRead(x).length + 2) + ". 에이전트 볼트 `INDEX.md` 에서 이 일의 프로젝트를 찾아 `프로젝트/<이름>/PROJECT.md` → `메모리.md` 순서로 읽기 (없으면 없다고 말하고 위 기록만으로 진행)");
    } else if (it.kind === "settle") {
      var D = t3SettleData();
      L.push("일: 결산 같이 정리 — 결산 대기 " + D.led.length + "개 · 새 점검 결과 " + D.rep.length + "개");
      if (S.ledger && S.ledger.updatedAt) L.push("결산 원장 기준: " + kstText(S.ledger.updatedAt) + " (한국 시각)");
      if (D.rep.length) { L.push("새 점검 결과:"); D.rep.forEach(function (r) { L.push("- " + (r.date ? r.date.slice(5).replace("-", "/") + " " : "") + clip(String(r.title || r.kind || ""), 80)); }); }
      if (D.led.length) V = { head: "결산 대기 " + D.led.length + "개 (결산 원장 · 아직 답하지 않은 것):", items: D.led.map(function (x) { return "- " + x.n + "번 " + String(x.text || ""); }) };
      omitTx = "결산 원장 원문에서 확인해요";
      T.push("", "읽을 것", "1. 볼트 `3_Action/결산 원장.md` — 결산 대기 원문과 왜 올라왔는지", "2. 새 점검 결과는 볼트의 그 점검 노트(Brainy 홈 기록 탭 「제안·점검」에 같은 것이 떠요)",
        "3. 에이전트 볼트 `INDEX.md` 에서 관련 프로젝트를 찾아 `PROJECT.md` → `메모리.md` (없으면 없다고 말하고 볼트 노트만으로 진행)");
    } else if (it.kind === "task") {
      var t = it.t, hub = t.proj || t.raw;
      L.push("일(태스크): T-" + t.title);
      if (t3What(t)) L.push("무슨 일: " + t3What(t));
      if (hub) L.push("프로젝트: " + hub);
      L.push("상태: " + t3State(t));
      if (t3Last(t)) L.push("최근 기록: " + t3Last(t));
      if (t3Next(t)) L.push("다음 걸음: " + t3Next(t));
      var hc = typeof thCtx === "function" ? thCtx(t.title) : "";   /* 💬 업무 대화 분류 — 전문방 · 스킬 · 팀 지침 · 검수 자리 · 같은 일 번호(home-talkhub.js) */
      if (hc) {
        L.push("", dpCtx(t.title, hc));
        var direction = dpRules(t.title);
        if (direction) L.push("", direction);
      }
      V = t3CritItems(t);
      T.push("", "읽을 것", "1. 볼트 태스크 노트 `3_Action/32_태스크/T-" + t.title + ".md`", "2. 그 노트의 프로젝트 허브 `3_Action/31_프로젝트/" + (hub || "(태스크 노트 project 칸)") + ".md`");
    } else {
      var p = it.p, open = t3OpenTasks(p);
      L.push("일(프로젝트): " + p.name);
      if (p.deliverable) L.push("만들 것: " + p.deliverable);
      if (open.length) V = { head: "열린 태스크 " + open.length + "개:", items: open.map(function (x) { return "- " + x.title + (prioOf(x) ? " (" + prioOf(x) + ")" : ""); }) };
      T.push("", "읽을 것", "1. 볼트 프로젝트 허브 `3_Action/31_프로젝트/" + p.name + ".md` 와 열린 태스크 노트");
    }
    if (it.kind === "ask") T.push((T.length - 1) + ". 에이전트 볼트 `INDEX.md` 에서 관련 프로젝트를 찾아 `PROJECT.md` → `메모리.md` (없으면 없다고 말하고 위 기록만으로)");
    if (it.kind === "task" || it.kind === "proj") T.push((it.kind === "task" ? "3" : "2") + ". 에이전트 볼트 `INDEX.md` 에서 이 일의 프로젝트를 찾아 `프로젝트/<이름>/PROJECT.md` → `메모리.md` 순서로 읽기 (없으면 없다고 말하고 볼트 노트만으로 진행)");
    T.push("", "진행 방식");
    t3Rule("동욱이", it.kind).forEach(function (r) { T.push("- " + r); });
    var head = L.join("\n"), tail = T.join("\n");
    if (V.head) {
      var omit = function (n) { return "…외 " + n + "개는 길이 한도로 생략 — " + omitTx; };
      var base = head.length + 1 + V.head.length + 1 + tail.length + 1, items = V.items;
      /* 목록이 한도 안이면 그대로, 넘으면 남는 자리만큼만 넣고 생략 수를 알린다 */
      var room = T3_MAX - base;
      var shown = items.join("\n").length <= room ? items : t3Fill(items, Math.max(room, 0), omit);
      head += "\n" + V.head + (shown.length ? "\n" + shown.join("\n") : "");
    }
    var all = head + "\n" + tail;
    /* 마지막 안전판 — 가변 부분(앞쪽 본문)까지 줄여도 넘는 극단의 경우에도 tail(규칙 · 원문 위치)은 자르지 않는다 */
    if (all.length > T3_MAX) { var cut = Math.max(T3_MAX - tail.length - 60, 0); all = t3Clip(head, cut) + "\n(앞쪽 내용이 길어 일부 생략 — " + omitTx + ")\n" + tail; }
    return all;
  }
  /* 웹 주소에 싣는 짧은 글 — 일 이름 · 사람 이름 · 명령 없이 찾기 번호와 찾는 방법만.
     태스크: 작업실 문서(pw_app.py build 가 만든 tasks)의 key(이름 sha1 앞 10자)가 같은 노트 하나. 프로젝트: projects 에는 key 칸이 없어 이름의 NFC sha1 앞 10자(보조)가 같은 허브 하나 */
  function t3Short(it, key) {
    if (it.kind === "ask") return ["Brainy 홈 「확인」 탭에서 넘긴 질문이에요 — 질문 글과 이름은 웹 주소라 싣지 않았어요. 아래에 궁금한 것을 직접 써 주세요.",
      it.x ? "대상: 맥 볼트 .claude/scripts 에서 `python3 alerts_app.py --find " + key + "` 로 id 의 SHA-1 앞 10자가 「" + key + "」 인 항목 하나(딱 하나일 때만)." : it.id === "settle" ? "대상: 결산(맥 볼트 `3_Action/결산 원장.md`)." : "대상: 결산 · 예약 · 후크 전체(맥에서 `python3 alerts_app.py`).",
      "", "질문:", ""].concat(t3Rule("사용자가", "ask")).join("\n");
    if (it.kind === "alert") return ["Brainy 홈에서 넘긴 예약 작업 · 후크 확인이에요 · 찾기 번호 " + key + " (웹 주소라 이름은 안 실었어요)",
      "맥 볼트 .claude/scripts 에서 `python3 alerts_app.py --find " + key + "` 를 돌려 id 의 SHA-1 앞 10자가 「" + key + "」 인 항목 하나만 찾아요. 딱 하나일 때만 이어 가고, 없거나 여러 개면 멈추고 알려 주세요.",
      "찾으면 그 항목의 결과가 실패 · 기다림이면 기록에서 원인을 찾아 고치고 다시 돌려 확인하고, 성공이면 결과가 맞는지만 봐요.", ""].concat(t3Rule("사용자가", "alert")).join("\n");
    if (it.kind === "settle") return ["Brainy 홈에서 넘긴 결산 정리예요 (웹 주소라 내용은 안 실었어요).",
      "맥 볼트 `3_Action/결산 원장.md` 의 아직 답하지 않은 결산 대기와 새 점검 결과를 읽어요.", ""].concat(t3Rule("사용자가", "settle")).join("\n");
    var task = it.kind === "task";
    var find = task ? "맥의 프로젝트 작업실 pw_app.py build 가 만든 tasks 중 key 가 「" + key + "」 인 노트 하나만 찾아요(노트는 3_Action/32_태스크)."
      : "맥의 프로젝트 작업실 pw_app.py build 가 만든 projects 에는 key 칸이 없어요. 3_Action/31_프로젝트 허브 중 이름(NFC)의 SHA-1 앞 10자가 「" + key + "」 인 것 하나만 찾아요.";
    return ["Brainy 홈에서 넘긴 " + (task ? "태스크" : "프로젝트") + "예요 · 찾기 번호 " + key + " (웹 주소라 이름은 안 실었어요)",
      find + " 딱 하나일 때만 이어 가고, 없거나 여러 개면 멈추고 알려 주세요.",
      "찾으면 그 노트 → 프로젝트 허브 → 에이전트 볼트 INDEX.md 에서 그 프로젝트의 PROJECT.md → 메모리.md 순서로 읽어요.", ""].concat(t3Rule("사용자가")).join("\n");
  }
  /* 어디 소속 — 단독 태스크는 안쪽 열쇠(미소속) 대신 보이는 이름. home-map.js 없이 단위시험할 때는 group 그대로 */
  function t3Where(t) { return typeof tgWhere === "function" ? tgWhere(t) : t.group; }
  function t3Label(it) { return it.kind === "ask" ? "질문 · " + t3AskWhat(it) : it.kind === "task" ? it.t.title : it.kind === "alert" ? (it.x.kind === "hook" ? "후크 · " : "예약 · ") + it.x.title : it.kind === "settle" ? "결산 정리" : "프로젝트 · " + it.p.name; }

  /* 상태 — S.t3Open = 열린 칸 k, S.t3Seen[k] = 보여 준(확인할) 그 글, S.t3Hash[k] = 열쇠, S.t3Tried[k] = { left } 링크를 누름 · 화면을 떠났나, S.t3Full[k] = 전체 글 펼침 */
  S.t3Seen = {}; S.t3Hash = {}; S.t3Tried = {}; S.t3Full = {};
  function t3IsOk(it) { return !!it && S.t3Seen[it.k] != null && S.t3Seen[it.k] === t3Prompt(it); }
  function t3Stale(it) { return !!it && S.t3Seen[it.k] != null && S.t3Seen[it.k] !== t3Prompt(it); }
  function t3Show(it) { S.t3Seen[it.k] = t3Prompt(it); delete S.t3Tried[it.k]; t3Ensure(it); }
  function t3Reset(k) { delete S.t3Seen[k]; delete S.t3Tried[k]; delete S.t3Full[k]; }
  function t3Ensure(it) {
    if (S.t3Hash[it.k]) return;
    var px = it.kind === "task" ? pwOf(it.t) : null;
    if (px && /^[0-9a-f]{10}$/.test(String(px.key || ""))) { S.t3Hash[it.k] = px.key; return; }   /* 작업실 문서가 준 key 가 있으면 그대로 */
    S.t3Hash[it.k] = "…";
    t3Key(it.name).then(function (h) { S.t3Hash[it.k] = h; softRender(function () { t3Fit(it.k); }); }, function () { S.t3Hash[it.k] = "x"; softRender(function () { t3Fit(it.k); }); });
  }
  /* 열기 단추 44px 전체가 하단 탭 위 100px 안쪽에 보이게 — 제목이 들어가면 제목도 같이. 작은 화면은 단추가 우선 */
  function t3Fit(k) {
    if (S.t3Open !== k) return;
    var go = function () {
      if (S.t3Open !== k) return;
      var pn = document.querySelector(".t3conf"), el = document.querySelector('.t3conf .t3links a, .t3conf .t3links .t3wait, .t3conf [data-act="t3ok"]');
      if (!pn || !el) return;
      var vh = window.innerHeight, lim = Math.max(vh - 100, 56), a = pn.getBoundingClientRect(), b = el.getBoundingClientRect(), dy;
      if (b.bottom - a.top <= lim - 112) dy = a.top - 112; else dy = b.bottom - lim;
      if (b.bottom - dy > lim) dy = b.bottom - lim;
      if (b.top - dy < 4) dy = b.top - 4;
      if (Math.abs(dy) > 1) window.scrollBy(0, dy);
    };
    requestAnimationFrame(function () { go(); setTimeout(go, 120); });
  }
  /* 링크 주소 — 보여 준 글(S.t3Seen)로만 만든다. way: "app" 맥 앱(전체 글) · "web" 공식 웹(열쇠만 — 열쇠가 준비돼야) */
  function t3Href(it, way) {
    var seen = S.t3Seen[it.k]; if (seen == null) return "";
    if (way === "app") return T3_APP + encodeURIComponent(seen);
    var h = S.t3Hash[it.k]; return h && h.length === 10 ? T3_WEB + encodeURIComponent(t3Short(it, h)) : "";
  }
  /* 넘길 내용 요약 — 사람이 읽는 몇 줄 (전체 글은 접어 둠) */
  function t3Sum(it) {
    var R = [];
    if (it.kind === "ask") {
      R.push(["질문", t3AskQ(it) || "(비어 있음 — 위 칸에 써 주세요)"]); R.push(["대상", t3AskWhat(it)]);
      if (it.x) R.push(["지금 결과", it.x.ok + (it.x.last ? " · " + ALERTS.lastLabel(it.x) + " " + kstText(it.x.last) : "") + (it.x.note ? " — " + clip(it.x.note, 60) : "")]);
      R.push(["T3가 할 일", "기록을 읽고 답만 — 고치기 · 다시 돌리기 · 설정 바꾸기는 안 하고 제안만"]);
    } else if (it.kind === "alert") {
      var x = it.x; R.push(["이름", x.title]); R.push(["종류", ALERTS.kindLabel(x.kind) + (x.when ? " · " + x.when : "")]);
      R.push([ALERTS.lastLabel(x), x.last ? kstText(x.last) : "기록 없음"]); R.push(["결과", x.ok + (x.note ? " — " + clip(x.note, 70) : "")]);
      R.push(["할 일", ALERTS.needs(x) ? "원인 찾아 고치고 다시 돌려 확인" : x.ok === "성공" ? "결과가 맞는지 확인만" : "지금 상태 확인"]);
    } else if (it.kind === "settle") {
      var D = t3SettleData();
      R.push(["결산 대기", D.led.length ? D.led.length + "개 — " + clip(D.led.map(function (z) { return z.n + "번 " + z.text; }).join(" · "), 90) : "없음"]);
      R.push(["새 점검", D.rep.length ? D.rep.length + "개 — " + clip(D.rep.map(function (r) { return r.title || r.kind; }).join(" · "), 90) : "없음"]);
      R.push(["진행", "한 항목씩 뜻 · 추천 → 동욱이 정한 것만 반영"]);
    } else if (it.kind === "task") {
      var t = it.t, hub = t.proj || t.raw;
      R.push(["일", t.title]); if (t3What(t)) R.push(["무슨 일", clip(t3What(t), 70)]); if (hub) R.push(["프로젝트", hub]); R.push(["상태", t3State(t)]);
      if (t3Next(t)) R.push(["다음 걸음", clip(t3Next(t), 70)]);   /* 최근 기록은 홈에 이미 있어 요약에서 뺀다(전체 글에는 그대로) */
    } else {
      var p = it.p, open = t3OpenTasks(p);
      R.push(["프로젝트", p.name]); if (p.deliverable) R.push(["만들 것", p.deliverable]);
      R.push(["열린 태스크", open.length ? open.length + "개 — " + clip(open.map(function (x) { return x.title; }).join(" · "), 90) : "없음"]);
    }
    return '<dl class="t3sum">' + R.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl>";
  }
  function t3FullHtml(it) {
    var k = it.k, on = !!S.t3Full[k];
    return '<button type="button" class="btn quiet t3fullb" data-act="t3full" data-k="' + esc(k) + '" aria-expanded="' + on + '">' + (on ? "넘길 글 전체 접기 ▴" : "넘길 글 전체 보기 ▾") + "</button>" +
      '<pre class="t3pre" tabindex="0" data-raw' + (on ? "" : " hidden") + ">" + esc(t3Prompt(it)) + "</pre>" +
      (on ? '<p class="small muted t3webnote">웹 길은 찾기 번호만 가요.</p>' : "");
  }
  /* 열기 단추 — 앱 직접 열기를 크게, 안 열릴 때 쓸 보조 웹 · 글 복사는 작게. lead=false 면 크게 하지 않음(여러 개에서 차례가 아닌 줄) */
  function t3Btns(it, lead) {
    var k = it.k, touch = t3Touch(), main = "app", alt = "web";   /* 터치도 앱 직접 열기가 먼저 — 웹은 안 열릴 때 보조 */
    var lab = { app: touch ? "✓ 확인 — 폰 T3 앱에서 열기" : "✓ 확인 — 맥 T3 앱에서 열기", web: "🌐 웹 T3로 열기 (이름 없이 번호만)" };
    var a = function (way, cls) {
      var href = t3Href(it, way);
      if (!href) return '<span class="btn ' + cls + ' t3wait" aria-disabled="true">' + (S.t3Hash[k] === "x" ? "이 브라우저는 웹 링크를 못 만들어요" : "여는 길 준비 중…") + "</span>";
      return '<a class="btn ' + cls + '" data-act="t3go" data-k="' + esc(k) + '" data-way="' + way + '" href="' + esc(href) + '"' + (way === "web" ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" + lab[way] + "</a>";
    };
    return '<div class="t3links">' + a(main, lead === false ? "" : "primary") + "</div>" +
      '<div class="t3alt"><span class="small muted">안 열리면</span>' + a(alt, "quiet") + '<button type="button" class="btn quiet" data-act="t3copyone" data-k="' + esc(k) + '">글 복사</button></div>';
  }
  function t3Status(it) {
    var tr = S.t3Tried[it.k]; if (!tr) return "";
    var after = it.kind === "task" ? "결과 · 다음 걸음은 태스크 노트 로그에 남아 이 줄의 「📋 기록」에서 보여요."
      : it.kind === "ask" ? "답은 T3 대화에 와요. 고칠 것 제안이 있으면 「🧵 T3로 고치기 맡기기」로 따로 넘겨요."
      : it.kind === "alert" ? "고친 뒤 다음 실행 결과는 이 칸에 다시 떠요."
      : it.kind === "settle" ? "정한 것이 결산 원장에 반영되면 이 칸의 결산 대기 수가 줄어요."
      : "결과 · 다음 걸음은 볼트 노트에 남아 홈에서 다시 보여요.";
    if (tr.left) return '<p class="small t3st" role="status">T3 쪽으로 화면이 넘어간 것 같아요 — 아직 시작된 건 아니에요. 열린 T3 초안을 확인하고 보내기(Send)를 눌러야 시작돼요. ' + T3_PJ + " " + after + "</p>";
    return '<p class="small t3st" role="status">T3 초안 열기를 요청했어요(열렸다는 확인은 아니에요). 열렸으면 T3에서 보내기(Send)를 눌러 주세요. ' + T3_PJ + ' 안 열렸으면 「안 열리면」의 웹 길이나 「글 복사」 → T3 새 대화에 붙여 넣기.</p>';
  }
  /* 확인 칸 아래쪽 — 보여 준 글 그대로면 열기 단추, 바뀌었으면 다시 확인, 아직 안 보여 줬으면 보기 */
  function t3Go(it, lead) {
    if (it.kind === "ask" && !t3AskQ(it)) return '<p class="notice" role="status">위 칸에 질문을 먼저 써 주세요 — 쓰면 여기서 초안을 열 수 있어요.</p>';
    if (t3IsOk(it)) return t3Btns(it, lead) + t3Status(it);
    var k = esc(it.k);
    if (t3Stale(it)) return '<p class="notice warn" role="status">넘길 내용이 바뀌었어요 — 위 내용을 다시 보고 확인해 주세요.</p><div class="row end"><button class="btn primary" data-act="t3ok" data-k="' + k + '">바뀐 내용 확인</button></div>';
    return '<div class="row end"><button class="btn primary" data-act="t3ok" data-k="' + k + '">내용 확인</button></div>';
  }
  function t3Panel(it) {
    var k = it.k;
    return '<div class="t3conf" role="group" aria-label="' + esc(t3Label(it)) + ' T3로 넘기기"><p class="t3h"><b>T3 Code로 넘길 내용</b> <span class="small muted">맞으면 단추 한 번으로 T3에 초안이 열려요</span></p>' +
      t3Sum(it) + '<p class="small muted">' + esc(T3_PJ) + "</p>" +
      t3FullHtml(it) + t3Go(it) + '<div class="row end"><button class="btn quiet" data-act="t3close" data-k="' + esc(k) + '">닫기</button></div></div>';
  }
  /* 링크를 누른 시각(한국 시각) — 보낸 것이 아니라 초안 열기를 요청한 것 */
  function kstText(iso) { var t = Date.parse(iso); if (!t) return ""; var d = new Date(t + 9 * 3600000); return (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + " " + pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()); }
  function t3Sent(k) { var s = ((S.prio && S.prio.sent) || {})[k], tx = s && kstText(s); return tx ? '<span class="pill accent" title="T3 링크를 누른 시각(한국 시각) — 보내기는 T3에서">🧵 초안 열기 요청 ' + esc(tx) + "</span>" : ""; }
  /* 링크를 누르면 — 2초 안에 화면을 떠나는지 보고, 누른 시각을 남긴다(marks/prio.sent).
     다시 그리기는 조금 뒤에 — 누른 링크가 화면에서 바로 사라지면 브라우저가 열기를 멈출 수 있다 */
  function t3Went(k) {
    var gone = false, mark = function () { gone = true; };
    S.t3Tried[k] = { left: false };
    window.addEventListener("blur", mark, { once: true }); document.addEventListener("visibilitychange", mark, { once: true });
    setTimeout(function () { window.removeEventListener("blur", mark); document.removeEventListener("visibilitychange", mark); if (S.t3Tried[k]) S.t3Tried[k].left = gone; softRender(); }, 2000);
    setTimeout(function () { prioWrite(k, function (n) { n.sent[k] = new Date().toISOString(); }, "넘긴 시각"); }, 300);
  }
  function t3ItemByKey(k) {
    if (k === "st:ledger") return t3ItSettle();
    if (/^aq:/.test(k)) return t3ItAsk(k.slice(3));
    if (/^al:/.test(k)) { var id = k.slice(3), x = ALERTS.norm(S.alDoc).filter(function (z) { return z.id === id; })[0]; return x ? t3ItAlert(x) : null; }
    if (/^p:/.test(k)) { var p = projMain().filter(function (x) { return "p:" + x.name === k; })[0]; return p ? t3ItProj(p) : null; }
    var t = tasksAll().filter(function (x) { return x.key === k; })[0]; return t ? t3ItTask(t) : null;
  }

  /* ---------- 여러 일 한꺼번에 — 고르고 → 넘길 내용 보기 → 일마다 「✓ 확인 — 열기」 한 번씩 ---------- */
  function viewT3() {
    var items = tasksAll().filter(function (t) { return t3St(t) !== "done"; }).sort(tSort).map(t3ItTask).concat(projMain().map(t3ItProj));
    if (!items.length) return "";
    var sel = S.t3sel || {}, picked = items.filter(function (it) { return sel[it.k]; }), q = S.t3q;
    var row = function (it) {
      var on = !!sel[it.k], sub = it.kind === "task" ? [t3Where(it.t), ST_KO[t3St(it.t)], prioOf(it.t) ? "중요도 " + prioOf(it.t) : "", t3Next(it.t) ? "다음: " + clip(t3Next(it.t), 60) : ""].filter(Boolean).join(" · ") : it.p.deliverable || "";
      return '<label class="t3row"><input type="checkbox" data-act="t3pick" data-k="' + esc(it.k) + '"' + (on ? " checked" : "") + '><span><b>' + esc(t3Label(it)) + "</b>" + (sub ? '<span class="small muted">' + esc(sub) + "</span>" : "") + "</span></label>";
    };
    var b = '<p class="small muted">일을 고르고 「넘길 내용 보기」 → 일마다 내용을 보고 「✓ 확인 — 열기」를 한 번씩 눌러요(브라우저가 한 번에 앱 하나만 열어요). 누르기 전엔 아무것도 넘어가지 않아요. ' + esc(T3_PJ) + "</p>";
    if (q) {
      var qs = q.map(t3ItemByKey).filter(Boolean), lead = qs.filter(function (it) { return t3IsOk(it) && !S.t3Tried[it.k]; })[0];
      b += '<div class="t3q"><div class="progress-row"><h3>넘길 일 ' + qs.length + "개</h3><button class=\"btn quiet\" data-act=\"t3back\">다시 고르기</button></div>";
      qs.forEach(function (it, i) {
        b += '<div class="t3qi"><span class="t3qn">' + (i + 1) + '</span><div class="t3qb">' + t3Sent(it.k) + t3Sum(it) + t3FullHtml(it) + t3Go(it, !!lead && lead.k === it.k) + "</div></div>";
      });
      b += '<div class="row end"><button class="btn quiet" data-act="t3copyall">전체 글 복사</button></div></div>';
    } else {
      var tasks = items.filter(function (it) { return it.kind === "task"; }), projs = items.filter(function (it) { return it.kind === "proj"; });
      if (tasks.length) b += '<h3>열린 태스크 ' + tasks.length + '</h3><div class="t3list">' + tasks.map(row).join("") + "</div>";
      if (projs.length) b += '<h3>프로젝트 ' + projs.length + '</h3><div class="t3list">' + projs.map(row).join("") + "</div>";
      b += '<div class="row end">' + (picked.length ? '<button class="btn quiet" data-act="t3clear">고른 것 비우기</button>' : "") + '<button class="btn primary" data-act="t3make"' + (picked.length ? "" : " disabled") + ">" + (picked.length ? "고른 " + picked.length + "개 넘길 내용 보기" : "일을 골라 주세요") + "</button></div>";
    }
    var head = '🧵 여러 일 한꺼번에 T3로 <span class="pill">' + (q ? q.length + "개 확인 중" : picked.length ? picked.length + "개 고름" : "고른 것 없음") + "</span>";
    return '<section class="card fcard">' + foldHtml("t3pick", head, b, { flat: true, open: !!(q || picked.length) }) + "</section>";
  }
  function t3Copy(btn, text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { btn.textContent = "복사됨 ✓ — T3 새 대화에 붙여 넣기"; }, function () { btn.textContent = "복사 못 함 — 「넘길 글 전체 보기」에서 길게 눌러 복사"; });
  }
  /* 누름 처리 — 처리했으면 true. t3go 는 확인한 글 그대로일 때만 링크 기본 동작(앱 · 새 창 열기)을 막지 않는다 */
  function t3Act(act, t, ev) {
    var k = t.getAttribute("data-k"), it;
    if (act === "t3pick") { S.t3sel = S.t3sel || {}; if (t.checked) S.t3sel[k] = true; else delete S.t3sel[k]; render(); return true; }
    if (act === "t3clear") { S.t3sel = {}; render(); return true; }
    if (act === "t3make") { var sel = S.t3sel || {}; var ks = Object.keys(sel).filter(function (x) { return sel[x] && t3ItemByKey(x); }); if (!ks.length) return true; S.t3q = ks; ks.forEach(function (x) { t3Show(t3ItemByKey(x)); }); render(); return true; }
    if (act === "t3back") { (S.t3q || []).forEach(t3Reset); S.t3q = null; render(); return true; }
    if (act === "t3open") {
      var on = S.t3Open !== k; if (S.t3Open) t3Reset(S.t3Open); t3Reset(k); S.t3Open = on ? k : null;   /* 열 때마다 새로 확인 */
      it = on && t3ItemByKey(k); if (it) t3Show(it);
      render();
      if (on) {   /* 연 칸의 요약 제목 · 내용과 「확인 — 열기」 단추를 같이 화면 안에 — 한 화면에 들어가면 가운데, 길면 요약 위가 맨 위 */
        var el = document.querySelector('.t3conf .t3links a, .t3conf .t3links .t3wait, .t3conf [data-act="t3ok"]');
        if (el && el.focus) el.focus({ preventScroll: true });
        t3Fit(k);
      }
      return true;
    }
    if (act === "t3close") { if (S.t3Open === k) S.t3Open = null; t3Reset(k); render(); return true; }
    if (act === "t3ok") { it = t3ItemByKey(k); if (it) t3Show(it); render(); return true; }
    if (act === "t3full") { S.t3Full[k] = !S.t3Full[k]; render(); return true; }
    if (act === "t3go") {
      it = t3ItemByKey(k);
      if (!it || !t3IsOk(it) || t.getAttribute("href") !== t3Href(it, t.getAttribute("data-way"))) { if (ev) ev.preventDefault(); render(); return true; }   /* 보여 준 글과 다르면 열지 않는다 */
      t3Went(k); return true;
    }
    if (act === "t3copyone") { it = t3ItemByKey(k); if (it && t3IsOk(it)) t3Copy(t, t3Prompt(it)); else render(); return true; }   /* 확인한 글 그대로일 때만 복사 — 바뀌었으면 다시 확인부터 */
    if (act === "t3copyall") { if (S.t3q) t3Copy(t, S.t3q.map(t3ItemByKey).filter(Boolean).map(function (z, i) { return "### " + (i + 1) + ". " + t3Label(z) + "\n" + t3Prompt(z); }).join("\n\n---\n\n")); return true; }
    return false;
  }
