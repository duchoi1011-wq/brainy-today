/* ───────── 📘 고른 글로 교과서 한 장 — 모든 Brainy 웹앱 공통 (tb-pick.js · TBP · 2026-12-27 동욱
   「교과서를 만들고 또는 이제 수정해야 될 부분들을 … 쉬운 말로 그림, 그래프로 … 내 모든 앱들에서 지정해서 만들 수 있도록 … 챗을 해서 자동으로 진행하는 부분도」) ─────────
   · 광고 실습 📘 참고서 · 프로젝트 작업실 「📘 교과서 한 장」(pw-book.js)과 같은 길을 강의 · 광고 · 작업실 밖 모든 앱에 붙인다. build.py 가 끼운다(그 세 앱은 빼고 — 자기 교과서가 있다).
   · 고르기: 앱의 읽는 칸(LN.PICK_IN — 대화 답 · [data-learnpick] 등)에서 글을 고르면 고른 글 줄에 「📘 교과서로」 → 이 앱 재료 바구니(이 기기 tbp.bk.<앱>).
     고른 글 원문 사본만 담는다 — 원래 화면 · 대화 · 기록은 읽기만. 입력 · 단추 · 민감한 칸(data-private)은 LN 이 처음부터 고르지 못하게 한다.
   · 만들기: 왼쪽 아래 「📘 교과서」(재료나 교과서가 있을 때만 뜸) → 교과서 창 → 제목 · 바라는 것(선택) → 「📘 한 장 만들기」
     = tb.req/pk-<앱>-<id> {app "pk", host <앱>, hostName, key, status "대기", unit, say, src:[{from, text}]} → 맥 textbook_gen.py(pk 갈래 — 도구 없는 AI 에 고른 글만)
     → 볼트 `4_Outputs/고른 글 교과서/<앱 이름>/<제목>.md` + 원문 `재료/` → tb.page/<id>. 앱은 build.py only {app "pk", host <앱>} 로 이 앱 것만 받는다.
     보내기는 한 번에 하나(SEND · 이 기기 tbp.pend.<앱>) — 응답이 와야 보낸 재료만 바구니에서 뺀다. 못 받으면 같은 id 로 「다시 보내기」(서버 문서는 지우지 않음).
   · 읽기 · 다시 열기: 주소 `?tbp=<id>`(목록은 `?tbp=list`) — 앱 주소(#…)는 그대로 두고 그 위에 교과서 창을 연다. 뒤로 가기 = 창 닫기.
     본문은 TB.view(textbook.js) 그대로 — ✏ 챗으로 고치기(말로 시키면 맥이 고쳐 자동으로 새 판) · ↶ 되돌리기 · ↻ 다시 만들기 · 📒 학습 노트로.
     본문 칸은 [data-pxscope="tb:<id>"] — 그 안에서 고른 부분의 ✨ 쉬운 말로 · 📊 표로 · 🖼 그림으로 · 📈 그래프로(pick-rewrite.js)가 이 교과서에 붙어 저장 · 다시 열림.
   · 📷 사진 자료(tb-photo.js · TBPH · 2026-12-27 동욱 「왜 사진 자료 업로드 칸이 없지 이건 기준으로 바꿔」): 만들기 칸에 사진 칸(열쇠 tbp:<앱>). 사진만으로도 만든다.
     「📘 한 장 만들기」를 누를 때만 맥 AI 가 사진을 글로 옮기고(못 읽은 사진이 있으면 아무것도 안 보냄), 그 글을 src 끝에 「📷 사진 n · 이름 — 맥 AI가 읽은 글」로 싣는다 —
     맥 pk 갈래는 고른 글과 같은 재료로 읽고 숫자 검사도 그 글로 한다. 사진 원본은 이 화면 메모리에만 · 보낸 뒤 비움. 고른 글 + 사진 글 합이 한도(12개 · 2만 자)를 넘으면 보내지 않는다.
   · 숫자: 교과서의 그래프 · 숫자 블록은 맥이 재료에 있는 숫자인지 검사한 뒤에만 넣는다. 📈 그래프로는 고른 원문 숫자만(PX). 이 파일은 숫자를 만들지 않는다.
   · 내용(재료 · 교과서 글)은 코드에 넣지 않는다 — 고른 글과 맥이 쓴 볼트 md 에서만 나온다. */
var TBP = window.TBP && window.TBP.open ? window.TBP : (function () {
  var A = window.BRAINY_APP || {}, APP = A.key || "";
  if (!APP || !window.LN || !LN.addPick || !window.TB || !window.claude) return {};
  var db = null, PAGE = {}, REQ = {}, SEND = null, OV = null, PILL = null, VIEWING = "", PUSHED = false, NEW = {}, DIRTY = false;
  var UI = { title: "", say: "", paste: "" };
  var MAX = { items: 12, item: 6000, all: 20000 };   // 맥 textbook_gen.PW_MAX_* 와 같은 값
  var K_BK = "tbp.bk." + APP, K_PEND = "tbp.pend." + APP, PARAM = "tbp";
  var ID_RE = new RegExp("^pk-" + APP + "-[a-z0-9]{4,24}$");
  var PH = window.TBPH && TBPH.html ? TBPH : null, PK = "tbp:" + APP;   // 📷 사진 칸 (tb-photo.js)
  var CHIPS = ["쉬운 말로", "흐름은 그림(흐름도)으로", "재료의 숫자는 그래프로", "확인 문제 3개"];

  function toast(m) { LN.toast(m); }
  function ls(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }   // 못 쓰면 false — 성공이라 하지 않는다
  function clip(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function when(iso) { var d = new Date(iso || ""); return isNaN(d) ? "" : (d.getMonth() + 1) + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }

  /* ── 재료 바구니 (이 기기 · 이 앱) ── */
  function basket() { var L = ls(K_BK, []); return Array.isArray(L) ? L.filter(function (x) { return x && typeof x.text === "string" && x.text.trim(); }) : []; }
  function store(L) { return lsSet(K_BK, L.length ? L : null); }
  function keyOf(x) { return (x.at || "") + "|" + x.text; }
  function chars(L) { return L.reduce(function (n, x) { return n + x.text.length; }, 0); }
  function add(from, text, quiet) {
    text = String(text || "").replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
    if (text.length < 4) { toast("담을 글이 너무 짧아요."); return false; }
    var L = basket(), cut = text.length > MAX.item;
    if (cut) text = text.slice(0, MAX.item);
    if (L.some(function (x) { return x.text === text; })) { toast("이미 담은 글이에요."); return false; }
    if (L.length >= MAX.items) { toast("재료는 " + MAX.items + "개까지예요 — 필요 없는 것을 빼고 담아 주세요."); return false; }
    if (chars(L) + text.length > MAX.all) { toast("재료가 " + MAX.all.toLocaleString() + "자를 넘어요 — 더 짧게 골라 주세요."); return false; }
    L.push({ from: clip(from || "고른 글", 80), text: text, at: new Date().toISOString(), where: location.hash || "" });
    if (!store(L)) { toast("이 기기에 재료를 저장하지 못했어요(저장 공간 · 개인 정보 보호 모드) — 고른 글은 그대로 두었어요."); return false; }
    if (!quiet) toast("📘 교과서 재료 " + L.length + "개" + (cut ? " · 너무 길어 " + MAX.item.toLocaleString() + "자까지만" : "") + " — 왼쪽 아래 「📘」에서 한 장으로 만들어요.");
    paint();
    return true;
  }
  function onPick(p) {
    var n = p && p.range && p.range.commonAncestorContainer, el = n && (n.nodeType === 1 ? n : n.parentElement);
    var doc = el && el.closest(".tbp-doc"), from = doc ? "교과서 「" + clip((PAGE[VIEWING] || {}).unit || "", 30) + "」" : (p && (p.title || p.src)) || A.name || "고른 글";
    if (add(from, p && p.txt)) { try { window.getSelection().removeAllRanges(); } catch (e) {} }
  }
  LN.addPick({ key: "tbp", label: "📘 교과서로", title: "고른 글을 교과서 재료로 담아요 — 모아서 한 장으로 만들어요", run: onPick });

  /* ── 이 앱 교과서 목록 (tb.page · tb.req 중 app "pk" · host 이 앱) ── */
  function mine(v) { return v && v.app === "pk" && v.host === APP; }
  function all() {
    var ids = {}; Object.keys(PAGE).concat(Object.keys(REQ)).forEach(function (i) { ids[i] = 1; }); if (SEND) ids[SEND.id] = 1;
    return Object.keys(ids).map(function (id) {
      var p = PAGE[id] || {}, r = REQ[id] || (SEND && SEND.id === id ? SEND.r : {}) || {};
      return { id: id, unit: p.unit || r.unit || "(제목 없음)", at: p.at || r.at || "", has: !!p.md, st: r.status || "", msg: r.msg || "", step: r.step || "",
        pend: !p.md && SEND && SEND.id === id ? SEND.st : "", n: Array.isArray(r.src) ? r.src.length : 0 };
    }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  }
  function busy(x) { return !x.has && (x.st === "대기" || x.st === "만드는 중" || !!x.pend); }
  function state(x) {
    if (x.pend === "보내는 중") return '<span class="tbp-st">보내는 중</span>';
    if (x.pend) return '<span class="tbp-st tbp-warn">보내기 확인 안 됨</span>';
    if (x.st === "대기") return '<span class="tbp-st">맥 기다리는 중</span>';
    if (x.st === "만드는 중") return '<span class="tbp-st">만드는 중' + (x.step ? " · " + esc(clip(x.step, 40)) : "") + "</span>";
    if (x.st === "오류" && !x.has) return '<span class="tbp-st tbp-warn">못 만듦</span>';
    return x.has ? '<span class="tbp-st">' + (NEW[x.id] ? "새로 · " : "") + esc(when(x.at)) + " 판</span>" : "";
  }

  /* ── 보내기 — 한 번에 하나 · 응답이 와야 보낸 재료만 뺀다 ── */
  function pend() {
    if (!SEND) { var s = ls(K_PEND, null); if (s && s.id && s.r && Array.isArray(s.keys)) SEND = { id: s.id, r: s.r, keys: s.keys, st: "확인 안 됨", err: "" }; }
    var q = SEND && REQ[SEND.id];
    if (SEND && (PAGE[SEND.id] || (q && q.status && q.status !== "대기"))) { sent(SEND.id); return null; }   // 맥이 받았다
    return SEND;
  }
  function defTitle(L) { if (UI.title) return UI.title; var f = L[0] && L[0].text.split("\n")[0].replace(/^[\s#>*•\-·]+/, "").trim(); return f ? clip(f, 40) : (A.name || "") + " 정리"; }
  function go() {
    var S = pend();
    if (S) { if (S.st === "보내는 중") toast("보내는 중이에요 — 잠시만 기다려 주세요."); else send(); return; }
    var L = basket(), n = PH ? PH.count(PK) : 0, title = String(UI.title || defTitle(L)).replace(/\s+/g, " ").trim().slice(0, 80);
    if (!db) { toast("기록 저장소에 연결된 뒤 만들 수 있어요. 새로고침해 주세요."); return; }
    if (!L.length && !n) { toast("먼저 화면에서 글을 골라 「📘 교과서로」 담거나, 붙여 넣거나, 📷 사진을 넣어 주세요."); return; }
    if (!title) { toast("제목을 한 줄 써 주세요."); return; }
    if (!n) return make(L, title, [], []);
    if (PH.busy(PK)) { toast("사진을 읽는 중이에요 — 잠시만 기다려 주세요."); return; }
    var ids = PH.ids(PK);
    PH.read(PK, { app: A.name || APP, unit: title, what: "만들기" }).then(function (ph) {   // 누를 때만 사진 → 글. 못 읽으면 아무것도 보내지 않는다
      if (pend()) return;   // 그사이 다른 요청이 생겼다 — 새 요청을 만들지 않는다
      var all = L.concat(ph);
      if (all.length > MAX.items) return PH.fail(PK, "사진 글까지 합치면 재료가 " + all.length + "개예요 — " + MAX.items + "개까지라 보내지 않았어요. 재료나 사진을 빼 주세요");
      if (chars(all) > MAX.all) return PH.fail(PK, "사진에서 읽은 글까지 합치면 " + chars(all).toLocaleString() + "자예요 — " + MAX.all.toLocaleString() + "자까지라 보내지 않았어요. 재료나 사진을 빼 주세요");
      make(L, title, ph, ids);
    }, function (e) { toast("📷 " + ((e && e.msg) || "사진을 읽지 못했어요") + " — 아무것도 보내지 않았어요."); paint(); });
    paint();
  }
  function make(L, title, ph, ids) {
    var id = "pk-" + APP + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var r = { app: "pk", host: APP, hostName: A.name || APP, key: id, status: "대기", at: new Date().toISOString(), unit: title, say: String(UI.say || "").trim().slice(0, 500),
      src: L.map(function (x) { return { from: x.from, text: x.text }; }).concat(ph), images: [] };
    if (ph.length) r.photoN = ph.length;   // 사진에서 읽은 글 수 — 글 자체는 src 끝에(맥이 재료로 읽는다)
    SEND = { id: id, r: r, keys: L.map(keyOf), st: "보내는 중", err: "", ph: ids };
    lsSet(K_PEND, { id: id, r: r, keys: SEND.keys });   // 새로고침해도 같은 id 로만 다시 보내게 (사진 원본은 넣지 않는다 — 읽은 글만 r.src 에)
    send();
  }
  function send() {
    var s = SEND; if (!s) return;
    if (!db) { toast("기록 저장소에 연결된 뒤 보낼 수 있어요. 새로고침해 주세요."); return; }
    var id = s.id, q = REQ[id];
    if (PAGE[id] || (q && q.status && q.status !== "대기")) { sent(id); return; }   // 이미 맥이 받았다 — 다시 「대기」로 덮지 않는다
    s.st = "보내는 중"; s.err = ""; paint();
    db.doc("tb.req/" + id).set(s.r).then(function () { sent(id); }, function (e) {
      if (!SEND || SEND.id !== id) return;
      SEND.st = "확인 안 됨"; SEND.err = e && e.code === "permission_denied" ? "저장소가 거절했어요(권한)" : "인터넷이 끊겼거나 저장소가 답하지 않았어요";
      paint(); toast("📘 보내기를 확인하지 못했어요 — 재료는 그대로예요. 「다시 보내기」를 눌러 주세요.");
    });   // 서버 문서는 지우지 않는다 — 실제로 들어갔을 수 있다(맥이 받으면 pend 가 보낸 것으로 친다)
  }
  function sent(id) {
    var s = SEND; if (!s || s.id !== id) return;
    SEND = null; lsSet(K_PEND, null);
    if (PH && s.ph && s.ph.length) PH.done(PK, s.ph);   // 보낸 사진만 비운다
    if (!REQ[id]) REQ[id] = s.r;
    var done = {}; s.keys.forEach(function (k) { done[k] = 1; });
    var rest = basket().filter(function (x) { return !done[keyOf(x)]; });
    if (UI.title === s.r.unit) UI.title = "";
    if (String(UI.say || "").trim().slice(0, 500) === s.r.say) UI.say = "";
    if (!store(rest)) toast("📘 「" + s.r.unit + "」 만들기를 맡겼지만 이 기기 재료 목록을 못 비웠어요 — 「재료 비우기」로 직접 비워 주세요.");
    else toast("📘 「" + s.r.unit + "」 만들기를 맡겼어요 — 맥이 끝내면 목록에서 열려요(1~5분)." + (rest.length ? " 새로 담은 재료 " + rest.length + "개는 그대로예요." : ""));
    paint();
  }
  function drop() {
    var s = SEND; if (!s) return;
    if (!confirm("「" + s.r.unit + "」 보내기를 그만둬요. 재료는 그대로예요. 서버에 이미 들어갔다면 맥이 그대로 만들 수 있어요.")) return;
    SEND = null; lsSet(K_PEND, null); paint();
  }
  function retry(id) {
    var r = REQ[id]; if (!r || !db) return;
    var n = JSON.parse(JSON.stringify(r)); n.status = "대기"; n.at = new Date().toISOString(); n.msg = ""; n.step = ""; delete n.started; delete n.end;
    REQ[id] = n; paint();
    db.doc("tb.req/" + id).set(n).catch(function () { REQ[id] = r; paint(); toast("못 보냈어요 — 인터넷을 보고 다시 눌러 주세요."); });
  }

  /* ── 교과서 창 — 목록(만들기 · 이 앱 교과서) · 읽기 ── */
  function bar(v) {
    return '<div class="tbp-bar" data-learnskip>' + (v === "list" ? '<b class="tbp-h">📘 교과서 <small>' + esc(A.name || "") + "</small></b>" :
      '<button type="button" class="btn" data-tbp="list">← 교과서 목록</button>') +
      '<button type="button" class="btn tbp-x" data-tbp="close" aria-label="교과서 창 닫기">닫기</button></div>';
  }
  function shelf() {
    var L = basket(), S = pend(), B = all(), n = PH ? PH.count(PK) : 0, rd = PH && PH.busy(PK);
    var items = L.length ? '<ol class="tbp-items">' + L.map(function (x, i) { return '<li><span class="tbp-from">' + esc(x.from) + "</span><p>" + esc(clip(x.text, 180)) + '</p><button type="button" class="btn" data-tbp="del" data-i="' + i + '" aria-label="재료 ' + (i + 1) + ' 빼기">빼기</button></li>'; }).join("") + "</ol>" :
      '<p class="tbp-empty">아직 담은 재료가 없어요. 이 창을 닫고 화면의 글을 고르면(드래그 · 폰은 길게 누르기) 아래 줄에 「📘 교과서로」가 떠요.' + (PH ? " 사진만 넣어도 돼요." : "") + "</p>";
    var pendH = !S ? "" : S.st === "보내는 중" ? '<p class="tbp-hint" role="status">📘 「' + esc(S.r.unit) + "」 보내는 중… 재료 " + S.keys.length + "개</p>" :
      '<div class="tbp-pend" role="alert"><p class="tbp-warn">📘 「' + esc(S.r.unit) + "」 보내기를 확인하지 못했어요" + (S.err ? " — " + esc(S.err) : "") + ". 재료는 그대로예요. 다시 보내도 같은 요청 하나로만 들어가요.</p>" +
      '<div class="tbp-acts"><button type="button" class="btn primary" data-tbp="resend">다시 보내기</button><button type="button" class="btn" data-tbp="drop">그만두기</button></div></div>';
    return '<section class="tbp-make" data-learnskip data-tbphzone="' + esc(PK) + '" aria-labelledby="tbp-mk"><h2 id="tbp-mk">새 교과서 한 장</h2>' +
      '<p class="tbp-hint">이 앱 화면에서 고른 글(또는 붙여 넣은 글)' + (PH ? "과 넣은 사진" : "") + '<b>만</b> 써요. 고르지 않은 대화 · 다른 앱 글은 들어가지 않아요.</p>' + items +
      (PH ? PH.html(PK, { verb: "📘 한 장 만들기", into: "이 장의 재료" }) : "") +
      '<details class="tbp-paste"' + (UI.paste ? " open" : "") + '><summary>직접 붙여 넣기</summary><textarea class="tbp-f" data-tbpf="paste" rows="3" placeholder="메모 · 보고서에서 필요한 부분만">' + esc(UI.paste) + '</textarea>' +
      '<button type="button" class="btn" data-tbp="add">＋ 재료로 넣기</button></details>' +
      '<label class="tbp-l">제목<input class="tbp-f" data-tbpf="title" maxlength="80" value="' + esc(defTitle(L)) + '"></label>' +
      '<label class="tbp-l">바라는 것 <small>(선택 — 말로 쓰면 그대로 반영해요)</small><textarea class="tbp-f" data-tbpf="say" rows="2" maxlength="500" placeholder="예: 처음 보는 사람도 알게 쉬운 말로, 순서는 그림으로">' + esc(UI.say) + "</textarea></label>" +
      '<div class="tbp-chips">' + CHIPS.map(function (c) { return '<button type="button" class="chip" data-tbp="chip" data-c="' + esc(c) + '">' + esc(c) + "</button>"; }).join("") + "</div>" + pendH +
      '<div class="tbp-acts"><button type="button" class="btn primary" data-tbp="go"' + ((L.length || n) && db && !S && !rd ? "" : " disabled") + ">" + (S && S.st === "보내는 중" ? "보내는 중…" : rd ? "📷 사진 읽는 중…" : "📘 한 장 만들기" + (L.length ? " · 재료 " + L.length + "개" : "") + (n ? " · 사진 " + n + "장" : "")) + "</button>" +
      (L.length ? '<button type="button" class="btn" data-tbp="clear">재료 비우기</button>' : "") + "</div>" +
      '<p class="tbp-hint">맥의 AI가 고른 글' + (PH ? "(사진은 먼저 글로 옮겨서)" : "") + '만 읽고 <b>핵심 · 왜 중요한가 · 실제 예 · 다음에 해 볼 일 · 확인 문제</b>로 한 장을 써요(1~5분). 쉬운 말로 풀고, 순서는 흐름 그림으로, 재료에 적힌 숫자만 그래프로 그려요. 다 만든 뒤에도 「✏ 챗으로 고치기」에 말하면 고쳐서 새 판으로 바꿔요. 볼트 <code>4_Outputs/고른 글 교과서/' + esc(A.name || APP) + "/</code>에 남아요.</p></section>" +
      '<section class="tbp-shelf" data-learnskip aria-labelledby="tbp-sh"><h2 id="tbp-sh">이 앱에서 만든 교과서 ' + B.filter(function (x) { return x.has; }).length + "</h2>" +
      (B.length ? '<ul class="tbp-list">' + B.map(function (x) { return '<li><button type="button" class="tbp-row" data-tbp="read" data-id="' + esc(x.id) + '"><b>📘 ' + esc(x.unit) + "</b>" + state(x) + "</button></li>"; }).join("") + "</ul>" :
        '<p class="tbp-empty">아직 없어요. 위에서 재료를 담고 「📘 한 장 만들기」를 눌러 보세요.</p>') + "</section>";
  }
  function srcHtml(r) {
    var S = r && Array.isArray(r.src) ? r.src : [];
    if (!S.length) return "";
    var np = PH ? S.filter(PH.isPhoto).length : 0;
    return '<details class="tbp-src" data-learnskip><summary>' + (np ? "재료 " + S.length + "개 — 고른 글 " + (S.length - np) + " · 📷 사진에서 읽은 글 " + np : "고른 글 원문 " + S.length + "개") + " — 이 장의 재료</summary>" + S.map(function (x, i) { return '<div class="tbp-s"><span class="tbp-from">' + (i + 1) + " · " + esc(x.from || "") + '</span><div class="tbp-tx">' + esc(x.text || "") + "</div></div>"; }).join("") + "</details>";
  }
  function reader(id) {
    var p = PAGE[id], r = REQ[id] || (SEND && SEND.id === id ? SEND.r : null);
    if (p && p.md) {
      NEW[id] && delete NEW[id];
      var info = { app: "pk", host: APP, hostName: A.name || APP, key: id, unit: p.unit || (r && r.unit) || "" };
      if (r && Array.isArray(r.src)) info.src = r.src;   // 「↻ 다시 만들기」도 같은 고른 글로 (없으면 맥이 볼트 재료 파일로)
      if (r && r.say) info.say = r.say;
      return '<div class="tbp-doc" data-pxscope="tb:' + esc(id) + '">' + TB.view(id, info, {}) + "</div>" + srcHtml(r);
    }
    if (r && (r.status === "대기" || r.status === "만드는 중" || (SEND && SEND.id === id))) return '<section class="tbp-wait" role="status" aria-live="polite"><h2>📘 「' + esc(r.unit || "") + '」</h2><p>' +
      (r.status === "만드는 중" ? "만드는 중 · " + esc(r.step || "시작") + (r.n ? " · 동작 " + r.n : "") : "맥이 받기를 기다려요 — 켜져 있으면 몇 초 안에 시작해요.") +
      '</p><p class="tbp-hint">고른 글만 읽고 한 장을 써요(1~5분). 이 창을 닫아도 맥에서 계속 돌고, 다 되면 왼쪽 아래 「📘」에 알려요.</p></section>' + srcHtml(r);
    if (r && r.status === "오류") return '<section class="tbp-wait"><h2>📘 「' + esc(r.unit || "") + '」을 못 만들었어요</h2><p class="tbp-warn">' + esc(r.msg || "") + '</p><div class="tbp-acts"><button type="button" class="btn primary" data-tbp="retry" data-id="' + esc(id) + '">같은 재료로 다시 맡기기</button></div></section>' + srcHtml(r);
    return '<p class="tbp-empty">' + (db ? "이 교과서를 찾지 못했어요. 지워졌거나 아직 맥이 올리지 않았을 수 있어요." : "불러오는 중…") + "</p>";
  }
  function ovEl() {
    if (OV) return OV;
    OV = document.createElement("div"); OV.className = "tbp-ov"; OV.hidden = true;
    OV.setAttribute("role", "dialog"); OV.setAttribute("aria-modal", "true"); OV.setAttribute("aria-label", "교과서 — " + (A.name || ""));
    document.body.appendChild(OV); return OV;
  }
  function typing() { var a = document.activeElement; return !!((window.TB && TB.typing && TB.typing()) || (a && a.closest && a.closest(".tbp-ov") && a.matches("textarea, input, select"))); }
  function paint() {
    if (OV && !OV.hidden) {
      if (typing()) DIRTY = true;
      else {
        DIRTY = false;
        var h = bar(VIEWING) + '<div class="tbp-main">' + (VIEWING === "list" ? shelf() : reader(VIEWING)) + "</div>";
        if (OV._h !== h) { OV.innerHTML = h; OV._h = h; }
      }
    }
    pill();
  }

  /* ── 주소 ?tbp= — 앱 주소(#…)는 그대로 ── */
  function param() { var v = ""; try { v = new URLSearchParams(location.search).get(PARAM) || ""; } catch (e) {} return v === "list" || ID_RE.test(v) ? v : ""; }
  function urlWith(v) { var u = new URL(location.href); if (v) u.searchParams.set(PARAM, v); else u.searchParams.delete(PARAM); return u.pathname + u.search + u.hash; }
  var lastFocus = null;
  function show(v) {
    var o = ovEl(), was = !o.hidden;
    VIEWING = v; o.hidden = false; o._h = ""; document.documentElement.classList.add("tbp-lock");
    if (!was) lastFocus = document.activeElement;
    paint(); o.scrollTop = 0;
    if (!was) setTimeout(function () { var b = o.querySelector(".tbp-bar .btn"); if (b) b.focus({ preventScroll: true }); }, 0);
  }
  function hide() {
    if (!OV || OV.hidden) return;
    OV.hidden = true; OV.innerHTML = ""; OV._h = ""; VIEWING = ""; PUSHED = false; document.documentElement.classList.remove("tbp-lock");
    pill();
    var f = lastFocus && document.contains(lastFocus) ? lastFocus : PILL; if (f && f.focus) try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  function open(v) {   // 처음 열면 기록 한 칸(뒤로 = 닫기), 창 안에서 옮기면 바꿔 적기
    if (!v) return;
    if (OV && !OV.hidden) { history.replaceState(history.state, "", urlWith(v)); show(v); return; }
    history.pushState(history.state, "", urlWith(v)); PUSHED = true; show(v);
  }
  function close() {
    if (PUSHED && param()) { history.back(); return; }   // popstate 가 닫는다
    if (param()) history.replaceState(history.state, "", urlWith(""));
    hide();
  }
  window.addEventListener("popstate", function () { var v = param(); if (v) show(v); else hide(); });

  /* ── 왼쪽 아래 「📘」 — 재료 · 교과서가 있을 때만. 바닥에 붙은 줄 · 이동 단추 · 고른 글 줄을 피해 그 위로 ── */
  function blocked() {
    if (OV && !OV.hidden) return true;
    if (document.querySelector("dialog[open], .ln-sheet, .ln-vsheet")) return true;
    var big = Array.prototype.some.call(document.querySelectorAll("iframe"), function (f) { var r = f.getBoundingClientRect(); return r.width * r.height > innerWidth * innerHeight * 0.5 && seen(f); });
    if (big) return true;   // 화면 대부분이 다른 앱 틀(홈 「🛠 작업실」 = 작업실 앱)이면 그 앱 것(📘 교과서 한 장)을 쓴다 — 단추 두 개가 겹쳐 뜨지 않게
    var a = document.activeElement, coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches;
    return !!(coarse && a && a.matches && a.matches("input, textarea, [contenteditable]:not([contenteditable=false])"));
  }
  function pill() {
    if (!PILL) {
      PILL = document.createElement("button"); PILL.type = "button"; PILL.className = "tbp-pill"; PILL.hidden = true;
      PILL.addEventListener("click", function () { var B = all(), nw = B.filter(function (x) { return x.has && NEW[x.id]; }); open(nw.length === 1 && !basket().length ? nw[0].id : "list"); });
      document.body.appendChild(PILL);
    }
    var L = basket(), B = all(), nw = B.filter(function (x) { return x.has && NEW[x.id]; }).length, bz = B.filter(busy).length, has = B.filter(function (x) { return x.has; }).length;
    var t = nw ? "새 교과서 " + nw : bz ? "만드는 중" : L.length ? "재료 " + L.length : "교과서 " + has;
    var lbl = "📘 " + t, aria = "교과서 창 열기 — " + (L.length ? "재료 " + L.length + "개 · " : "") + "교과서 " + has + "권" + (bz ? " · 만드는 중 " + bz : "") + (nw ? " · 새로 " + nw : "");
    if (PILL.textContent !== lbl) PILL.textContent = lbl;
    if (PILL.getAttribute("aria-label") !== aria) PILL.setAttribute("aria-label", aria);
    PILL.classList.toggle("tbp-new", !!nw);
    var hid = !(L.length || B.length) || blocked();
    if (PILL.hidden !== hid) PILL.hidden = hid;
    if (!hid) place();
  }
  function seen(el) { if (!el || el.hidden) return false; var s = getComputedStyle(el); return s.display !== "none" && s.visibility !== "hidden" && +s.opacity > 0.05; }
  function over(a, b) { return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }
  function stuck(el) { for (var k = 0; el && el !== document.body && k < 8; k++, el = el.parentElement) { var p = getComputedStyle(el).position; if (p === "fixed" || p === "sticky") return el; } return null; }
  function place() {
    var base = 12; PILL.style.bottom = "calc(" + base + "px + env(safe-area-inset-bottom, 0px))";
    for (var k = 0; k < 6; k++) {
      var r = PILL.getBoundingClientRect(), top = Infinity, seenEl = [];
      ["#anav-mini", ".px-orph", ".ln-pickbar"].forEach(function (s) { document.querySelectorAll(s).forEach(function (el) { if (seen(el)) { var q = el.getBoundingClientRect(); if (over(q, r)) top = Math.min(top, q.top); } }); });
      [[r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2], [(r.left + r.right) / 2, (r.top + r.bottom) / 2]].forEach(function (pt) {
        (document.elementsFromPoint ? document.elementsFromPoint(pt[0], pt[1]) : []).forEach(function (el) {
          if (el === PILL || PILL.contains(el) || seenEl.indexOf(el) >= 0) return; seenEl.push(el);
          var f = stuck(el); if (f && f !== PILL) { var q = f.getBoundingClientRect(); if (q.height < window.innerHeight * 0.5) top = Math.min(top, q.top); }   // 바닥에 붙은 줄(탭 줄 · 쓰는 칸) — 화면 절반 넘는 칸(옆 목차 등)은 빼고
        });
      });
      if (top === Infinity || top >= r.bottom) return;
      base += Math.ceil(r.bottom - top) + 8;
      PILL.style.bottom = "calc(" + base + "px + env(safe-area-inset-bottom, 0px))";
    }
  }
  var placeT = 0;
  function placeLater() { clearTimeout(placeT); placeT = setTimeout(pill, 160); }
  window.addEventListener("scroll", placeLater, { passive: true }); window.addEventListener("resize", placeLater);
  document.addEventListener("focusin", placeLater); document.addEventListener("focusout", function (e) { placeLater(); if (DIRTY && e.target.closest && e.target.closest(".tbp-ov")) setTimeout(function () { if (!typing()) paint(); }, 0); });
  document.addEventListener("selectionchange", placeLater);
  if (window.MutationObserver) new MutationObserver(function (ms) { if (ms.some(function (m) { return m.target === document.body || (m.target.matches && m.target.matches("dialog, .ln-pickbar, #anav-mini")); })) placeLater(); }).observe(document.body, { childList: true, attributes: true, attributeFilter: ["open", "hidden", "style", "class"], subtree: false });

  /* ── 누르기 · 쓰기 ── */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-tbp]"); if (!b || !b.closest(".tbp-ov")) return;
    var a = b.getAttribute("data-tbp"), act = document.activeElement;
    if (act && act !== b && act.closest && act.closest(".tbp-ov") && act.matches("textarea, input")) act.blur();   // 사파리는 단추가 초점을 안 가져가 칸이 「쓰는 중」으로 남는다
    if (a === "close") return close();
    if (a === "list") return open("list");
    if (a === "read") return open(b.getAttribute("data-id"));
    if (a === "go") return go();
    if (a === "resend") return send();
    if (a === "drop") return drop();
    if (a === "retry") return retry(b.getAttribute("data-id"));
    if (a === "chip") { UI.say = (String(UI.say || "").trim() ? String(UI.say).trim() + " · " : "") + b.getAttribute("data-c"); OV._h = ""; paint(); var f = OV.querySelector('[data-tbpf="say"]'); if (f) f.focus(); return; }
    if (a === "add") { var ta = OV.querySelector('[data-tbpf="paste"]'); UI.paste = ta ? ta.value : UI.paste; if (add("붙여 넣음", UI.paste, true)) { UI.paste = ""; toast("재료로 넣었어요."); } OV._h = ""; paint(); return; }
    if (a === "clear") { if (!confirm("담아 둔 재료 " + basket().length + "개를 비워요. 원래 화면 글은 그대로예요.")) return; if (!store([])) toast("이 기기 저장소에 쓰지 못해 비우지 못했어요."); paint(); return; }
    if (a === "del") { var L = basket(), i = +b.getAttribute("data-i"); L.splice(i, 1); if (!store(L)) toast("이 기기 저장소에 쓰지 못해 빼지 못했어요."); paint(); return; }
  });
  document.addEventListener("input", function (e) { var t = e.target, k = t && t.getAttribute && t.getAttribute("data-tbpf"); if (k && t.closest(".tbp-ov")) UI[k] = t.value; });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !OV || OV.hidden || e.isComposing) return;
    if (document.querySelector("dialog[open], .ln-sheet, .ln-vsheet")) return;   // 위에 뜬 창이 먼저 닫힌다
    e.preventDefault(); close();
  });

  if (PH) PH.on(PK, function () { paint(); });   // 사진을 넣고 빼고 읽는 동안 창을 다시 그린다

  /* ── 서버 — 이 앱 것만(build.py only) + 한 번 더 거른다 ── */
  claude.use("db").then(function (d) {
    if (!d) return; db = d;
    TB.init(d, function () { paint(); });
    d.collection("tb.page").onSnapshot(function (q) { var o = {}; q.docs.forEach(function (x) { var v = x.data() || {}; if (mine(v)) o[x.id] = v; }); PAGE = o; paint(); }, function () {});
    d.collection("tb.req").onSnapshot(function (q) {
      var o = {}; q.docs.forEach(function (x) { var v = x.data() || {}; if (mine(v)) o[x.id] = v; });
      Object.keys(o).forEach(function (id) {   // 이 화면에서 기다리던 것이 끝났다 — 한 번 알리고 「새 교과서」로
        var was = REQ[id]; if (was && (was.status === "대기" || was.status === "만드는 중") && o[id].status === "끝") { NEW[id] = 1; toast("📘 「" + clip(o[id].unit, 30) + "」 교과서가 다 됐어요 — 왼쪽 아래 「📘 새 교과서」를 눌러 열어요."); }
        if (was && (was.status === "대기" || was.status === "만드는 중") && o[id].status === "오류") toast("📘 「" + clip(o[id].unit, 30) + "」을 못 만들었어요 — " + clip(o[id].msg, 60));
      });
      REQ = o; paint();
    }, function () {});
  }, function () {});
  if (param()) { PUSHED = false; show(param()); }   // 주소로 바로 연 교과서(다시 열기 · 링크)
  pill();
  return { open: open, close: close, add: add, basket: basket, list: all, _st: function () { return { PAGE: PAGE, REQ: REQ, SEND: SEND, VIEWING: VIEWING }; } };
})();
