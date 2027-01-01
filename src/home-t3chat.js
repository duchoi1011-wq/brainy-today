/* 담은 제안의 원래 대화. 홈에 늘 오는 것은 질문 변경 신호뿐이다.
   새 요청은 조건부 생성 한 번, 이후에는 그 번호의 맥 확인만 읽는다. */
var T3CHAT = (function () {
  var room, origin, drafts = {}, forms = {}, jobs = {}, notice = {}, signalAt, ack = {};
  var match = /^#t3chat\/(rn-[0-9a-f]{20})$/;
  function uid() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), function (n) { return n.toString(16).padStart(2, "0"); }).join("");
  }
  function link(l, v) {
    return l && /^\d{4}-\d\d-\d\d$/.test(l.pick) && v && v.verified ? "#t3chat/" + v.run : "";
  }
  function mac(v) { return v.href ? '<a class="btn quiet" data-t3resume href="' + esc(v.href) + '">T3에서 열기 ↗</a>' : ""; }
  function links(v) {
    return '<div class="row tc-links">' + (v.chat ? '<a class="btn" data-tc href="' + v.chat + '">대화 이어가기</a>' : "") +
      mac(v) + (!v.chat && !v.href ? '<span class="small muted">맥 T3에서 열기</span>' : "") + '</div>';
  }
  function find(run, tasks) {
    var hits = (tasks || Object.values(S.pw && S.pw.by || {})).filter(function (t) {
      if (!t || t.archived || !t.t3 || t.t3.run !== run) return false;
      var task = taskByName(t.name);
      if (task && !sameProj(t.project, task.proj || task.raw)) return false;
      return link(t.t3, T3R.view(t.t3, {wk:TALKHUB.handKey({title:t.name, proj:task && task.proj || t.project || ""})}));
    });
    return hits.length === 1 ? hits[0] : null;
  }
  function refresh() {
    if (S.pwBusy) S.pwP.then(function () { pwLoad(true); });
    else pwLoad(true);
  }
  function signal(db) {
    db.doc("t3.signal/main").onSnapshot(function (s) {
      if (s.metadata.fromCache || !s.exists) return;
      var next = s.data().revision;
      if (signalAt && next !== signalAt && (S.pw || S.pwBusy)) refresh();
      signalAt = next;
    });
  }
  function saver() { return window.BRAINY.saver.state(); }
  function busy(run) { return !!jobs[run]; }
  function warn(run, msg) {
    notice[run] = msg;
    document.querySelectorAll('[data-tc-status="' + run + '"]').forEach(function (p) { p.textContent = msg; });
    if (room && room.run === run) controls(room);
    document.querySelectorAll('[data-tc-form="' + run + '"]').forEach(preview);
  }
  function offline() {
    return !navigator.onLine ? "인터넷 연결이 끊겼어요." : saver().read && !saver().mac ? "맥 신호가 없어요. 맥이 켜져 있는지 확인해 주세요." : "";
  }
  function delivered(job, d) {
    var run = job.run;
    if (job.answers) {
      if (job.revision !== d.revision || JSON.stringify(d.indexes) !== JSON.stringify(job.answers.map(function (x) { return x.i; }))) return false;
      var prev = ack[run];
      ack[run] = {revision:d.revision, indexes:(prev && prev.revision === d.revision ? prev.indexes : []).concat(d.indexes)};
      applyAck(find(run));
      render();
    } else if (drafts[run] === job.text) {
      drafts[run] = "";
      if (room && room.run === run && !room.composing && room.input.value === job.text) {
        room.input.value = ""; grow(room.input);
      }
    }
    return true;
  }
  function applyAck(t) {
    var l = t && t.t3, a = l && ack[l.run];
    if (a && a.revision === l.revision) a.indexes.forEach(function (i) { if (l.decide[i]) l.decide[i].sent = true; });
  }
  /* 「답 보냄」은 이 화면이 먼저 적을 수 있다. 질문이 같은지는 그 표시를 빼고 본다. */
  function same(a, b) {
    var k = function (l) { return JSON.stringify([l.revision, l.decide.map(function (q) { return [q.q, q.why, q.rec]; })]); };
    return k(a) === k(b);
  }
  function calm(run) { if (!busy(run) && notice[run]) warn(run, ""); }   /* 새 글을 쓰면 지난 결과 문구를 치운다 */
  function waiting() { return offline() || "보내는 중 · 맥이 받기를 기다려요" + (saver().on ? " (데이터 절약 중이라 1분쯤 걸려요)" : "") + "…"; }
  function finish(job, msg) {
    delete jobs[job.run];
    warn(job.run, msg);
  }
  async function check(job) {
    var run = job.run, age = Date.now() - job.start;
    if (busy(run) && jobs[run] === job && !document.hidden) {
      try {
        var d = await BRAINY.fetch(job.path);
        if (jobs[run] !== job) return;
        if (d && d.status === "확인" && d.run === run && d.wk === job.wk && delivered(job, d))
          return finish(job, "T3에 들어감 · 맥에서 확인했어요.");
        if (d && d.status === "변경") { refresh(); return finish(job, "질문이 바뀌어 보내지 않았어요. 다시 확인해 주세요."); }
        if (d && /^(막힘|만료)$/.test(d.status)) return finish(job, d.status === "만료" ? "시간이 지나 보내지 않았어요. 쓴 글은 남아 있어요." : "맥에서 보내지 못했어요. 대화 연결을 확인해 주세요.");
        if (d && d.status === "중복") return finish(job, "앞선 답의 확인을 기다리고 있어요. 다시 보내지 않았어요.");
        if (d && (d.status === "받음" || d.status === "미확인")) job.received = true;
        job.uncertain = d && d.status === "미확인";
        if (d && d.status === "대기" && age > 210000) return finish(job, "맥 수신 전 요청 기한이 지났어요. 쓴 글은 남아 있어요.");
        if (!d && job.failed && !job.received) return finish(job, "요청을 저장하지 못했어요. 쓴 글은 남아 있어요.");
      } catch (_) { job.uncertain = true; }
      var msg = job.received ? "맥이 받음 · T3에서 확인 중…" : waiting();
      if (age > (saver().on ? 100000 : 45000) || job.uncertain) msg = (offline() || "아직 T3에 들어갔는지 확인하지 못했어요.") + " 같은 글은 다시 보내지 마세요.";
      warn(run, msg);
      if (age >= 30 * 60000) return finish(job, "전송 확인 기한이 지났어요. 같은 답을 다시 보내기 전에 원래 대화를 확인해 주세요.");
      clearTimeout(job.timer);
      job.timer = setTimeout(function () { check(job); }, saver().on ? 15000 : age > 60000 ? 10000 : 2500);
    }
  }
  async function submit(l, text, answers) {
    var run = l.run;
    if (busy(run) || !text.trim()) return;
    if (text.length > 4000) return warn(run, "한 번에 4,000자까지 보낼 수 있어요.");
    if (S.readOnly || !S.db || !navigator.onLine) return warn(run, "연결을 확인해 주세요. 아직 보내지 않았어요.");
    var job = jobs[run] = {run:run, wk:l.wk, start:Date.now(), path:"t3.req/s" + uid(), text:text, answers:answers, revision:l.revision};
    warn(run, "보내는 중…");
    var d = {status:"대기", run:run, wk:l.wk, at:new Date().toISOString(), text:text};
    if (answers) {
      try {
        var t = find(run, (await BRAINY.fetch("pw.data/main")).tasks);
        if (!t || !same(t.t3, l)) {
          refresh(); return finish(job, "질문이 바뀌어 보내지 않았어요. 새 질문을 확인해 주세요.");
        }
      } catch (_) { return finish(job, "현재 질문을 확인하지 못해 보내지 않았어요."); }
      d.answers = answers; d.revision = l.revision;
    }
    if (answers) {
      var latest = find(run);
      if (!latest || latest.t3.revision !== job.revision || !same(latest.t3, l))
        return finish(job, "질문이 바뀌어 보내지 않았어요.");
    }
    try { await BRAINY.put(job.path, d, null); }
    catch (_) { job.failed = true; }
    job.posted = true; check(job);
  }

  /* 한 일의 질문은 보고 판별로 구분한다. 초안은 메모리에만, 나갈 글은 미리 보기 한 곳에서 만든다. */
  function card(l, v) {
    var run = l.run, rev = l.revision, old = forms[run];
    if (!/^[a-f0-9]{24}$/.test(rev || "")) return v.questions.map(function (q) {
      return '<p><b>' + esc(q.q) + '</b><span class="small muted">' + esc(q.why || "") + '</span></p>';
    }).join("") + '<p class="small muted">맥에서 질문을 다시 확인하면 여기서 답할 수 있어요.</p>';
    var f = old && old.rev === rev ? old : {rev:rev, values:{}, modes:{}, prior:old && packet(old).text};
    forms[run] = f; f.link = l;
    var lock = jobs[run] && jobs[run].answers ? " disabled" : "";
    var body = v.questions.map(function (d) {
      var i = l.decide.indexOf(d), on = f.modes[i], id = "tc-" + run + "-" + i;
      var title = '<p id="' + id + '"><strong data-raw>' + esc(d.q) + '</strong>' +
        (d.why ? '<span class="small muted">' + esc(d.why) + '</span>' : "") + '</p>';
      if (d.sent) return title + '<p class="small">✓ 답 보냄 · 진행 중</p>';
      var rec = typeof d.rec === "string" && d.rec.trim();
      return '<div class="tc-q" data-i="' + i + '">' + title + (rec ? '<div class="small" data-raw>추천 · ' + esc(rec) + '</div>' : "") +
        '<div class="row">' + (rec ? '<button type="button" class="btn" data-choice="rec" aria-pressed="' + (on === "rec") + '"' + lock + '>추천대로</button>' : "") +
        '<button type="button" class="btn" data-choice="own" aria-pressed="' + (on === "own") + '"' + lock + '>' + (rec ? "다르게 답하기" : "직접 답하기") + '</button></div>' +
        '<textarea rows="2" maxlength="4000" aria-labelledby="' + id + '" placeholder="내 답을 적어 주세요" data-ime="tc" ' + (on === "own" ? "" : "hidden") + lock + '>' + esc(f.values[i] || "") + '</textarea></div>';
    }).join("");
    var p = packet(f);
    return '<div class="tc-form" data-tc-form="' + run + '" data-rev="' + rev + '">' + body +
      (f.prior ? '<div class="small">질문이 바뀌었어요. 이전에 쓰던 답</div><div class="tc-copy" data-raw>' + esc(f.prior) + '</div><div class="row"><button type="button" class="btn quiet" data-tc-drop>이전 답 치우기</button></div>' : "") +
      '<div class="tc-review"' + (p.text ? "" : " hidden") + '><b>T3에 보낼 글</b><div class="tc-copy" data-raw>' + esc(p.text) + '</div>' +
      '<button type="button" class="btn primary" data-tc-send' + (busy(run) ? " disabled" : "") + '>확인하고 T3에 보내기</button></div>' +
      '<div role="status" class="small" data-tc-status="' + run + '">' + esc(notice[run] || "") + '</div></div>';
  }
  function packet(f) {
    var answers = [], lines = [];
    f.link.decide.forEach(function (q, i) {
      var a = f.modes[i] === "rec" ? q.rec : f.modes[i] === "own" ? f.values[i] : "";
      if (!q.sent && a && a.trim()) { answers.push({i:i, a:a}); lines.push("질문 · " + q.q + "\n내 답 · " + a); }
    });
    return {text:lines.join("\n\n"), answers:answers};
  }
  function preview(el) {
    var run = el.dataset.tcForm, f = forms[run], p = packet(f);
    el.querySelector(".tc-review").hidden = !p.text;
    el.querySelector(".tc-review .tc-copy").textContent = p.text;
    el.querySelector("[data-tc-send]").disabled = busy(run) || !p.text;
    el.querySelectorAll("[data-choice],textarea").forEach(function (x) { x.disabled = !!(jobs[run] && jobs[run].answers); });
  }
  document.addEventListener("input", function (e) {
    if (!e.target.matches('[data-ime="tc"]')) return;
    var el = e.target.closest(".tc-form"), f = forms[el.dataset.tcForm];
    f.values[e.target.closest(".tc-q").dataset.i] = e.target.value;
    calm(el.dataset.tcForm); preview(el);
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-tc]");
    if (a) {
      var place = a.closest(".wt-decisions") ? ".wt-decisions " : a.closest(".wt-pick") ? ".wt-pick " : "";
      origin = {y:scrollY, hash:location.hash, dest:a.hash, selector:place + '[data-tc][href="' + a.hash + '"]'};
      return;
    }
    var el = e.target.closest(".tc-form"), b = e.target.closest("button");
    if (!el || !b) return;
    var run = el.dataset.tcForm, f = forms[run], t = find(run);
    if (b.hasAttribute("data-tc-drop")) { f.prior = ""; render(); return; }
    if (busy(run)) return;
    if (!t || t.t3.revision !== el.dataset.rev || !same(t.t3, f.link)) {
      warn(run, "질문이 바뀌어 보내지 않았어요."); render(); return;
    }
    if (b.hasAttribute("data-tc-send")) {
      if (el.contains(document.activeElement)) document.activeElement.blur();
      var p = packet(f);
      if (p.text === el.querySelector(".tc-review .tc-copy").textContent) submit(f.link, p.text, p.answers);
      else preview(el);
    } else if (b.dataset.choice) {
      var q = b.closest(".tc-q"), i = q.dataset.i, mode = b.dataset.choice;
      f.modes[i] = f.modes[i] === mode ? "" : mode; calm(run);
      q.querySelectorAll("[data-choice]").forEach(function (x) { x.setAttribute("aria-pressed", x.dataset.choice === f.modes[i]); });
      var input = q.querySelector("textarea"); input.hidden = f.modes[i] !== "own";
      if (!input.hidden) input.focus();
      preview(el);
      if (mode === "rec" && f.modes[i]) el.querySelector(".tc-review").scrollIntoView({block:"nearest"});
    }
  });

  /* 모달은 앱을 다시 그리는 영역 밖에 둔다. 글 목록만 갱신해 한글 조합과 읽는 위치를 지킨다. */
  function controls(r) {
    r.send.disabled = !r.ready || busy(r.run) || r.composing || !r.input.value.trim();
    r.status.textContent = notice[r.run] || "";
  }
  function fit() {
    if (!room) return;
    var v = window.visualViewport, style = room.el.style;
    var box = room.box, bottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 56;
    style.setProperty("--tc-input-height", Math.min(132, (v ? v.height : innerHeight) * .2) + "px");
    style.top = (v ? v.offsetTop : 0) + "px";
    style.height = (v ? v.height : innerHeight) + "px";
    if (bottom) box.scrollTop = box.scrollHeight;
  }
  function closeView(r) {
    if (!r) return;
    clearTimeout(r.timer); clearTimeout(r.delay); r.seq++;
    if (r.un) r.un(); r.un = null;
    var lease = r.lease; r.lease = null;
    if (lease && lease.at) BRAINY.put(lease.path, {status:"닫기"}, lease.at).catch(function () {}); /* 신호가 끊겨도 맥에서 만료 */
  }
  async function paint(r, head) {
    if (room !== r || !r.lease || !head || head.wk !== r.link.wk || !Array.isArray(head.order) ||
        head.order.length > 30 || !Date.parse(head.at) || Date.parse(head.at) < r.last) return;
    var seq = ++r.seq, packs = {}, rows = head.order;
    if (Date.now() - Date.parse(head.at) > 1800000) return;
    try {
      rows.forEach(function (x) {
        if (!Array.isArray(x) || !new RegExp("^" + r.run + "-[a-f0-9]{24}$").test(x[0]) || !/^[a-f0-9]{24}$/.test(x[1])) throw Error();
        packs[x[0]] = r.packs[x[0]];
      });
      await Promise.all(Object.keys(packs).map(async function (k) { if (!packs[k]) packs[k] = await BRAINY.fetch("t3.part/" + k); }));
      if (r.seq !== seq || r !== room) return;
      var items = rows.map(function (x) { return packs[x[0]][x[1]]; });
      var sig = JSON.stringify([rows,head.cut]);
      if (sig !== r.sig) {
        var box = r.box, bottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 56;
        r.body.innerHTML = (head.cut ? '<p class="small muted">최근 대화만 보여요. 앞부분은 맥 T3에서 볼 수 있어요.</p>' : "") +
          items.map(function (m, i) {
            var mine = m.role === "user";
            var txt = m.content.replace(/```report[\s\S]*?(?:```|$)/gi, "").trim();
            if (!txt) return "";
            return bubHtml("tc" + i, {content:txt + (m.cut ? "\n… (뒷부분 생략)" : "")}, mine ? "me" : "ai", ' aria-label="' + (mine ? "나" : "T3") + '"', true);
          }).join("");
        if (!r.sig || bottom) box.scrollTop = box.scrollHeight;
        r.sig = sig;
      }
      r.packs = packs; r.last = Date.parse(head.at);
      r.ready = Date.now() - r.last < (head.saver ? 240000 : 95000);
      r.meta.textContent = (r.ready ? head.state : "이전 기록") + " · 맥 확인 " + kstText(head.at) + (head.saver ? " · 데이터 절약" : "");
      controls(r);
    } catch (_) { if (room === r) r.meta.textContent = "대화를 못 읽었어요. 다시 확인 중…"; }
  }
  async function pulse(r) {
    var lease = r.lease;
    try {
      var at = await BRAINY.put(lease.path, {status:"보기", wk:r.link.wk, run:r.run}, lease.at);
      if (lease !== r.lease) { await BRAINY.put(lease.path, {status:"닫기"}, at); return; }
      lease.at = at;
      var row = await BRAINY.fetch(lease.path);
      if (r.lease !== lease) return;
      if (row && row.status === "막힘") {
        closeView(r); r.ready = false; r.body.textContent = "";
        r.meta.textContent = "맥에서 이 대화의 연결을 확인하지 못했어요."; controls(r); return;
      }
      await paint(r, await BRAINY.fetch("t3.view/" + r.run));
    } catch (_) {
      if (lease !== r.lease) return;
      r.ready = false; r.meta.textContent = offline() || "연결 확인 중…"; controls(r);
      lease.path = "t3.req/v" + uid(); lease.at = null;
    }
    if (lease !== r.lease) return;
    var slow = saver().on;
    r.timer = setTimeout(function () { pulse(r); }, slow ? 90000 : 30000);
    clearTimeout(r.delay);
    r.delay = setTimeout(function () {
      if (r.ready && Date.now() - r.last < (slow ? 210000 : 75000)) return;
      r.ready = false; r.meta.textContent = offline() || "맥 응답 대기 중 · 연결을 확인해 주세요."; controls(r);
    }, slow ? 80000 : 18000);
  }
  function start(r) {
    if (r.lease || document.hidden || !S.db || !r.link) return;
    r.ready = false; controls(r);
    r.lease = {path:"t3.req/v" + uid(), at:null};
    r.un = S.db.watch("t3.view/" + r.run, function (s) { if (s.exists) paint(r, s.data()); },
      function () { r.meta.textContent = "대화를 다시 확인 중…"; });
    pulse(r);
  }
  function back() {
    if (origin && origin.dest === location.hash) history.back();
    else location.replace("#work/now");
  }
  function open(run) {
    var el = document.createElement("dialog");
    el.id = "tc-dialog"; el.className = "sheet"; el.setAttribute("aria-labelledby", "tc-title");
    el.innerHTML = '<div class="bar"><button type="button" aria-label="이전 화면으로" class="btn">←</button><h2 id="tc-title">T3 대화</h2></div>' +
      '<div class="tc-meta small" role="status">맥에서 원래 대화를 확인하는 중…</div>' +
      '<div class="msgs" role="log" aria-label="대화 기록" tabindex="0"><div class="in2"></div></div>' +
      '<div class="composer2"><div role="status" class="small" data-tc-status="' + run + '"></div><div class="in2"><textarea aria-label="T3에 이어 쓸 말" rows="1" maxlength="4000" placeholder="이어서 말하기"></textarea><button type="button" class="btn primary" disabled>보내기</button></div></div>';
    document.body.appendChild(el);
    var r = room = {run:run, el:el, packs:{}, last:0, seq:0, meta:el.querySelector(".tc-meta"), input:el.querySelector("textarea"),
      body:el.querySelector(".msgs .in2"), box:el.querySelector(".msgs"), status:el.querySelector("[data-tc-status]"), send:el.querySelector(".primary")};
    el.querySelector("button").onclick = back;
    el.oncancel = function (e) { e.preventDefault(); back(); };
    r.input.value = drafts[run] || "";
    r.input.addEventListener("compositionstart", function () { r.composing = true; controls(r); });
    r.input.addEventListener("compositionend", function () { r.composing = false; r.input.oninput(); });
    r.input.oninput = function () { drafts[run] = r.input.value; if (r.input.value) calm(run); grow(r.input); controls(r); };
    r.send.onclick = function () { if (!r.send.disabled) submit(r.link, r.input.value); };
    r.input.onkeydown = function (e) {
      if (e.key === "Enter" && !e.isComposing && !r.composing && e.keyCode !== 229 && !e.shiftKey && !t3Touch()) {
        e.preventDefault(); r.send.click();
      }
    };
    el.showModal(); fit(); grow(r.input); controls(r);
  }
  function route() {
    var m = match.exec(location.hash);
    if (room && (!m || room.run !== m[1])) {
      closeView(room); room.el.close(); room.el.remove(); room = null;
    }
    if (!m) return false;
    if (!S.db && !room) return true;  /* 로그인 창을 가리지 않는다. */
    if (!room) open(m[1]);
    if (!S.db || !S.pw || !S.main) { if (S.db) pwLoad(); if (S.pwErr || S.dbState === "none") room.meta.textContent = "연결을 확인해 주세요."; return true; }
    var t = find(room.run);
    if (!t) {
      closeView(room); room.ready = false; room.link = null; controls(room);
      room.body.textContent = ""; room.sig = ""; room.meta.textContent = "현재 연결된 대화를 찾지 못했어요."; return true;
    }
    if (!room.link) {
      var v = T3R.view(t.t3, {wk:t.t3.wk, touch:t3Touch()});
      room.el.querySelector("h2").textContent = t.name;
      room.el.querySelector(".bar").insertAdjacentHTML("beforeend", mac(v));
      room.link = t.t3;
    }
    start(room); return true;
  }
  window.addEventListener("hashchange", function () {
    if (!room && !match.test(location.hash)) return;
    if (route()) return;
    var prev = origin; origin = null;
    /* 직접 열거나 다시 불러온 뒤의 목적지 탭 전환은 홈 주소 처리기에 맡긴다. */
    if (lastHash === location.hash || !hashTab()) render();
    if (prev && prev.hash === location.hash) requestAnimationFrame(function () {
      window.scrollTo(0, prev.y);
      var target = document.querySelector(prev.selector);
      if (target) target.focus({preventScroll:true});
    });
  });
  window.addEventListener("resize", fit);
  if (window.visualViewport) ["resize", "scroll"].forEach(function (k) { visualViewport.addEventListener(k, fit); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) closeView(room);
    else {
      if (room) start(room);
      Object.values(jobs).forEach(function (j) { clearTimeout(j.timer); if (j.posted) check(j); });
    }
  });
  window.addEventListener("pagehide", function () { closeView(room); });
  window.addEventListener("pageshow", function () { if (room) start(room); });
  return {link:link, links:links, mac:mac, card:card, signal:signal, route:route, applyAck:applyAck};
})();
