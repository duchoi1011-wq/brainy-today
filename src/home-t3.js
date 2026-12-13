  /* ---------- 🧵 T3에서 이어서 일하기 (2026-12-14 — 에이전트 볼트 프로젝트/Brainy 홈/메모리.md 12/13 「할 일 → T3 Code로 바로 일하기」)
     프로젝트 탭에서 열린 태스크 · 프로젝트를 여러 개 고르면, 일마다 T3 Code 새 대화 「초안」을 연다.
     길: T3 Code 공식 프롬프트 링크 t3code://new?prompt=… — T3가 「Open this prompt · It opens as a draft. Nothing runs until you press Send」 창을 띄운다.
     그래서 이 칸은 아무것도 실행하지 않는다: 서버에 쓰지 않고, 맥에 명령을 보내지 않고, 대화를 만들지 않는다. 동욱이 링크를 누르고 T3에서 보내기를 눌러야 시작된다.
     shortcut: 링크는 한 번 누름에 하나만 연다(브라우저가 한 번에 여러 앱 링크를 막음) — 그래서 「다음 초안 열기」로 하나씩. T3 프로젝트는 초안에서 동욱이 고른다(링크의 repo 칸은 GitHub 주소만 받음).
     shortcut: 폰 · 아이패드에는 T3 앱이 없어 링크 대신 글 복사만 보인다. ---------- */
  var T3_MAX = 7500;   // T3 프롬프트 링크 한도 8,000자보다 조금 아래
  function t3Mac() { return /Macintosh|Mac OS X/.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1); }
  function t3Items() {
    var m = S.main || {}, out = [];
    (m.tasks || []).forEach(function (t) { out.push({ k: "t:" + t.title, kind: "task", t: t }); });
    (m.projects || []).forEach(function (p) { out.push({ k: "p:" + p.name, kind: "proj", p: p }); });
    return out;
  }
  function t3ProjOf(short) { return ((S.main || {}).projects || []).filter(function (p) { return p.short === short || p.name === short; })[0] || null; }
  function t3Prompt(it) {
    var L = ["Brainy 홈 「🧵 T3에서 이어서 일하기」에서 동욱이 고른 일이에요. 아래 순서로 맥락부터 읽고, 지금 상태와 다음 한 걸음을 3줄로 말한 뒤 내 확인을 받고 진행해요.", ""];
    if (it.kind === "task") {
      var t = it.t, hub = t3ProjOf(t.project);
      L.push("일(태스크): " + t.title);
      if (t.project) L.push("프로젝트: " + (hub ? hub.name : t.project));
      L.push("상태: " + (t.status || "—") + (t.due ? " · 기한 " + t.due : "") + (t.total ? " · 완료 기준 " + t.done + "/" + t.total : ""));
      if (t.next) L.push("다음 걸음(아직 안 끝낸 첫 완료 기준): " + t.next);
      L.push("", "읽을 것", "1. 볼트 태스크 노트 `3_Action/32_태스크/T-" + t.title + ".md`");
      L.push("2. 그 노트의 프로젝트 허브 `3_Action/31_프로젝트/" + (hub ? hub.name : (t.project || "(태스크 노트 project 칸)")) + ".md`");
    } else {
      var p = it.p;
      L.push("일(프로젝트): " + p.name);
      if (p.deliverable) L.push("만들 것: " + p.deliverable);
      var open = ((S.main || {}).tasks || []).filter(function (t) { return t.project === p.short; });
      if (open.length) L.push("열린 태스크: " + open.map(function (t) { return t.title; }).join(" · "));
      L.push("", "읽을 것", "1. 볼트 프로젝트 허브 `3_Action/31_프로젝트/" + p.name + ".md` 와 그 열린 태스크 노트");
    }
    L.push("3. 에이전트 볼트 `INDEX.md` 에서 이 일의 프로젝트를 찾아 `프로젝트/<이름>/PROJECT.md` → `메모리.md` 순서로 읽기 (없으면 없다고 말하기)");
    L.push("", "지킬 것: 일이 끝나거나 멈추면 상태 · 정한 것 · 다음 걸음을 그 프로젝트 `메모리.md` 에 남긴다. 밖으로 나가는 것(발송 · 게시 · 결제)은 내 확인 뒤에만.");
    var s = L.join("\n");
    return s.length > T3_MAX ? s.slice(0, T3_MAX) + "…" : s;
  }
  function t3Link(it) { return "t3code://new?prompt=" + encodeURIComponent(t3Prompt(it)); }
  function t3Label(it) { return it.kind === "task" ? noT(it.t.title) : "프로젝트 · " + it.p.name; }
  function t3Picked() { var sel = S.t3sel || {}; return t3Items().filter(function (it) { return sel[it.k]; }); }

  function viewT3() {
    var items = t3Items(); if (!items.length) return "";
    var sel = S.t3sel || {}, picked = t3Picked(), q = S.t3q, mac = t3Mac();
    var row = function (it) {
      var on = !!sel[it.k], sub = "";
      if (it.kind === "task") { var t = it.t; sub = [t.project, t.status, t.due ? "기한 " + md(t.due) : "", t.next ? "다음: " + clip(t.next, 60) : ""].filter(Boolean).join(" · "); }
      else sub = it.p.deliverable || "";
      return '<label class="t3row"><input type="checkbox" data-act="t3pick" data-k="' + esc(it.k) + '"' + (on ? " checked" : "") + '><span><b>' + esc(t3Label(it)) + "</b>" + (sub ? '<span class="small muted">' + esc(sub) + "</span>" : "") + "</span></label>";
    };
    var tasks = items.filter(function (it) { return it.kind === "task"; }), projs = items.filter(function (it) { return it.kind === "proj"; });
    var b = '<p class="small muted">여러 개 고르고 「T3 초안 만들기」를 누르면, 일마다 T3 Code 새 대화 초안이 열려요. 첫 말에 그 일의 태스크 노트 · 프로젝트 허브 · PROJECT.md · 메모리.md 읽는 순서가 들어가요. T3에서 보내기를 누르기 전엔 아무것도 실행되지 않아요.</p>';
    if (q) {
      var left = q.filter(function (x) { return !x.opened; }).length;
      b += '<div class="t3q"><div class="progress-row"><h3>열 초안 ' + q.length + "개 · 남은 것 " + left + '</h3><button class="btn quiet" data-act="t3back">다시 고르기</button></div>';
      if (!mac) b += '<p class="notice">T3 Code 앱 링크는 맥에서만 열려요. 여기서는 「글 복사」로 옮겨 붙여 주세요.</p>';
      q.forEach(function (x, i) {
        var it = x.it;
        b += '<div class="t3qi"><span class="t3qn">' + (i + 1) + '</span><b class="t3qt">' + esc(t3Label(it)) + (x.opened ? ' <span class="pill good">열었음</span>' : "") + "</b>" +
          (mac ? '<a class="btn' + (x.opened ? "" : " primary") + '" data-act="t3go" data-i="' + i + '" href="' + esc(t3Link(it)) + '">' + (x.opened ? "다시 열기" : "T3에서 열기") + "</a>" : "") +
          '<button class="btn quiet" data-act="t3copy" data-i="' + i + '">글 복사</button></div>';
      });
      b += '<div class="row end"><button class="btn quiet" data-act="t3copyall">전체 글 복사</button></div>';
      b += '<p class="small muted">T3가 「Open this prompt」 창을 띄우면 열고, 초안에서 프로젝트를 고른 뒤 보내기를 누르면 시작돼요. 브라우저가 앱 열기를 물으면 「허용」.</p></div>';
    } else {
      if (tasks.length) b += '<h3>열린 태스크 ' + tasks.length + '</h3><div class="t3list">' + tasks.map(row).join("") + "</div>";
      if (projs.length) b += '<h3>프로젝트 ' + projs.length + '</h3><div class="t3list">' + projs.map(row).join("") + "</div>";
      b += '<div class="row end">' + (picked.length ? '<button class="btn quiet" data-act="t3clear">고른 것 비우기</button>' : "") + '<button class="btn primary" data-act="t3make"' + (picked.length ? "" : " disabled") + ">" + (picked.length ? "고른 " + picked.length + "개 T3 초안 만들기" : "일을 골라 주세요") + "</button></div>";
    }
    var head = '🧵 T3에서 이어서 일하기 <span class="pill">' + (q ? "초안 " + q.length + "개" : picked.length ? picked.length + "개 고름" : "고른 것 없음") + "</span>";
    return '<section class="card">' + foldHtml("t3pick", head, b, { flat: true, open: !!(q || picked.length) }) + "</section>";
  }
  function t3Copy(btn, text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { btn.textContent = "복사됨 ✓"; }, function () { btn.textContent = "복사 못 함 — 열어서 선택해 복사"; });
  }
  /* 누름 처리 — 처리했으면 true. t3go 는 링크 기본 동작(앱 열기)을 막지 않고 「열었음」만 적는다 */
  function t3Act(act, t) {
    if (act === "t3pick") { S.t3sel = S.t3sel || {}; var k = t.getAttribute("data-k"); if (t.checked) S.t3sel[k] = true; else delete S.t3sel[k]; render(); return true; }
    if (act === "t3clear") { S.t3sel = {}; render(); return true; }
    if (act === "t3make") { var pk = t3Picked(); if (!pk.length) return true; S.t3q = pk.map(function (it) { return { it: it, opened: false }; }); render(); return true; }
    if (act === "t3back") { S.t3q = null; render(); return true; }
    if (act === "t3go") { var x = S.t3q && S.t3q[+t.getAttribute("data-i")]; if (x) { x.opened = true; setTimeout(render, 0); } return true; }
    if (act === "t3copy") { var y = S.t3q && S.t3q[+t.getAttribute("data-i")]; if (y) t3Copy(t, t3Prompt(y.it)); return true; }
    if (act === "t3copyall") { if (S.t3q) t3Copy(t, S.t3q.map(function (z, i) { return "### " + (i + 1) + ". " + t3Label(z.it) + "\n" + t3Prompt(z.it); }).join("\n\n---\n\n")); return true; }
    return false;
  }
