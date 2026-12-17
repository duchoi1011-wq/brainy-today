  /* ---------- 🧵 T3 Code와 함께하기 (2026-12-14 처음 · 2026-12-18 동욱 「태스크 · 프로젝트마다 T3 Code와 함께하기 또는 ○○ 앱에서 진행을 홈에서 골라, 내용 확인 · 컨펌 뒤 바로 넘긴다」)
     · 고르기: 태스크 줄(오늘 · 프로젝트 탭)과 프로젝트 상세 머리에서 「🧵 T3 Code와 함께하기」 / 「○○ 앱에서 진행」. 동욱이 정한 방법(marks/prio.how)이 먼저,
       없으면 추천 — 개발 · 자동화 · 복잡한 일은 T3, 학습 · 단계별 실습은 그 앱의 그 자리. 어느 쪽이든 다른 쪽 단추도 늘 있다.
     · 넘기기 전 확인: 「T3 Code와 함께하기」를 누르면 넘길 글을 그 자리에 보여 주고, 「확인 — T3 초안 링크 만들기」를 눌러야 링크가 살아난다(그 전엔 링크 없음 · 아무것도 실행 안 함).
     · 링크 세 길 (공식 프롬프트 링크 — https://t3.codes/docs/prompt-links):
       ① 이 기기 T3 앱 t3code://new?prompt=<전체 글> — 맥 데스크톱 앱. 글은 이 기기 안에서만 간다.
       ② 폰 · 웹 https://app.t3.codes/new?prompt=<짧은 글> — 모바일 앱/웹/데스크톱을 고르는 공식 길. 웹 주소에 실리므로 태스크 · 프로젝트 이름을 싣지 않고
          SHA-1 열쇠 10자(pw_app.py key() 와 같은 셈 — 태스크는 파일명에서 T- 와 .md 를 뺀 이름, 프로젝트는 허브 파일명, NFC UTF-8)만 싣는다.
          T3(맥)가 볼트에서 그 열쇠와 맞는 노트를 하나 찾아 읽는다 — 없거나 여러 개면 멈춘다.
       ③ 글 복사 — 앱이 링크를 못 받을 때 T3 새 대화에 붙여 넣기.
       T3는 초안으로 연다 — 자동 전송은 공식으로 안 된다. 초안에서 프로젝트를 고르고 보내기(Send)를 눌러야 시작.
       링크를 눌렀다고 열렸다고 하지 않는다 — 눌러도 이 화면을 떠나지 않으면 「안 열린 것 같아요」와 다른 길을 보여 준다.
     · 넘긴 글: 홈에서 확인한 범위(그 일과 완료 기준) 안에서는 T3가 다시 묻지 않고 진행 · 검증, 발송 · 게시 · 결제 · 공개 배포 · 지우기만 따로 확인.
       끝나거나 멈추면 태스크 노트(status · 완료 기준 · 로그)와 메모리.md 에 상태 · 결과 · 다음 걸음 — 밤 점검 · 동기화로 홈 태스크 줄에 다시 보인다.
       링크를 누른 시각은 marks/prio.sent 에 남겨 줄에 「🧵 초안 열기 요청 M/D HH:MM」(한국 시각)으로 보인다 — 누른 것이지 보낸 것이 아니다(보내기는 T3에서).
     · 확인은 그 글 그대로에만 — 칸을 닫았다 열거나 글(중요도 · 다음 걸음 …)이 바뀌면 다시 확인해야 링크가 생긴다 (2026-12-18 검수).
     · 여러 개 한꺼번에(아래 「🧵 여러 일 한꺼번에 T3로」)도 같은 확인 · 같은 세 길. ---------- */
  var T3_MAX = 7500;   // T3 프롬프트 링크 한도 8,000자보다 조금 아래
  var T3_WEB = "https://app.t3.codes/new?prompt=", T3_APP = "t3code://new?prompt=";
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
  /* 열쇠 — pw_app.py key(): sha1(NFC 이름)[:10] */
  function t3Key(name) {
    var b = new TextEncoder().encode(String(name || "").normalize("NFC"));
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error("no subtle"));
    return crypto.subtle.digest("SHA-1", b).then(function (h) { return Array.prototype.map.call(new Uint8Array(h), function (x) { return (x < 16 ? "0" : "") + x.toString(16); }).join("").slice(0, 10); });
  }
  /* 넘길 일 — 태스크(지도 모델 t) 또는 프로젝트(snapshot 프로젝트 p) */
  function t3ItTask(t) { return { k: t.key, kind: "task", t: t, name: t.key }; }
  function t3ItProj(p) { return { k: "p:" + p.name, kind: "proj", p: p, name: p.name }; }
  var T3_RULE = ["동욱이 Brainy 홈에서 넘길 내용을 보고 「확인 — T3 초안 링크 만들기」를 눌렀어요. 확인한 범위(아래 일과 그 완료 기준) 안에서는 다시 묻지 말고 맥락을 읽은 뒤 바로 진행하고 스스로 검증해요.",
    "따로 확인받을 것: 밖으로 나가는 것(발송 · 게시 · 공개 배포) · 결제 · 지우기처럼 되돌리기 어려운 일 — 그 직전에만 묻기.",
    "끝나거나 멈추면: 볼트 태스크 노트(status · 완료 기준 체크 · 로그)와 그 프로젝트 `메모리.md` 에 상태 · 결과 · 다음 걸음을 적어, Brainy 홈 태스크 줄에서 다시 볼 수 있게 해요."];
  function t3Prompt(it) {
    var L = ["Brainy 홈에서 넘긴 일이에요.", ""];
    if (it.kind === "task") {
      var t = it.t, hub = t.proj || t.raw;
      L.push("일(태스크): T-" + t.title);
      if (hub) L.push("프로젝트: " + hub);
      L.push("상태: " + (ST_KO[t.st] || t.status || "—") + (t.due ? " · 기한 " + t.due : "") + (t.total ? " · 완료 기준 " + t.done + "/" + t.total : "") + (prioOf(t) ? " · 중요도 " + prioOf(t) + " " + PRIO[prioOf(t)] : ""));
      if (t.next) L.push("다음 걸음(아직 안 끝낸 첫 완료 기준): " + noT(t.next));
      L.push("", "읽을 것", "1. 볼트 태스크 노트 `3_Action/32_태스크/T-" + t.title + ".md`", "2. 그 노트의 프로젝트 허브 `3_Action/31_프로젝트/" + (hub || "(태스크 노트 project 칸)") + ".md`");
    } else {
      var p = it.p, open = tasksAll().filter(function (x) { return x.group === p.name && x.st !== "done"; });
      L.push("일(프로젝트): " + p.name);
      if (p.deliverable) L.push("만들 것: " + p.deliverable);
      if (open.length) L.push("열린 태스크: " + open.map(function (x) { return x.title + (prioOf(x) ? " (" + prioOf(x) + ")" : ""); }).join(" · "));
      L.push("", "읽을 것", "1. 볼트 프로젝트 허브 `3_Action/31_프로젝트/" + p.name + ".md` 와 열린 태스크 노트", "2. (없음)");
    }
    L.push("3. 에이전트 볼트 `INDEX.md` 에서 이 일의 프로젝트를 찾아 `프로젝트/<이름>/PROJECT.md` → `메모리.md` 순서로 읽기 (없으면 없다고 말하고 볼트 노트만으로 진행)");
    L.push("", "진행 방식");
    T3_RULE.forEach(function (r) { L.push("- " + r); });
    var s = L.join("\n").replace("\n2. (없음)", "");
    return s.length > T3_MAX ? s.slice(0, T3_MAX) + "…" : s;
  }
  /* 웹 주소에 싣는 짧은 글 — 이름 없이 열쇠만 */
  function t3Short(it, key) {
    var where = it.kind === "task" ? "볼트 `3_Action/32_태스크/` 의 `T-*.md` 중 파일명에서 `T-` 와 `.md` 를 뺀 이름" : "볼트 `3_Action/31_프로젝트/` 의 `*.md` 중 파일명에서 `.md` 를 뺀 이름";
    return ["Brainy 홈에서 넘긴 " + (it.kind === "task" ? "태스크" : "프로젝트") + " — 열쇠 " + key,
      "맥 " + where + "을 NFC UTF-8 로 SHA-1 한 앞 10자가 이 열쇠와 같은 것을 찾아요(.claude/scripts/pw_app.py 의 key() 와 같은 셈). 딱 하나일 때만 이어 가고, 없거나 여러 개면 멈추고 알려요.",
      "찾으면 그 노트 → 프로젝트 허브 → 에이전트 볼트 INDEX.md 에서 그 프로젝트의 PROJECT.md → 메모리.md 순서로 읽어요.", ""].concat(T3_RULE).join("\n");
  }
  function t3Label(it) { return it.kind === "task" ? it.t.title : "프로젝트 · " + it.p.name; }

  /* 확인 칸 — 한 일(태스크 · 프로젝트)마다. S.t3Open = 열린 칸 k, S.t3Ok[k] = 확인한 그 글, S.t3Hash[k] = 열쇠, S.t3Left[k] = 링크 누른 뒤 화면을 떠났나 */
  S.t3Ok = {}; S.t3Hash = {}; S.t3Left = {};
  function t3IsOk(it) { return !!it && S.t3Ok[it.k] === t3Prompt(it); }
  function t3Stale(it) { return !!it && !!S.t3Ok[it.k] && S.t3Ok[it.k] !== t3Prompt(it); }
  function t3Ensure(it) {
    if (S.t3Hash[it.k]) return;
    S.t3Hash[it.k] = "…";
    t3Key(it.name).then(function (h) { S.t3Hash[it.k] = h; softRender(); }, function () { S.t3Hash[it.k] = "x"; softRender(); });
  }
  function t3Links(it, k) {
    var hash = S.t3Hash[k], touch = t3Touch(), full = t3Prompt(it);
    var app = '<a class="btn' + (touch ? "" : " primary") + '" data-act="t3go" data-k="' + esc(k) + '" href="' + esc(T3_APP + encodeURIComponent(full)) + '">🖥 이 기기 T3 앱에서 열기</a>';
    var web = hash && hash.length === 10 ? '<a class="btn' + (touch ? " primary" : "") + '" data-act="t3go" data-k="' + esc(k) + '" href="' + esc(T3_WEB + encodeURIComponent(t3Short(it, hash))) + '" target="_blank" rel="noopener noreferrer">📱 폰 · 웹 T3로 열기</a>' :
      '<span class="small muted">' + (hash === "x" ? "이 브라우저에서 열쇠를 못 만들어 폰 · 웹 링크는 못 써요 — 글 복사를 써 주세요" : "폰 · 웹 링크 준비 중…") + "</span>";
    return '<div class="t3links">' + (touch ? web + app : app + web) + '<button class="btn quiet" data-act="t3copyone" data-k="' + esc(k) + '">글 복사</button></div>';
  }
  function t3Panel(it) {
    var k = it.k, okd = t3IsOk(it), left = S.t3Left[k], h = '<div class="t3conf" role="group" aria-label="' + esc(t3Label(it)) + ' T3로 넘기기">';
    h += '<p class="small"><b>T3에 넘길 글</b> — 맥 앱 · 글 복사는 이 글 전체, 폰 · 웹 링크는 이름 없이 열쇠만 담은 짧은 글이에요(웹 주소에 비공개 글을 싣지 않음).</p>';
    h += '<pre class="t3pre" tabindex="0" data-raw>' + esc(t3Prompt(it)) + "</pre>";
    if (!okd) h += (t3Stale(it) ? '<p class="notice" role="status">확인한 뒤 넘길 글이 바뀌었어요 — 위 글을 다시 보고 확인해 주세요.</p>' : "") + '<div class="row end"><button class="btn quiet" data-act="t3close" data-k="' + esc(k) + '">닫기</button><button class="btn primary" data-act="t3ok" data-k="' + esc(k) + '">확인 — T3 초안 링크 만들기</button></div>';
    else {
      t3Ensure(it);
      h += t3Links(it, k);
      h += '<p class="small muted">T3에서 초안으로 열려요 — 프로젝트를 고르고 <b>보내기(Send)</b>를 눌러야 시작돼요(자동 전송은 T3가 지원하지 않아요). 브라우저가 앱 열기를 물으면 「허용」.</p>';
      if (left === false) h += '<p class="notice" role="status">T3가 안 열린 것 같아요 — 이 기기에 T3 앱이 없거나 링크를 못 받았을 수 있어요. 다른 단추를 쓰거나 「글 복사」 뒤 T3 새 대화에 붙여 넣어 보내 주세요.</p>';
      if (left === true) h += '<p class="small" role="status">T3 초안 열기를 요청했어요 — 화면을 떠났으니 열렸을 수 있어요. T3에서 보내기(Send)를 눌러야 시작돼요. 결과 · 다음 걸음은 태스크 노트 로그에 남고 줄의 「📋 기록」에서 보여요.</p>';
      h += '<div class="row end"><button class="btn quiet" data-act="t3close" data-k="' + esc(k) + '">닫기</button></div>';
    }
    return h + "</div>";
  }
  /* 링크를 누른 시각(한국 시각) — 보낸 것이 아니라 초안 열기를 요청한 것 */
  function kstText(iso) { var t = Date.parse(iso); if (!t) return ""; var d = new Date(t + 9 * 3600000); return (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + " " + pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()); }
  function t3Sent(k) { var s = ((S.prio && S.prio.sent) || {})[k], tx = s && kstText(s); return tx ? '<span class="pill accent" title="T3 링크를 누른 시각(한국 시각) — 보내기는 T3에서">🧵 초안 열기 요청 ' + esc(tx) + "</span>" : ""; }
  /* 링크를 누르면 — 넘긴 시각을 남기고(marks/prio.sent), 1.5초 안에 화면을 떠나는지 본다 */
  function t3Went(k) {
    var gone = false, mark = function () { gone = true; };
    window.addEventListener("blur", mark, { once: true }); document.addEventListener("visibilitychange", mark, { once: true });
    setTimeout(function () { window.removeEventListener("blur", mark); document.removeEventListener("visibilitychange", mark); S.t3Left[k] = gone; softRender(); }, 1500);
    /* 다시 그리기는 링크 열기가 끝난 뒤에 — 누른 링크가 화면에서 사라지면 브라우저가 열기를 멈춘다 */
    setTimeout(function () { prioWrite(k, function (n) { n.sent[k] = new Date().toISOString(); }, "넘긴 시각"); }, 0);
  }
  function t3ItemByKey(k) {
    if (/^p:/.test(k)) { var p = projMain().filter(function (x) { return "p:" + x.name === k; })[0]; return p ? t3ItProj(p) : null; }
    var t = tasksAll().filter(function (x) { return x.key === k; })[0]; return t ? t3ItTask(t) : null;
  }

  /* ---------- 여러 일 한꺼번에 — 고르고 → 넘길 글 확인 → 일마다 세 길 ---------- */
  function viewT3() {
    var items = tasksAll().filter(function (t) { return t.st !== "done"; }).sort(tSort).map(t3ItTask).concat(projMain().map(t3ItProj));
    if (!items.length) return "";
    var sel = S.t3sel || {}, picked = items.filter(function (it) { return sel[it.k]; }), q = S.t3q;
    var row = function (it) {
      var on = !!sel[it.k], sub = it.kind === "task" ? [it.t.group, ST_KO[it.t.st], prioOf(it.t) ? "중요도 " + prioOf(it.t) : "", it.t.next ? "다음: " + clip(noT(it.t.next), 60) : ""].filter(Boolean).join(" · ") : it.p.deliverable || "";
      return '<label class="t3row"><input type="checkbox" data-act="t3pick" data-k="' + esc(it.k) + '"' + (on ? " checked" : "") + '><span><b>' + esc(t3Label(it)) + "</b>" + (sub ? '<span class="small muted">' + esc(sub) + "</span>" : "") + "</span></label>";
    };
    var b = '<p class="small muted">여러 개 고르고 「넘길 글 보기」 → 글을 확인하고 「확인 — T3 초안 링크 만들기」를 누르면 일마다 T3 링크(맥 앱 · 폰·웹)와 글 복사가 생겨요. 확인 전엔 아무것도 넘어가지 않아요.</p>';
    if (q) {
      var qs = q.map(t3ItemByKey).filter(Boolean), allOk = qs.every(t3IsOk);
      b += '<div class="t3q"><div class="progress-row"><h3>넘길 일 ' + qs.length + "개</h3><button class=\"btn quiet\" data-act=\"t3back\">다시 고르기</button></div>";
      qs.forEach(function (it, i) {
        b += '<div class="t3qi"><span class="t3qn">' + (i + 1) + '</span><div class="t3qb"><b class="t3qt">' + esc(t3Label(it)) + "</b> " + t3Sent(it.k) +
          '<details class="fold"><summary><span class="small">넘길 글 보기</span></summary><pre class="t3pre" tabindex="0" data-raw>' + esc(t3Prompt(it)) + "</pre></details>" +
          (t3IsOk(it) ? (t3Ensure(it), t3Links(it, it.k)) : t3Stale(it) ? '<p class="small notice">글이 바뀌었어요 — 다시 확인해 주세요</p>' : "") + "</div></div>";
      });
      if (!allOk) b += '<div class="row end"><button class="btn primary" data-act="t3okall">확인 — ' + qs.length + "개 T3 초안 링크 만들기</button></div>";
      else b += '<p class="small muted">링크는 한 번에 하나씩 열려요(브라우저가 여러 앱 열기를 막아요). T3 초안마다 프로젝트를 고르고 보내기(Send)를 눌러야 시작돼요.</p>';
      b += '<div class="row end"><button class="btn quiet" data-act="t3copyall">전체 글 복사</button></div></div>';
    } else {
      var tasks = items.filter(function (it) { return it.kind === "task"; }), projs = items.filter(function (it) { return it.kind === "proj"; });
      if (tasks.length) b += '<h3>열린 태스크 ' + tasks.length + '</h3><div class="t3list">' + tasks.map(row).join("") + "</div>";
      if (projs.length) b += '<h3>프로젝트 ' + projs.length + '</h3><div class="t3list">' + projs.map(row).join("") + "</div>";
      b += '<div class="row end">' + (picked.length ? '<button class="btn quiet" data-act="t3clear">고른 것 비우기</button>' : "") + '<button class="btn primary" data-act="t3make"' + (picked.length ? "" : " disabled") + ">" + (picked.length ? "고른 " + picked.length + "개 넘길 글 보기" : "일을 골라 주세요") + "</button></div>";
    }
    var head = '🧵 여러 일 한꺼번에 T3로 <span class="pill">' + (q ? q.length + "개 확인 중" : picked.length ? picked.length + "개 고름" : "고른 것 없음") + "</span>";
    return '<section class="card">' + foldHtml("t3pick", head, b, { flat: true, open: !!(q || picked.length) }) + "</section>";
  }
  function t3Copy(btn, text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { btn.textContent = "복사됨 ✓"; }, function () { btn.textContent = "복사 못 함 — 위 글을 길게 눌러 복사"; });
  }
  /* 누름 처리 — 처리했으면 true. t3go 는 링크 기본 동작(앱 · 새 창 열기)을 막지 않는다 */
  function t3Act(act, t, ev) {
    var k = t.getAttribute("data-k");
    if (act === "t3pick") { S.t3sel = S.t3sel || {}; if (t.checked) S.t3sel[k] = true; else delete S.t3sel[k]; render(); return true; }
    if (act === "t3clear") { S.t3sel = {}; render(); return true; }
    if (act === "t3make") { var sel = S.t3sel || {}; var ks = Object.keys(sel).filter(function (x) { return sel[x] && t3ItemByKey(x); }); if (!ks.length) return true; S.t3q = ks; render(); return true; }
    if (act === "t3back") { (S.t3q || []).forEach(function (x) { delete S.t3Ok[x]; }); S.t3q = null; render(); return true; }
    if (act === "t3open") { S.t3Open = S.t3Open === k ? null : k; delete S.t3Left[k]; delete S.t3Ok[k]; render();   /* 열 때마다 새로 확인 */ var el = document.querySelector('.t3conf [data-act="t3ok"], .t3conf .t3links a'); if (el) el.focus(); return true; }
    if (act === "t3close") { if (S.t3Open === k) S.t3Open = null; delete S.t3Ok[k]; render(); return true; }
    if (act === "t3ok") { var it = t3ItemByKey(k); if (it) { S.t3Ok[k] = t3Prompt(it); t3Ensure(it); } render(); return true; }
    if (act === "t3okall") { (S.t3q || []).forEach(function (x) { var it2 = t3ItemByKey(x); if (it2) { S.t3Ok[x] = t3Prompt(it2); t3Ensure(it2); } }); render(); return true; }
    if (act === "t3go") { if (!t3IsOk(t3ItemByKey(k))) { if (ev) ev.preventDefault(); render(); return true; } t3Went(k); return true; }   /* 확인한 글과 다르면 열지 않는다 */
    if (act === "t3copyone") { var it3 = t3ItemByKey(k); if (it3) t3Copy(t, t3Prompt(it3)); return true; }
    if (act === "t3copyall") { if (S.t3q) t3Copy(t, S.t3q.map(t3ItemByKey).filter(Boolean).map(function (z, i) { return "### " + (i + 1) + ". " + t3Label(z) + "\n" + t3Prompt(z); }).join("\n\n---\n\n")); return true; }
    return false;
  }
