  /* A visible Home visit or the existing sync button may request a check.
     Realtime snapshots, timer ticks and renders never repeat a visit. */
  function connectReplies(db) {
    var ready = false, lastOpen = 0, lastSync = 0;
    function request(kind) {
      if (!ready || document.hidden || S.readOnly) return;
      var now = Date.now(), manual = kind === "sync";
      if (manual ? now - lastSync < 60000 : now - lastOpen < (S.replies && S.replies.saver ? 1800000 : 300000)) return;
      lastOpen = now;
      if (manual) lastSync = now;
      db.doc("mac/reply-request").set({ kind: kind }).then(function () {
        if (S.replyError) { S.replyError = false; softRender(); }
      }, function () {
        if (lastOpen === now) { lastOpen = lastSync = 0; S.replyError = true; softRender(); }
      });
    }
    db.doc("snapshot/replies").onSnapshot(function (snap) {
      S.replies = snap.exists ? snap.data() : null;
      S.replyLoaded = true;
      if (!ready && !snap.metadata.fromCache) { ready = true; request("open"); }
      softRender();
    }, function () { S.replyError = true; softRender(); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) request("open"); });
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("#bsync")) request("sync");
    }, true);
  }

  function wtReplies(R) {
    var data = S.replies || {}, items = Array.isArray(data.items) ? data.items : [];
    var rank = { done: 0, reply: 1, paused: 2, error: 2, waiting: 3 };
    var rows = items.filter(function (x) {
      return x && typeof x.title === "string" && typeof x.url === "string" &&
        (x.channel === "ig" ? /^https:\/\/www\.instagram\.com\/direct\/t\/\d+\/$/.test(x.url) :
        x.channel === "km" && /^https:\/\/kmong\.com\/inboxes\?inbox_group_id=\d+&partner_id=\d+$/.test(x.url));
    }).sort(function (a, b) {
      return (rank[a.status] - rank[b.status]) || String(b.checked).localeCompare(String(a.checked));
    });
    var received = rows.filter(function (x) { return x.status === "done" || x.status === "reply"; }).length;
    var note = data.saver ? "절약 중 · 다시 열면 30분 간격으로 확인" : "다시 열면 5분 간격으로 확인";
    var h = '<section class="wt-inbox" aria-labelledby="reply-heading"><div class="wt-inbox-head"><h2 id="reply-heading">문의 답장</h2>' +
      (rows.length ? '<span class="small">도착 ' + received + ' · 전체 ' + rows.length + '</span>' : '') + '</div>';
    if (S.replyError) h += '<p class="small warn" role="alert">연결을 확인하고 위의 동기화 버튼을 눌러 주세요.</p>';
    if (data.startError) h += '<p class="small warn" role="alert">맥에서 확인을 시작하지 못했어요. 맥의 문의 답장 설정을 확인해 주세요.</p>';
    if (!rows.length) return h + '<p class="small muted">' + (!S.replyLoaded ? "문의 목록을 읽고 있어요." : items.length ? "문의 정보를 확인해 주세요." : "등록된 문의가 없어요.") + '</p></section>';
    var list = rows.map(function (x) {
      var done = x.status === "done", arrived = done || x.status === "reply";
      var label = arrived ? "답장 도착" : x.status === "waiting" ? "기다리는 중" : x.status === "paused" ? "확인 중단" : "확인 실패";
      var channel = x.channel === "km" ? "크몽" : "인스타그램";
      var at = x.checked ? String(x.checked).slice(5,16).replace("T"," ").replace("-","/") + " 확인" : "첫 확인 전";
      var i = done ? R.list.findIndex(function (t) { return !t.opsId && t.key === tkey(x.title); }) : -1;
      var add = i < 0 ? "" : wtAddButton(R.list.splice(i, 1)[0]);
      return '<li><div><div class="small"><strong class="' + (arrived ? "wt-arrived" : x.status === "waiting" ? "muted" : "warn") + '">' + label + '</strong> · ' +
        channel + ' · ' + esc(at) + '</div><b>' + esc(x.title) + '</b>' +
        (x.status === "reply" ? '<p class="small warn">후속 할 일을 아직 만들지 못했어요.</p>' : '') + '</div><div class="wt-inbox-actions"><a class="btn" target="_blank" rel="noopener noreferrer" href="' +
        esc(x.url) + '" aria-label="' + esc(x.title) + ' 대화 열기">' + (arrived ? "답장 열기" : "대화 열기") + ' ↗</a>' + add + '</div></li>';
    });
    h += '<ul>' + list.slice(0,3).join("") + '</ul>';
    if (list.length > 3) h += '<details class="fold"><summary>나머지 문의 ' + (list.length-3) + '건</summary><ul>' + list.slice(3).join("") + '</ul></details>';
    return h + '<p class="small muted">' + note + ' · 위의 ↻ 동기화로 직접 확인할 수 있어요.</p></section>';
  }
