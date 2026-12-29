  /* ---------- 📌 다음에도 적용할 기준 — 화면 (계산은 home-feedback.js FB · 2026-12-29)
     ① 업무 대화 방(#work/talk/…)에서 고른 일의 원래 대화(WT)가 열려 있으면, 따로 누르지 않아도 내 말에서 후보를 찾는다(AI 답 · 초안 · 명령 · 제안 글 제외).
     ② 검수 · 대화 아래에 「📌 다음에도 적용할 기준 n건」 한 줄만 접어 둔다 — 펼치면 근거(시각 · 신호 · 원래 입력) · 제외(이유) · 범위(이번 건 기본 · 프로젝트 한정 · 공통 스킬 · 자동화 검토)
        · 제안 글 준비(복사 · 대화 칸 쓰던 글 뒤에 붙이기만 — 보내지 않음). 상태는 「감지 · 준비 · 복사 · 붙임 · 뺌」뿐, 「적용됨」은 없다.
     ③ 주간 결산(#today/weekly)에 서로 다른 일에서 되풀이된 기준 묶음 — 기존 스킬 개선 · 신규 자동화 · 공통 기준 검토 제안, 날짜 · 근거 · 원래 일로 가는 링크(↩ 주간 결산으로 돌아옴).
     재료: 화면이 이미 연 대화(WT.turns)와 업무 대화가 처음 고를 일을 찾으며 이미 읽은 문서(FBV.see)뿐 — 새로 읽기 · 동기화 · AI 호출 · 예약 · 저장소 쓰기 · 보내기 없음.
     이 기기에만: localStorage brainy-fb-idx(문장 없는 색인 — 일 번호 · 프로젝트 · 전문방 · 신호 · 낱말 묶음 · 시각) · brainy-fb-sel(고른 범위 · 상태, 글 없음)
       · sessionStorage brainy-fb-focus · brainy-fb-back(주간 → 원래 일 → 주간). 고친 제안 글은 이 화면 메모리에만.
     접점(다른 담당 UI 와 합칠 때): FBV.slot(meta) 자리 html · FBV.sync() 다시 그린 뒤 한 번 · FBV.see(문서 주소, 문서, meta) 이미 읽은 대화 넘기기 · FBV.weekly() 주간 카드 html
       · 누름은 data-fbact 만 이 파일이 듣는다(홈 data-act 와 안 섞임) · 쓰는 칸은 data-ime(한글 조합 중 홈이 다시 그리지 않음). ---------- */
  var FBV = (function () {
    var LS_IDX = "brainy-fb-idx", LS_SEL = "brainy-fb-sel", SS_FOCUS = "brainy-fb-focus", SS_BACK = "brainy-fb-back";
    var M = { open: false, sub: {}, text: {}, last: "", obs: null, msgs: null, tm: 0, tap: 0, pend: false, wk: "", doc: "", html: "", hit: "", miss: false, isig: "" };
    var on = function () { return typeof FB === "object" && FB && typeof FB.detect === "function"; };
    function get(k, d, ss) { try { var v = (ss ? sessionStorage : localStorage).getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
    function put(k, v, ss) { try { var st = ss ? sessionStorage : localStorage; if (v == null) st.removeItem(k); else st.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function sel() { var o = get(LS_SEL, {}); return o && typeof o === "object" ? o : {}; }
    function selPut(id, patch) {
      var o = sel(); o[id] = Object.assign({}, o[id] || {}, patch, { t: Date.now() });
      var ks = Object.keys(o).sort(function (a, b) { return (o[b].t || 0) - (o[a].t || 0); }); ks.slice(300).forEach(function (k) { delete o[k]; });
      put(LS_SEL, o);
    }
    function idxGet() { return FB.okIdx(get(LS_IDX, null)); }
    function fx(s) { return typeof esc === "function" ? esc(s) : String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function cl(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }

    /* 다시 그리기 직전에 지금 화면의 펼침을 읽는다 — toggle 알림은 늦게 와서 그사이 다시 그리면 펼침이 뒤바뀐다 */
    function capture() {
      var f = document.getElementById("fb-fold"); if (!f) return;
      M.open = f.open; f.querySelectorAll("details[data-fbsub]").forEach(function (d) { M.sub[d.getAttribute("data-fbsub")] = d.open; });
    }
    /* ---------- ① 자리 · 이미 읽은 문서 ---------- */
    function slot(m) {
      if (!on() || !m || !m.doc || !m.wk) return "";
      capture();
      var keep = M.wk === m.wk && M.doc === m.doc ? M.html.replace(/^<details class="fb-fold" id="fb-fold"(?: open)?>/, '<details class="fb-fold" id="fb-fold"' + (M.open ? " open" : "") + ">") : "";   /* 홈이 화면을 통째로 다시 그려도 같은 일이면 지난 그림을 먼저 — 깜빡임 · 펼침 유지, 곧 sync 가 다시 맞춘다 */
      M.last = "";
      return '<div class="fb-slot" id="fb-slot" data-doc="' + fx(m.doc) + '" data-wk="' + fx(m.wk) + '" data-proj="' + fx(m.proj || "") + '" data-kind="' + fx(m.kind || "") + '" data-kl="' + fx(m.kindLabel || "") +
        '" data-title="' + fx(m.title || "") + '" data-sk="' + fx((m.skills || []).join("|")) + '">' + keep + "</div>";
    }
    function metaOf(el) { var d = el.dataset; return { doc: d.doc, wk: d.wk, proj: d.proj || "", kind: d.kind || "", kindLabel: d.kl || "", title: d.title || "", skills: d.sk ? d.sk.split("|") : [] }; }
    function index(doc, turns, meta, cands) {
      if (!turns || !turns.length) return;   /* 아직 못 읽은 대화(빈 칸)로 색인을 지우지 않는다 */
      var k = JSON.stringify([doc, meta.wk, meta.proj, turns.length, (turns[0] || {}).at, cands.map(function (c) { return c.id + c.n + c.at; })]);
      if (k === M.isig) return; M.isig = k;   /* 답이 흐르는 동안 같은 색인을 거듭 쓰지 않게 */
      put(LS_IDX, FB.merge(idxGet(), doc, meta, cands, turns));
    }
    function see(doc, d, meta) {
      if (!on() || !doc || !d || !Array.isArray(d.turns) || !meta || !meta.wk) return;
      try { var r = FB.detect(d.turns, { wk: meta.wk, proj: meta.proj }); index(doc, d.turns, meta, r.cands); } catch (e) {}
    }

    /* ---------- ② 접힌 한 줄 ---------- */
    var ST = { prep: "제안 글 준비 · 아직 적용 안 됨(/log 확인 전)", copied: "복사함 · 아직 적용 안 됨 — 붙여 넣으면 /log 가 확인을 물어요", appended: "대화 칸 쓰던 글 뒤에 붙임 · 보내지 않았어요 · 아직 적용 안 됨", skip: "뺌 — 주간 묶음에도 안 들어가요" };
    function draftOf(c, m, scope) { return FB.draft(c, { scope: scope, wk: m.wk, proj: m.proj, title: m.title, kindLabel: m.kindLabel, skills: m.skills }); }
    function candHtml(c, m, s) {
      var x = s[c.id] || {}, scope = FB.SCOPE_OF[x.scope] ? x.scope : "once", st = x.st || "", L = FB.CLS[c.cls] || {};
      var h = '<li class="fb-c fb-' + c.cls + '" id="fbc-' + fx(c.id) + '" data-id="' + fx(c.id) + '">';
      h += '<p class="fb-q"><span aria-hidden="true">' + (L.icon || "") + "</span> 「" + fx(c.text) + "」</p>";
      h += '<p class="small muted fb-ev">근거 ' + fx(FB.when(c.at)) + " 내 말 · 신호 「" + fx(c.cue) + "」 · " + fx(L.label || "") + (c.n > 1 ? " · 같은 말 " + c.n + "번(한 줄로)" : "") + "</p>";
      h += '<details class="fb-orig"' + (M.sub["o" + c.id] ? " open" : "") + ' data-fbsub="o' + fx(c.id) + '"><summary>원래 입력 그대로 보기</summary><p class="fb-msg">' + fx(String(c.msg || "").slice(0, 1500)) + "</p></details>";
      h += '<div class="fb-scopes" role="group" aria-label="적용 범위 — 기본은 이번 건">' + FB.SCOPES.map(function (o) {
        return '<button type="button" class="chip fb-sc" data-fbact="scope" data-id="' + fx(c.id) + '" data-v="' + o[0] + '" aria-pressed="' + (scope === o[0]) + '">' + fx(o[1]) + (c.suggest === o[0] && o[0] !== "once" ? ' <span class="fb-rec">추천</span>' : "") + "</button>";
      }).join("") + "</div>";
      h += '<div class="row fb-acts"><button type="button" class="btn" data-fbact="prep" data-id="' + fx(c.id) + '">✍ 제안 글 준비</button><button type="button" class="btn quiet" data-fbact="skip" data-id="' + fx(c.id) + '">빼기</button></div>';
      if (st === "prep" || st === "copied" || st === "appended") {
        var tx = M.text[c.id] != null ? M.text[c.id] : (M.text[c.id] = draftOf(c, m, scope));
        h += '<label class="fb-sr" for="fbt-' + fx(c.id) + '">제안 글 — 고쳐도 돼요(이 화면에만)</label><textarea class="fb-draft" id="fbt-' + fx(c.id) + '" data-ime="1" data-fbt="' + fx(c.id) + '" rows="7" spellcheck="false">' + fx(tx) + "</textarea>";
        h += '<div class="row fb-acts"><button type="button" class="btn" data-fbact="copy" data-id="' + fx(c.id) + '">📋 복사</button><button type="button" class="btn quiet" data-fbact="append" data-id="' + fx(c.id) + '" title="대화 칸에 쓰던 글은 그대로 두고 뒤에 붙여요 — 보내기는 ↑ 로 직접">대화 칸 글 뒤에 붙이기</button></div>';
      }
      h += '<p class="small fb-st" id="fbs-' + fx(c.id) + '" role="status">' + fx(ST[st] || "감지만 했어요 · 아직 적용 안 됨") + "</p>";
      return h + "</li>";
    }
    function foldHtml(m, r, s, back) {
      var live = r.cands.filter(function (c) { return (s[c.id] || {}).st !== "skip"; }), gone = r.cands.filter(function (c) { return (s[c.id] || {}).st === "skip"; });
      var next = live.filter(function (c) { return c.cls !== "once"; }), once = live.filter(function (c) { return c.cls === "once"; });
      if (!r.cands.length && !r.skipped.length) return "";
      var byAt = function (a, b) { return String(b.at).localeCompare(String(a.at)); };
      var sub = [once.length ? "이번 건 " + once.length : "", r.skipped.length ? "제외 " + r.skipped.length : "", gone.length ? "뺌 " + gone.length : "", "아직 적용 안 됨"].filter(Boolean).join(" · ");
      var h = '<details class="fb-fold" id="fb-fold"' + (M.open ? " open" : "") + '><summary class="fb-sum"><span class="fb-h">📌 다음에도 적용할 기준 <b class="num">' + next.length + "</b>건</span>" + '<span class="small muted fb-sub">' + fx(sub) + "</span></summary><div class=\"fb-in\">";
      h += '<p class="small muted">이 일 대화에서 내가 보낸 말만 골랐어요(AI 답 · 초안 · /명령 · 인용 · 코드 · 취소 · 부정 · 묻는 말은 뺌). 범위는 「이번 건」이 기본이고, 추천은 표시만 해요. 아무것도 적용하거나 보내지 않았어요.</p>';
      if (back) h += '<p class="fb-back"><a class="btn quiet" href="' + fx(back) + '" data-fbact="back">↩ 주간 결산으로</a></p>';
      if (next.length || once.length) h += '<ol class="fb-list">' + next.sort(byAt).concat(once.sort(byAt)).map(function (c) { return candHtml(c, m, s); }).join("") + "</ol>";
      else h += '<p class="small muted">남은 후보가 없어요.</p>';
      if (gone.length) h += '<details class="fb-more"' + (M.sub.gone ? " open" : "") + ' data-fbsub="gone"><summary>뺀 것 ' + gone.length + '</summary><ul class="fb-ex">' + gone.map(function (c) {
        return '<li><span>「' + fx(cl(c.text, 80)) + '」</span> <button type="button" class="btn quiet" data-fbact="unskip" data-id="' + fx(c.id) + '">되돌리기</button></li>'; }).join("") + "</ul></details>";
      if (r.skipped.length) h += '<details class="fb-more"' + (M.sub.ex ? " open" : "") + ' data-fbsub="ex"><summary>제외 ' + r.skipped.length + ' — 신호는 있었지만 기준으로 안 봄</summary><ul class="fb-ex">' + r.skipped.map(function (x) {
        return "<li><b>" + fx(x.why) + "</b> · " + fx(cl(x.text, 80)) + "</li>"; }).join("") + "</ul></details>";
      return h + '<p class="small muted fb-foot">이 기기에만 기억해요(고른 범위 · 상태). 볼트 · Slack · 스킬 · 예약은 그대로예요 — 반영은 /log 확인 뒤.</p></div></details>';
    }
    function observe() {
      var ms = document.getElementById("wt-msgs");
      if (!ms || M.msgs === ms || typeof MutationObserver === "undefined") return;
      if (M.obs) M.obs.disconnect();
      M.msgs = ms; M.obs = new MutationObserver(function () { clearTimeout(M.tm); M.tm = setTimeout(sync, 350); });
      M.obs.observe(ms, { childList: true, subtree: true, characterData: true });
    }
    function sync() {
      if (!on()) return;
      observe();
      var el = document.getElementById("fb-slot"); if (!el) return;
      var m = metaOf(el);
      if (typeof WT === "undefined" || WT.cur() !== m.doc) { if (el.innerHTML) el.innerHTML = ""; M.last = ""; M.html = ""; return; }   /* 다른 칸이 열려 있으면 그 말을 이 일에 붙이지 않는다 */
      var turns = WT.turns() || [], r;
      try { r = FB.detect(turns, { wk: m.wk, proj: m.proj, skills: m.skills }); } catch (e) { return; }
      dpRefresh();
      index(m.doc, turns, m, r.cands);
      var s = sel(), focus = get(SS_FOCUS, null, true), back = get(SS_BACK, null, true);
      if (M.wk !== m.wk || M.doc !== m.doc) { M.wk = m.wk; M.doc = m.doc; M.hit = ""; M.miss = false; M.open = false; M.html = ""; }   /* 다른 일로 오면 펼침 · 표시를 새로 */
      var jump = false;
      if (focus && focus.wk === m.wk && turns.length) {   /* 주간 결산에서 온 기준 — 펼치고 그 줄로 */
        var hit = r.cands.filter(function (c) { return c.id === focus.id; })[0] || (focus.ids ? r.cands.filter(function (c) { return focus.ids.indexOf(c.id) >= 0; })[0] : null);
        M.open = true; M.hit = hit ? hit.id : ""; M.miss = !hit; jump = !!hit;
        put(SS_FOCUS, null, true);
      }
      var sig = JSON.stringify([m.wk, r.cands.map(function (c) { return [c.id, c.n, c.at, (s[c.id] || {}).scope, (s[c.id] || {}).st]; }), r.skipped.length, back, M.hit, M.miss]);
      if (sig === M.last && el.firstChild) return;
      var a = document.activeElement; if (a && el.contains(a) && a.tagName === "TEXTAREA") { M.pend = true; return; }   /* 고치는 중엔 다시 그리지 않는다 */
      M.pend = false; M.last = sig; capture();
      el.innerHTML = M.html = foldHtml(m, r, s, back && back.wk === m.wk ? back.href : "") + (M.miss ? '<p class="small notice fb-miss" role="status">주간 결산에서 고른 기준이 이 대화에 지금은 없어요 — 지워졌거나 지난 대화로 넘어갔어요.</p>' : "");
      var li = M.hit && document.getElementById("fbc-" + M.hit);
      if (li) { li.classList.add("fb-hit"); if (jump) setTimeout(function () { try { li.scrollIntoView({ block: "nearest" }); } catch (e) {} }, 0); }
    }
    function find(id) {
      var el = document.getElementById("fb-slot"); if (!el || typeof WT === "undefined") return null;
      var m = metaOf(el); if (WT.cur() !== m.doc) return null;
      var c = FB.detect(WT.turns() || [], { wk: m.wk, proj: m.proj, skills: m.skills }).cands.filter(function (x) { return x.id === id; })[0];
      return c ? { c: c, m: m } : null;
    }
    function say(id, msg) { var p = document.getElementById("fbs-" + id); if (p) p.textContent = msg; }
    function copy(tx, done) {
      if (!tx || !navigator.clipboard || !navigator.clipboard.writeText) { done(false); return; }
      navigator.clipboard.writeText(tx).then(function () { done(true); }, function () { done(false); });
    }
    function redraw() { M.last = ""; sync(); }
    function act(t, ev) {
      var a = t.getAttribute("data-fbact"), id = t.getAttribute("data-id") || "";
      if (a === "go") { put(SS_FOCUS, { wk: t.getAttribute("data-wk") || "", id: id, ids: (t.getAttribute("data-ids") || "").split(",").filter(Boolean) }, true); put(SS_BACK, { wk: t.getAttribute("data-wk") || "", href: "#today/weekly" }, true); return; }   /* 기본 이동 그대로 */
      if (a === "back") { put(SS_BACK, null, true); return; }
      if (a === "wcopy") { var w = document.getElementById("fbw-" + id), mm = document.getElementById("fbwm-" + id); copy(w ? w.value : "", function (ok) { if (mm) mm.textContent = ok ? "복사했어요 — 붙여 넣으면 /log 가 확인을 물어요. 아직 아무것도 적용하지 않았어요." : "복사하지 못했어요 — 글을 길게 눌러 직접 복사해 주세요."; }); return; }
      var f = find(id); if (!f) return;
      var s = sel(), x = s[id] || {};
      if (a === "scope") {
        var v = t.getAttribute("data-v"); if (!FB.SCOPE_OF[v]) return;
        selPut(id, { scope: v });
        if (M.text[id] != null) {   /* 고친 글은 두고 범위 · 재검증 줄만 바꾼다 */
          var fresh = draftOf(f.c, f.m, v).split("\n"), line = function (h) { return fresh.filter(function (l) { return l.indexOf(h) === 0; })[0]; };
          M.text[id] = M.text[id].split("\n").map(function (l) { return /^- 범위: /.test(l) ? line("- 범위: ") : /^- 재검증: /.test(l) ? line("- 재검증: ") : l; }).join("\n");
        }
        redraw(); return;
      }
      if (a === "prep") { if (M.text[id] == null) M.text[id] = draftOf(f.c, f.m, FB.SCOPE_OF[x.scope] ? x.scope : "once"); if (!x.st || x.st === "skip") selPut(id, { st: "prep" }); redraw(); var ta = document.getElementById("fbt-" + id); if (ta) try { ta.scrollIntoView({ block: "nearest" }); } catch (e) {} return; }
      if (a === "skip") { selPut(id, { st: "skip" }); redraw(); return; }
      if (a === "unskip") { selPut(id, { st: M.text[id] != null ? "prep" : "" }); redraw(); return; }
      if (a === "copy") {
        var tc = document.getElementById("fbt-" + id); copy(tc ? tc.value : "", function (ok) {
          if (ok) { selPut(id, { st: "copied" }); M.last = ""; say(id, ST.copied); } else say(id, "복사하지 못했어요 — 글을 길게 눌러 직접 복사해 주세요. 아직 적용 안 됨.");
        }); return;
      }
      if (a === "append") {
        if (Date.now() - M.tap < 1500) return; M.tap = Date.now();
        var tt = document.getElementById("fbt-" + id), tx = tt ? tt.value : "";
        if (!tx.trim() || typeof WT === "undefined" || WT.cur() !== f.m.doc) { say(id, "이 일 대화 칸이 열려 있지 않아요 — 붙이지 않았어요."); return; }
        WT.fill(f.m.doc, tx, { append: true });   /* 쓰던 글은 그대로 · 같은 글이면 다시 안 붙임 · 보내지 않음 */
        selPut(id, { st: "appended" }); M.last = ""; say(id, ST.appended); return;
      }
    }
    document.addEventListener("click", function (ev) { var t = ev.target && ev.target.closest && ev.target.closest("[data-fbact]"); if (t && on()) act(t, ev); });
    document.addEventListener("input", function (ev) { var t = ev.target; if (t && t.getAttribute && t.getAttribute("data-fbt")) { M.text[t.getAttribute("data-fbt")] = t.value; } });
    document.addEventListener("focusout", function (ev) { var t = ev.target; if (t && t.getAttribute && t.getAttribute("data-fbt") && M.pend) setTimeout(function () { if (!(document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-fbt"))) redraw(); }, 0); });
    document.addEventListener("toggle", function (ev) {
      var t = ev.target; if (!t || !t.matches) return;
      if (t.id === "fb-fold") M.open = t.open; else if (t.getAttribute("data-fbsub")) M.sub[t.getAttribute("data-fbsub")] = t.open;
    }, true);

    /* ---------- ③ 주간 결산 카드 ---------- */
    function infoMap() {
      var I = {};
      try { var X = thIdx(thBuild()); Object.keys(X).forEach(function (k) { var r = X[k]; I[k] = { title: typeof noT === "function" ? noT(r.title) : r.title, proj: r.proj || "", kind: r.kindId || "" }; }); } catch (e) {}
      return I;
    }
    var KIND = { skill: ["🛠", "기존 스킬 개선 검토"], auto: ["⏰", "신규 자동화 검토"], new: ["🧩", "공통 기준 · 새 스킬 후보 검토"] };
    function weekly(o) {
      if (!on()) return "";
      o = o || {};
      var s = sel(), I = infoMap(), idx = idxGet(), now = o.now || Date.now();
      var opts = { now: now, days: 7, knownOnly: true, skip: function (id) { return (s[id] || {}).st === "skip"; },
        scope: function (id) { return (s[id] || {}).scope; }, info: function (wk) { return I[wk] || null; },
        skillsOf: function (k) { try { return TALKHUB.kindInfo(k).skills || []; } catch (e) { return []; } } };
      var G = FB.weekly(idx, opts), wkN = FB.weekItems(idx, opts).length;
      var h = '<section class="card fb-week" id="fb-week" aria-label="여러 일에서 되풀이된 기준"><details class="fb-wf"' + (G.length ? " open" : "") + '><summary><b>📌 여러 일에서 되풀이된 기준 <span class="num">' + G.length + "</span>묶음</b>" +
        ' <span class="small muted">지난 7일 · 이 기기에서 연 업무 대화의 기준 후보 ' + wkN + "건</span></summary><div class=\"fb-in\">";
      if (!G.length) h += '<p class="small muted">아직 두 일 이상에서 되풀이된 기준이 없어요. 업무 대화를 열면 그 대화의 「📌 다음에도 적용할 기준」이 여기 모여요(열어 본 대화만 · 새로 읽지 않음).</p>';
      G.forEach(function (g) {
        var K = KIND[g.kind] || KIND.new;
        h += '<article class="fb-g" id="fbg-' + fx(g.id) + '"><h3><span aria-hidden="true">' + K[0] + "</span> " + fx(K[1]) + (g.kind === "skill" ? " — " + fx(g.skills.join(" · ")) : "") + "</h3>";
        h += '<p class="small"><b>겹친 말</b> ' + fx(g.sig.join(" · ") || "—") + " · 일 " + g.works.length + "개 · " + fx(FB.day(g.first)) + "~" + fx(FB.day(g.last)) + " · " + fx(g.scope === "project" ? "프로젝트 한정 후보 — " + g.projs[0] : "여러 프로젝트 공통 후보") + "</p>";
        h += '<ul class="fb-ws">' + g.works.map(function (w) {
          var last = w.ids[w.ids.length - 1];
          return '<li><a class="fb-go" href="#work/talk/id/' + fx(w.wk) + '" data-fbact="go" data-wk="' + fx(w.wk) + '" data-id="' + fx(last) + '" data-ids="' + fx(w.ids.join(",")) + '">↩ ' + fx(w.title || w.wk) + "</a>" +
            ' <span class="small muted">' + fx(w.proj || "프로젝트 없음") + " · " + fx(FB.day(w.at)) + " · 신호 「" + fx(w.cue) + "」" + (w.gone ? " · 지금 목록에서 못 찾음" : "") + "</span></li>";
        }).join("") + "</ul>";
        h += '<details class="fb-wd"><summary>제안 글 보기 · 복사</summary><label class="fb-sr" for="fbw-' + fx(g.id) + '">주간 제안 글</label><textarea class="fb-draft" id="fbw-' + fx(g.id) + '" data-ime="1" rows="8" spellcheck="false">' +
          fx(FB.weekDraft(g)) + '</textarea><div class="row fb-acts"><button type="button" class="btn" data-fbact="wcopy" data-id="' + fx(g.id) + '">📋 복사</button></div><p class="small" id="fbwm-' + fx(g.id) + '" role="status">아직 아무것도 적용하지 않았어요.</p></details></article>';
      });
      return h + '<p class="small muted fb-foot">원래 말은 각 일의 대화에서 확인해요(↩ 로 가면 그 기준이 펼쳐지고 「↩ 주간 결산으로」가 떠요). 스킬 · 예약 · 노트는 만들거나 고치지 않아요.</p></div></details></section>';
    }
    return { slot: slot, sync: sync, see: see, weekly: weekly, _M: M };
  })();
