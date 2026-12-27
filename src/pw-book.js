  /* ---------- 📘 교과서 한 장 — 프로젝트 작업실 (2026-12-24 동욱 「프로젝트 작업실도 필요한 내용들을 교과서로 만들수 있는 방향 만들도록 하자」) ----------
     pw.html 의 함수 안에 끼워져 curTask · tByName · tByKey · proj · put · toast · DB 를 같이 쓴다. 강의 · 광고 실습 📘 참고서(textbook.js · TB)와 같은 길:
     · 고르기: 태스크 작업실의 대화 답 · 노트 · 결과 글(크게 보기)에서 글을 고르면 공통 고른 글 줄(learn-note.js)에 「📘 교과서 재료로」 → 그 태스크 재료 바구니.
       바구니는 태스크마다 따로(이 기기 pw.bk.<key>) — 고른 글만 담기고, 다른 태스크 · 프로젝트 글은 섞이지 않는다. 직접 붙여 넣어도 된다.
     · 만들기: 「📘 한 장 만들기」 → tb.req/pw-<id> {app "pw", unit 제목, project, task, taskKey, src:[{from, text}]} → 맥 textbook_gen.py(pw 갈래)가
       고른 글만 읽고 볼트 「교과서 틀」(핵심 · 왜 중요한가 · 실제 예 · 다음에 해 볼 일 · 확인 문제)대로 써서 4_Outputs/프로젝트 작업실/교과서/<프로젝트>/<제목>.md
       + 고른 글 원문 재료/<제목>.md → tb.page/<id> {…, project, task}. 보낸 뒤에만 바구니를 비운다(못 보내면 그대로).
     · 읽기: #b/<id> — TB.view(📒 학습 노트로 · ✏ 챗으로 고치기 · ↻ 다시 만들기 그대로) + 위에 「← 원래 태스크로」 · 「이 프로젝트 교과서 모두」, 아래 고른 글 원문.
       태스크 작업실 「📘 교과서 한 장」 칸과 프로젝트 화면 「📘 교과서」에 그 태스크 · 프로젝트 것만 모아 보인다.
     · 원문(대화 · 노트 · 진행 · 쓰던 글)은 읽기만 한다 — 고른 글은 사본으로 담는다.
     · 보내기 (2026-12-24 Codex 검수): 태스크마다 한 번에 하나만 보낸다(BK_SEND — 응답 전 연타 · 확인 못 한 요청이 있으면 새 id 를 만들지 않는다).
       응답이 와야 보낸 재료만 바구니에서 뺀다(그 사이 새로 담은 재료는 남는다). 못 받으면 서버 문서는 지우지 않는다 — 인터넷이 끊긴 것과
       실제로 안 들어간 것을 앱이 가릴 수 없어서, 같은 id 로 「다시 보내기」(같은 요청 하나로만 들어간다)와 바구니 그대로를 보인다.
       맥이 그 요청을 받은 흔적(tb.req 상태가 「대기」 밖 · tb.page)이 보이면 보낸 것으로 친다. 이 기기 저장(localStorage)에 못 쓰면 성공이라 하지 않고 원문도 지우지 않는다.
     · 📷 사진 자료(tb-photo.js · 2026-12-27 동욱 「왜 사진 자료 업로드 칸이 없지 이건 기준으로 바꿔」): 칸 열쇠 pwb:<태스크 key> — 태스크마다 따로. 사진만으로도 만든다.
       「📘 한 장 만들기」를 누를 때만 맥 AI 가 사진을 글로 옮겨 src 끝에 싣는다(못 읽으면 아무것도 안 보냄 · 합이 한도를 넘으면 안 보냄). 사진 원본은 화면 메모리에만, 보낸 뒤 비움. ---------- */
  var BK = { page: {}, req: {} }, BKUI = {}, BK_SEND = {};   // tb.page · tb.req (app pw 만 — build.py only) · 태스크마다 칸 상태 {open, paste, title} · 태스크마다 보내는 요청 {id, r, keys, st "보내는 중"|"확인 안 됨", err}
  var BK_MAX = { items: 12, item: 6000, all: 20000 };   // 맥 textbook_gen.PW_MAX_* 와 같은 값
  var BK_PH = window.TBPH && TBPH.html ? TBPH : null;   // 📷 사진 칸 (tb-photo.js) — 열쇠 "pwb:" + 태스크 key
  if (BK_PH) BK_PH.on("pwb:", function (pk) { var t = curTask(); if (t && "pwb:" + t.key === pk) { bkUi(t.key).open = true; if (!bkTyping()) bkPaint(); } });
  function bkUi(k) { return BKUI[k] || (BKUI[k] = { open: false, paste: "", title: "" }); }
  function bkBasket(k) { var L = lsGet("pw.bk." + k, []); return Array.isArray(L) ? L.filter(function (x) { return x && typeof x.text === "string" && x.text.trim() && x.taskKey === k; }) : []; }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }   // 못 쓰면 false — 성공으로 말하지 않는다
  function bkStore(k, L) { return lsSet("pw.bk." + k, L.length ? L : null); }
  function bkKey(x) { return (x.at || "") + "|" + x.text; }   // 보낸 재료만 빼려고 — 같은 글을 다시 담아도 담은 시각이 다르다
  function bkChars(L) { return L.reduce(function (n, x) { return n + x.text.length; }, 0); }
  function bkAdd(t, from, text) {
    text = String(text || "").replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
    if (text.length < 4) { toast("담을 글이 너무 짧아요."); return false; }
    var L = bkBasket(t.key), cut = text.length > BK_MAX.item;
    if (cut) text = text.slice(0, BK_MAX.item);
    if (L.some(function (x) { return x.text === text; })) { toast("이미 담은 글이에요."); return false; }
    if (L.length >= BK_MAX.items) { toast("재료는 " + BK_MAX.items + "개까지예요 — 필요 없는 것을 빼고 담아 주세요."); return false; }
    if (bkChars(L) + text.length > BK_MAX.all) { toast("재료가 " + BK_MAX.all.toLocaleString() + "자를 넘어요 — 더 짧게 골라 주세요."); return false; }
    L.push({ from: String(from || "고른 글").slice(0, 80), text: text, at: new Date().toISOString(), taskKey: t.key });
    if (!bkStore(t.key, L)) { toast("이 기기에 재료를 저장하지 못했어요(저장 공간 · 개인 정보 보호 모드) — 고른 글은 그대로 두었어요."); return false; }
    bkUi(t.key).open = true; bkPaint();
    toast("📘 교과서 재료 " + L.length + "개" + (cut ? " · 너무 길어 " + BK_MAX.item.toLocaleString() + "자까지만" : "") + " — 아래 「📘 교과서 한 장」에서 만들어요.");
    return true;
  }
  /* 고른 글이 어디서 왔나 — 대화 답(시각) · 노트(칸 제목) · 결과 글(파일 이름) */
  function bkFrom(el, p) {
    var m = el.closest(".tm"), w = m && m.querySelector(".when"), nb = el.closest(".nb"), h = nb && nb.querySelector("h3"), lb = el.closest("#lb");
    if (m) return "대화 답" + (w && w.textContent.trim() ? " · " + w.textContent.trim() : "");
    if (h) return "노트 · " + h.textContent.trim();
    if (lb) { var c = lb.querySelector(".cap"); return "결과 · " + String(c ? c.textContent : "").split(" · ")[0]; }
    return p.title || "작업실 글";
  }
  function bkPick(p) {
    var t = view() === "t" ? curTask() : null, n = p && p.range && p.range.commonAncestorContainer, el = n && (n.nodeType === 1 ? n : n.parentElement);
    var where = el && (el.closest("#tbox") || el.closest("#lb .md"));
    if (!t || !where || WT.cur() !== t.key || el.closest("[data-learnskip]")) { toast("태스크 작업실의 대화 답 · 노트 · 결과 글에서 고른 것만 그 태스크 재료로 담아요."); return; }
    if (bkAdd(t, bkFrom(el, p), p.txt)) { try { window.getSelection().removeAllRanges(); } catch (e) {} }
  }
  if (window.LN && LN.addPick) LN.addPick({ key: "pw-book", label: "📘 교과서 재료로", title: "고른 글을 이 태스크 교과서 재료로 담아요", run: bkPick });
  /* 결과 글 크게 보기(보고서 · 초안)도 고를 수 있게 — 이 앱에서만, 크게 보기를 연 뒤 */
  document.addEventListener("click", function (e) { if (!e.target.closest("[data-lb]")) return; setTimeout(function () { var m = document.querySelector("#lb .md"); if (m && view() === "t") m.setAttribute("data-learnpick", ""); }, 0); });

  /* ---------- 목록 — 이 태스크 · 이 프로젝트 것만 ---------- */
  function bkAll() {
    var ids = {}, pend = {}; Object.keys(BK.page).concat(Object.keys(BK.req)).forEach(function (i) { ids[i] = 1; });
    Object.keys(BK_SEND).forEach(function (k) { pend[BK_SEND[k].id] = BK_SEND[k].st; });
    return Object.keys(ids).map(function (id) {
      var p = BK.page[id] || {}, r = BK.req[id] || {};
      return { id: id, unit: p.unit || r.unit || "(제목 없음)", project: p.project || r.project || "", task: p.task || r.task || "", taskKey: r.taskKey || "",
        at: p.at || r.at || "", has: !!p.md, st: r.status || "", msg: r.msg || "", step: r.step || "", pend: !p.md && r.status === "대기" ? pend[id] || "" : "" };
    }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  }
  function bkOfTask(t) { return bkAll().filter(function (b) { return b.taskKey ? b.taskKey === t.key : b.task === t.name; }); }
  function bkOfProj(n) { return bkAll().filter(function (b) { return b.project === n; }); }
  function bkState(b) {
    if (b.pend === "보내는 중") return '<span class="pill pend">보내는 중</span>';
    if (b.pend) return '<span class="pill late">보내기 확인 안 됨</span>';
    if (b.st === "대기") return '<span class="pill pend">맥 기다리는 중</span>';
    if (b.st === "만드는 중") return '<span class="pill soon">만드는 중' + (b.step ? " · " + esc(b.step) : "") + "</span>";
    if (b.st === "오류") return '<span class="pill late">못 만듦</span>';
    return b.has ? '<span class="small muted num">' + esc(WM.at(b.at)) + "</span>" : "";
  }
  function bkRow(b, withTask) {
    var t = withTask && (tByKey(b.taskKey) || tByName(b.task));
    return '<li><a class="pwb-t" href="#b/' + enc(b.id) + '">📘 ' + esc(b.unit) + "</a>" + bkState(b) +
      (withTask && b.task ? '<span class="small muted">· ' + (t ? '<a href="' + tHref(t) + '">' + esc(b.task) + "</a>" : esc(b.task)) + "</span>" : "") + "</li>";
  }

  /* ---------- 태스크 작업실 「📘 교과서 한 장」 칸 — 접힘(요약 한 줄) ---------- */
  function bkTitle(t, L) { var u = bkUi(t.key); if (u.title) return u.title; var f = L[0] && L[0].text.split("\n")[0].replace(/^[\s#>*•\-·]+/, "").trim(); return f ? clip(f, 40) : t.name; }
  /* 보내는 요청 — 새로고침해도 「확인 안 됨」으로 남아 같은 id 로만 다시 보낸다 */
  function bkPend(k) {
    if (!BK_SEND[k]) { var s = lsGet("pw.bk.pend." + k, null); if (s && s.id && s.r && Array.isArray(s.keys)) BK_SEND[k] = { id: s.id, r: s.r, keys: s.keys, st: "확인 안 됨", err: "" }; }
    var c = BK_SEND[k], q = c && BK.req[c.id];
    if (c && (BK.page[c.id] || (q && q.status && q.status !== "대기"))) { bkSent(k, c.id); return null; }   // 맥이 받았다 — 서버에 들어간 것
    return BK_SEND[k] || null;
  }
  function bkSending(id) {   // 보내는 중 · 확인 못 한 요청인가 — 그런 것만 서버 목록에 없어도 이 화면에 남긴다(pw.html tb.req 받기)
    for (var k in BK_SEND) if (BK_SEND[k].id === id) return true;
    try { for (var i = 0; i < localStorage.length; i++) { var n = localStorage.key(i); if (n && n.indexOf("pw.bk.pend.") === 0 && (lsGet(n, null) || {}).id === id) return true; } } catch (e) {}
    return false;
  }
  function bkSent(k, id) {
    var s = BK_SEND[k]; if (!s || s.id !== id) return;
    delete BK_SEND[k]; lsSet("pw.bk.pend." + k, null);
    var sent = {}; s.keys.forEach(function (x) { sent[x] = 1; });
    var rest = bkBasket(k).filter(function (x) { return !sent[bkKey(x)]; }), u = bkUi(k);   // 보낸 것만 뺀다 — 그 사이 새로 담은 재료는 남는다
    if (BK_PH && s.ph && s.ph.length) BK_PH.done("pwb:" + k, s.ph);   // 보낸 사진만 비운다
    if (u.title === s.r.unit) u.title = "";
    if (!bkStore(k, rest)) toast("📘 「" + s.r.unit + "」 만들기를 맡겼지만 이 기기 재료 목록을 못 비웠어요 — 「재료 비우기」로 직접 비워 주세요.");
    else toast("📘 「" + s.r.unit + "」 만들기를 맡겼어요 — 맥이 끝내면 이 칸 목록에서 열려요." + (rest.length ? " 새로 담은 재료 " + rest.length + "개는 그대로예요." : ""));
  }
  function bkPendHtml(k, s) {
    if (!s) return "";
    if (s.st === "보내는 중") return '<p class="small pwb-pend" role="status">📘 「' + esc(s.r.unit) + "」 보내는 중… 재료 " + s.keys.length + "개</p>";
    return '<div class="pwb-pend" role="alert"><p class="small warn">📘 「' + esc(s.r.unit) + "」 보내기를 확인하지 못했어요" + (s.err ? " — " + esc(s.err) : "") + ". 재료는 그대로예요. 다시 보내도 같은 요청 하나로만 들어가요.</p>" +
      '<div class="pwb-go"><button type="button" class="btn primary" data-pwbresend="' + esc(k) + '">다시 보내기</button><button type="button" class="btn" data-pwbdrop="' + esc(k) + '">그만두기</button></div></div>';
  }
  function bkPanel(t) {
    var k = t.key, S = bkPend(k), u = bkUi(k), L = bkBasket(k), B = bkOfTask(t), busy = B.filter(function (b) { return b.st === "대기" || b.st === "만드는 중"; }).length;
    var nph = BK_PH ? BK_PH.count("pwb:" + k) : 0, rd = BK_PH && BK_PH.busy("pwb:" + k);
    var sum = (L.length ? "재료 " + L.length + "개" : "재료 없음") + (nph ? " · 사진 " + nph + "장" : "") + " · " + B.filter(function (b) { return b.has; }).length + "장" + (busy ? " · 만드는 중 " + busy : "");
    return '<details class="panel pwb" data-learnskip data-pwb="' + esc(k) + '"' + (u.open ? " open" : "") + '><summary><b>📘 교과서 한 장</b><span class="small muted">' + esc(sum) + "</span></summary>" +
      '<div class="pwb-in" data-tbphzone="pwb:' + esc(k) + '">' +
      '<p class="small muted">대화 답 · 노트 · 결과 글에서 필요한 부분만 고르면(드래그 · 폰은 길게 누르기) 아래 줄에 「📘 교과서 재료로」가 떠요. 붙여 넣어도 돼요. <b>고른 글만</b> 써요 — 고르지 않은 대화나 다른 프로젝트는 들어가지 않아요.</p>' +
      (L.length ? '<ol class="pwb-items">' + L.map(function (x, i) { return '<li><span class="pwb-from">' + esc(x.from) + '</span><p>' + esc(clip(x.text, 180)) + '</p><button type="button" class="btn sm" data-pwbdel="' + esc(k + "|" + i) + '" aria-label="재료 ' + (i + 1) + ' 빼기">빼기</button></li>'; }).join("") + "</ol>" : "") +
      '<div class="pwb-paste"><label class="small" for="pwb-p-' + esc(k) + '">직접 붙여 넣기</label><textarea id="pwb-p-' + esc(k) + '" data-pwbpaste="' + esc(k) + '" rows="3" placeholder="보고서 · 메모에서 필요한 부분만">' + esc(u.paste) + '</textarea>' +
      '<button type="button" class="btn" data-pwbadd="' + esc(k) + '">＋ 재료로 넣기</button></div>' +
      (BK_PH ? BK_PH.html("pwb:" + k, { verb: "📘 한 장 만들기", into: "이 장의 재료" }) : "") +
      '<label class="pwb-title small">제목 <input type="text" data-pwbtitle="' + esc(k) + '" maxlength="80" value="' + esc(bkTitle(t, L)) + '"></label>' +
      bkPendHtml(k, S) +
      '<div class="pwb-go"><button type="button" class="btn primary" data-pwbgo="' + esc(k) + '"' + ((L.length || nph) && DB && !S && !rd ? "" : " disabled") + ">" + (S && S.st === "보내는 중" ? "보내는 중…" : rd ? "📷 사진 읽는 중…" : "📘 한 장 만들기" + (L.length ? " · 재료 " + L.length + "개" : "") + (nph ? " · 사진 " + nph + "장" : "")) + "</button>" +
      (L.length ? '<button type="button" class="btn" data-pwbclear="' + esc(k) + '">재료 비우기</button>' : "") + "</div>" +
      '<p class="small muted">맥의 Claude가 고른 글만 읽고 <b>핵심 · 왜 중요한가 · 실제 예 · 다음에 해 볼 일 · 확인 문제</b>로 한 장을 써요(1~5분). 볼트 <code>4_Outputs/프로젝트 작업실/교과서/' + esc(t.project || "프로젝트 없음") + "/</code>에 남고, 고른 글 원문도 같이 남아요.</p>" +
      (B.length ? '<ul class="pwb-list">' + B.map(function (b) { return bkRow(b, false); }).join("") + "</ul>" : "") +
      (t.project ? '<p class="small"><a href="#p/' + enc(t.project) + '">「' + esc(t.project) + '」 교과서 모두 →</a></p>' : "") + "</div></details>";
  }
  function bkTyping() { var a = document.activeElement; return !!(a && a.closest && a.closest(".pwb") && a.matches("textarea, input")); }
  function bkPaint() {
    var v = view();
    if (v === "t") { var t = curTask(); if (t && !bkTyping()) put("t-bk", bkPanel(t)); }
    else if (v === "p" && D) renderProj();
    else if (v === "b" && D) renderBook();
  }
  function bkGo(t) {
    var k = t.key, S = bkPend(k);
    if (S) { if (S.st === "보내는 중") toast("보내는 중이에요 — 잠시만 기다려 주세요."); else bkSend(k); return; }   // 응답 전 연타 · 확인 못 한 요청 — 새 요청을 만들지 않는다
    var L = bkBasket(k), u = bkUi(k), pk = "pwb:" + k, n = BK_PH ? BK_PH.count(pk) : 0, title = String(u.title || bkTitle(t, L)).replace(/\s+/g, " ").trim().slice(0, 80);
    if (!DB) { toast("기록 저장소에 연결된 뒤 만들 수 있어요. 새로고침해 주세요."); return; }
    if (!L.length && !n) { toast("먼저 대화 · 노트에서 글을 골라 재료로 담거나 📷 사진을 넣어 주세요."); return; }
    if (!title) { toast("제목을 한 줄 써 주세요."); return; }
    if (!n) return bkMake(t, L, title, [], []);
    if (BK_PH.busy(pk)) { toast("사진을 읽는 중이에요 — 잠시만 기다려 주세요."); return; }
    var ids = BK_PH.ids(pk);
    BK_PH.read(pk, { app: "프로젝트 작업실 · " + t.name, unit: title, what: "만들기" }).then(function (ph) {   // 누를 때만 사진 → 글. 못 읽으면 아무것도 보내지 않는다
      if (bkPend(k)) return;
      var all = L.concat(ph);
      if (all.length > BK_MAX.items) return BK_PH.fail(pk, "사진 글까지 합치면 재료가 " + all.length + "개예요 — " + BK_MAX.items + "개까지라 보내지 않았어요. 재료나 사진을 빼 주세요");
      if (bkChars(all) > BK_MAX.all) return BK_PH.fail(pk, "사진에서 읽은 글까지 합치면 " + bkChars(all).toLocaleString() + "자예요 — " + BK_MAX.all.toLocaleString() + "자까지라 보내지 않았어요. 재료나 사진을 빼 주세요");
      var ct = curTask(); if (!ct || ct.key !== k) return BK_PH.fail(pk, "다른 태스크로 옮겨 가서 보내지 않았어요 — 이 태스크에서 다시 눌러 주세요");
      bkMake(t, L, title, ph, ids); bkPaint();
    }, function (e) { toast("📷 " + ((e && e.msg) || "사진을 읽지 못했어요") + " — 아무것도 보내지 않았어요."); });
    bkPaint();
  }
  function bkMake(t, L, title, ph, ids) {
    var k = t.key, id = "pw-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var r = { app: "pw", key: id, status: "대기", at: new Date().toISOString(), unit: title, project: t.project || "", task: t.name, taskKey: k,
      src: L.map(function (x) { return { from: x.from, text: x.text }; }).concat(ph), images: [] };
    if (ph.length) r.photoN = ph.length;   // 사진에서 읽은 글 수 — 글 자체는 src 끝에(맥이 재료로 읽는다)
    BK_SEND[k] = { id: id, r: r, keys: L.map(bkKey), st: "보내는 중", err: "", ph: ids };
    lsSet("pw.bk.pend." + k, { id: id, r: r, keys: BK_SEND[k].keys });   // 새로고침해도 같은 id 로만 다시 보내게
    bkSend(k);
  }
  function bkSend(k) {
    var s = BK_SEND[k]; if (!s) return;
    if (!DB) { toast("기록 저장소에 연결된 뒤 보낼 수 있어요. 새로고침해 주세요."); return; }
    var id = s.id, q = BK.req[id];
    if (BK.page[id] || (q && q.status && q.status !== "대기")) { bkSent(k, id); bkPaint(); return; }   // 이미 맥이 받았다 — 다시 「대기」로 덮지 않는다
    s.st = "보내는 중"; s.err = ""; BK.req[id] = q || s.r; bkPaint();
    DB.doc("tb.req/" + id).set(s.r).then(function () { bkSent(k, id); bkPaint(); }, function (e) {
      var c = BK_SEND[k]; if (!c || c.id !== id) return;
      c.st = "확인 안 됨"; c.err = e && e.code === "permission_denied" ? "저장소가 거절했어요(권한)" : "인터넷이 끊겼거나 저장소가 답하지 않았어요";
      bkPaint(); toast("📘 보내기를 확인하지 못했어요 — 재료는 그대로예요. 「다시 보내기」를 눌러 주세요.");
    });   // 서버 문서는 지우지 않는다 — 실제로 들어갔을 수 있다(맥이 만들면 위 bkPend 가 보낸 것으로 친다)
  }
  function bkDrop(k) {
    var s = BK_SEND[k]; if (!s) return;
    if (!confirm("「" + s.r.unit + "」 보내기를 그만둬요. 재료는 그대로예요. 서버에 이미 들어갔다면 맥이 그대로 만들 수 있어요.")) return;
    delete BK_SEND[k]; lsSet("pw.bk.pend." + k, null);
    var q = BK.req[s.id]; if (q && q.status === "대기" && !BK.page[s.id]) delete BK.req[s.id];   // 이 화면 사본만 — 서버는 건드리지 않는다
    bkPaint();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pwbgo],[data-pwbadd],[data-pwbdel],[data-pwbclear],[data-pwbre],[data-pwbresend],[data-pwbdrop]"); if (!b) return;
    var a = document.activeElement; if (a && a.closest && a.closest(".pwb") && a !== b) a.blur();   // 사파리는 단추가 초점을 안 가져가 칸이 「쓰는 중」으로 남는다 — 누른 뒤 다시 그리게
    if (b.dataset.pwbre) return bkRetry(b.dataset.pwbre);
    var k = b.dataset.pwbgo || b.dataset.pwbadd || b.dataset.pwbclear || b.dataset.pwbresend || b.dataset.pwbdrop || String(b.dataset.pwbdel).split("|")[0], t = tByKey(k), ct = curTask();
    if (!t || !ct || ct.key !== k) return;   // 보이는 태스크의 칸만
    if (b.dataset.pwbgo) return bkGo(t);
    if (b.dataset.pwbresend) return bkSend(k);
    if (b.dataset.pwbdrop) return bkDrop(k);
    if (b.dataset.pwbadd) { var u = bkUi(k), ta = document.querySelector('[data-pwbpaste="' + k + '"]'); u.paste = ta ? ta.value : u.paste; if (bkAdd(t, "붙여 넣음", u.paste)) { u.paste = ""; if (ta) ta.value = ""; bkPaint(); } return; }
    if (b.dataset.pwbclear) { if (!confirm("담아 둔 재료 " + bkBasket(k).length + "개를 비워요. 원래 대화 · 노트는 그대로예요.")) return; if (!bkStore(k, [])) toast("이 기기 저장소에 쓰지 못해 비우지 못했어요."); bkPaint(); return; }
    var i = +String(b.dataset.pwbdel).split("|")[1], L = bkBasket(k); L.splice(i, 1); if (!bkStore(k, L)) toast("이 기기 저장소에 쓰지 못해 빼지 못했어요."); bkPaint();
  });
  document.addEventListener("input", function (e) {
    var a = e.target, k = a.dataset && (a.dataset.pwbpaste || a.dataset.pwbtitle); if (!k) return;
    if (a.dataset.pwbpaste) bkUi(k).paste = a.value; else bkUi(k).title = a.value;
  });
  document.addEventListener("focusout", function (e) { if (e.target.closest && e.target.closest(".pwb")) setTimeout(function () { if (!bkTyping()) bkPaint(); }, 0); });   // 쓰는 동안 미뤄 둔 새 자료를 떠난 뒤 반영
  document.addEventListener("toggle", function (e) { var d = e.target; if (d && d.matches && d.matches("details.pwb")) bkUi(d.getAttribute("data-pwb")).open = d.open; }, true);

  /* ---------- 읽기 — #b/<id> ---------- */
  function bkRetry(id) {
    var r = BK.req[id]; if (!r || !DB) return;
    var n = JSON.parse(JSON.stringify(r)); n.status = "대기"; n.at = new Date().toISOString(); n.msg = ""; n.step = ""; delete n.started; delete n.end;
    BK.req[id] = n; bkPaint();
    DB.doc("tb.req/" + id).set(n).catch(function () { BK.req[id] = r; bkPaint(); toast("못 보냈어요 — 인터넷을 보고 다시 눌러 주세요."); });
  }
  function bkSrcHtml(r) {
    var S = (r && Array.isArray(r.src)) ? r.src : [];
    if (!S.length) return "";
    var np = BK_PH ? S.filter(BK_PH.isPhoto).length : 0;
    return '<details class="panel pwb-src"><summary>' + (np ? "재료 " + S.length + "개 — 고른 글 " + (S.length - np) + " · 📷 사진에서 읽은 글 " + np : "고른 글 원문 " + S.length + "개") + " — 이 장의 재료</summary>" + S.map(function (x, i) { return '<div class="pwb-s"><span class="pwb-from">' + (i + 1) + " · " + esc(x.from || "") + '</span><div class="tx">' + esc(x.text || "") + "</div></div>"; }).join("") + "</details>";
  }
  function renderBook() {
    var id = parse().arg, p = BK.page[id], r = BK.req[id], el = $("bbox"), b = bkAll().filter(function (x) { return x.id === id; })[0];
    if (TB.typing()) return;   // ✏ 챗으로 고치기에 쓰는 중이면 다시 그리지 않는다(한글 조합 보호)
    var t = b && (tByKey(b.taskKey) || tByName(b.task)), pn = b && b.project;
    var nav = '<nav class="pwb-nav" aria-label="원래 일로">' + (t ? '<a class="btn primary" href="' + tHref(t) + '">← 「' + esc(clip(t.name, 28)) + '」 작업으로</a>' : b && b.task ? '<span class="small muted">태스크 「' + esc(b.task) + "」 (목록에 없음 — 보관됐을 수 있어요)</span>" : "") +
      (pn ? '<a class="btn" href="#p/' + enc(pn) + '">「' + esc(clip(pn, 20)) + '」 교과서 모두</a>' : "") +
      (p && p.md ? '<span class="small muted pwb-meta">' + esc(WM.at(p.at)) + " 판 · 확인 문제 " + (String(p.md).match(/^### 문제/mg) || []).length + (r && Array.isArray(r.src) ? " · 고른 글 " + r.src.length + "개로 만듦" : "") + "</span>" : "") + "</nav>";
    var body;
    if (p && p.md) {
      var info = { app: "pw", key: id, unit: p.unit || (r && r.unit) || "", project: pn || "", task: (b && b.task) || "", taskKey: (b && b.taskKey) || "" };
      if (r && Array.isArray(r.src)) info.src = r.src;   // 「↻ 다시 만들기」도 같은 고른 글로 (없으면 맥이 볼트 재료 파일로)
      body = TB.view(id, info, {});
    } else if (r && (r.status === "대기" || r.status === "만드는 중")) {
      body = '<section class="panel pwb-wait" role="status" aria-live="polite"><h2>📘 「' + esc(r.unit || "") + '」</h2><p>' + (r.status === "대기" ? "맥이 받기를 기다려요 — 켜져 있으면 몇 초 안에 시작해요." : "만드는 중 · " + esc(r.step || "시작") + (r.n ? " · 동작 " + r.n : "")) +
        '</p><p class="small muted">고른 글만 읽고 한 장을 써요(1~5분). 이 화면을 닫고 원래 작업으로 돌아가도 맥에서 계속 돌아요.</p></section>';
    } else if (r && r.status === "오류") {
      body = '<section class="panel pwb-wait"><h2>📘 「' + esc(r.unit || "") + '」을 못 만들었어요</h2><p class="warn">' + esc(r.msg || "") + '</p><p><button type="button" class="btn primary" data-pwbre="' + esc(id) + '">같은 재료로 다시 맡기기</button></p></section>';
    } else body = '<p class="panel empty">' + (D ? "이 교과서를 찾지 못했어요. 지워졌거나 아직 맥이 올리지 않았을 수 있어요." : "불러오는 중…") + ' <a href="#today">오늘로</a></p>';
    var h = nav + body + bkSrcHtml(r);
    if (el._h !== h) { el.innerHTML = h; el._h = h; }
    var bk = $("back"), bh = t ? tHref(t) : pn ? "#p/" + enc(pn) : "#today", bx = t ? "← " + clip(t.name, 18) : pn ? "← " + pn : "← 오늘";
    if (bk.getAttribute("href") !== bh) bk.setAttribute("href", bh); if (bk.textContent !== bx) bk.textContent = bx;
  }
  /* 프로젝트 화면 아래 「📘 교과서」 — 그 프로젝트 것만 */
  function bkProjHtml(n) {
    var B = bkOfProj(n);
    return '<section id="books" aria-labelledby="books-h"><div class="sec-head"><h2 id="books-h">📘 교과서 ' + B.filter(function (b) { return b.has; }).length + '</h2><span class="small muted">이 프로젝트 태스크에서 고른 글로 만든 한 장 — 새로 만들기는 태스크 작업실 「📘 교과서 한 장」</span></div>' +
      (B.length ? '<ul class="panel pwb-list pwb-plist">' + B.map(function (b) { return bkRow(b, true); }).join("") + "</ul>" : '<p class="panel empty">아직 없어요. 태스크 작업실에서 대화 · 노트의 글을 골라 「📘 교과서 재료로」 담고 만들어 보세요.</p>') + "</section>";
  }
