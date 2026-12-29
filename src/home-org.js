  /* ---------- 🗂 세부 조직도 — 대화 상단 · 내 일 목록 머리의 「조직도」 단추(data-act="thorg" data-wk)로 바로 여는 창 (2026-12-29)
     · 한곳에서: 프로젝트 › 실제 전문방(부서) › 업무 대화. 지금 대화가 있는 프로젝트 · 방은 펼치고 나머지는 접는다. 찾기 칸 하나.
     · 맨 위 「지금 여기」: 프로젝트 · 원래 방 · 지금 보는 방(다르면 둘 다) · 담당 · 검수 자리 · 일 번호(wk) · 업무 번호.
     · 맨 아래 「공통 전문방 15곳 · 스킬」 하나 — 방마다 #work/talk/skill/<id>.
     · 하는 일은 열기 · 이동 · 닫기뿐. 승인 · 발송 · 상태 변경 없음. 이동은 thAct("thsel") 그대로(쓰던 글은 칸마다 남음).
       지금 대화와 같은 일을 누르면 닫기만. 답변 중에도 열린다(대화 칸 · 쓰는 칸을 건드리지 않음).
     · 폰(899px 이하)은 아래에서 올라오는 시트, 컴퓨터는 가운데 창 — 둘 다 <dialog> showModal(포커스 가둠 · Esc 닫기 · 닫으면 누른 단추로 포커스).
     home-talkhub.js의 thAct에서 연다. ---------- */
  var thOrgS = { dlg: null, from: null, wk: "", q: "", comp: false };
  function thOrgTask(r) { try { return r && r.src === "task" && typeof taskByKey === "function" ? taskByKey(r.key) : null; } catch (e) { return null; } }
  function thOrgCur(wk) {
    var B = thBuild(), idx = thIdx(B), R = thRoute() || {};
    if (!wk && !R.proj && !R.skill && thRoute()) wk = S.thSel || "";
    if (!wk && !thRoute()) {
      var pm = /^#work\/p\/([^/]+)$/.exec(location.hash), tt = document.querySelector("#app .tt.on[data-ttn]");
      if (pm) try { R.proj = decodeURIComponent(pm[1]); } catch (e) {}
      var row = tt && thDestOfName(tt.getAttribute("data-ttn"));
      if (row && (!R.proj || R.proj === row.group)) wk = row.wk;
    }
    var r = wk ? idx[wk] || null : null;
    return { B: B, r: r, wk: r ? r.wk : "", R: R };
  }
  function thOrgKindLabel(id) { var k = TALKHUB.kindInfo(id); return k.icon + " " + k.label; }
  function thOrgHere(C) {
    var r = C.r, R = C.R, h = [];
    if (!r) {
      var where = R.skill ? "공통 전문방 · " + thOrgKindLabel(R.kind) : R.proj ? "📁 " + thOrgProject(R.proj) + (R.kind && TALKHUB.isKind(R.kind) ? " › " + thOrgKindLabel(R.kind) : " · 프로젝트 방") : "고른 업무 대화 없음";
      return '<section class="tho-here" aria-label="지금 여기"><h3 class="tho-h">지금 여기</h3><p class="tho-path"><b>' + esc(where) + '</b></p><p class="small">아래 목록에서 업무 대화를 고르면 그 일의 원래 방으로 가요.</p></section>';
    }
    var orig = TALKHUB.kindInfo(r.kindId), t = thOrgTask(r), pn = r.group || r.proj || "단독 태스크";
    var active = thRelayWork(r), K = active ? TALKHUB.kindInfo(active.kindTo) : orig;
    var rv = t ? thReview(r, t) : null, check = active && active.check !== (rv && rv.label) && active.check || K.gate;
    h.push('<section class="tho-here" aria-label="현재 대화"><h3 class="tho-h">현재 대화</h3>');
    h.push('<p class="tho-path"><span class="tho-crumb">' + esc(thOrgProject(pn)) + '</span> › <span class="tho-crumb">' + esc(orig.label) + '</span>' + ' › <b>' + esc(thOrgConvo(r)) + '</b>' + '</p><strong class="tho-title">' + esc(noT(r.title)) + '</strong>');
    h.push('<dl class="tho-dl"><dt>현재 담당</dt><dd>' + esc(thOrgRoomName(K)) + (K.id !== orig.id ? " (전환)" : "") + '</dd>');
    if (rv && rv.href) h.push('<dt>검수</dt><dd><a href="' + esc(rv.href) + '" data-tho="nav">' + esc(rv.label) + ' ↗</a></dd>');
    h.push('</dl><details class="tho-extra"><summary>스킬·검수 기준과 일 번호</summary>');
    h.push('<p>' + thPill(r) + ' · <code>' + esc(r.wk) + '</code></p>');
    if (active && active.goal) h.push('<p>개선 목표 · ' + esc(active.goal) + '</p>');
    if (K.skills.length || (active && active.skill)) h.push('<p>스킬 후보 · ' + esc(active && active.skill || K.skills.join(" · ")) + '</p>');
    if (K.how) h.push('<p>' + esc(K.how) + '</p>');
    if (check) h.push('<p>검수 기준 · ' + esc(check) + '</p>');
    h.push('</details></section>');
    return h.join("");
  }
  /* 이 줄을 누르면 열리는 실제 대화 이름 — home-talkhub.js thDest(광고 실습 과 · 이 일의 전용 대화 · 업무판)와 같은 판정. 담당 전환이면 「지금 담당」도 */
  function thOrgConvo(r) {
    var d = typeof thDest === "function" ? thDest(r) : null; if (!d) return "";
    return (d.now ? "지금 담당 " + d.now.label + " · " : "") + d.tx;
  }
  function thOrgProject(g) { return thIsSolo(g) && typeof grpLabel === "function" ? grpLabel(g) : g; }
  function thOrgRoomName(K) {
    var tm = thTeam(K);
    return (tm && tm !== "공통" ? tm + " · " : "") + K.label;
  }
  function thOrgMatch(r, q) {
    if (!q) return true;
    var k = TALKHUB.kindInfo(r.kindId), names = [thOrgConvo(r), noT(r.title), r.wk, r.proj, thOrgProject(r.group || r.proj || "단독 태스크"), thOrgRoomName(k), k.skills.join(" ")];
    (r.ops || []).forEach(function (o) { names.push(o.id); });
    if (r.src === "task" && dpGet(DP_LS + r.wk, null)) {
      var active = thRelayWork(r);
      if (active) names.push(thOrgRoomName(TALKHUB.kindInfo(active.kindTo)), active.skills.join(" "), active.skill);
    }
    var key = TALKHUB.nfc(names.join(" ")).toLowerCase();
    return q.split(/\s+/).every(function (w) { return key.indexOf(w) >= 0; });
  }
  function thOrgTree(C, q) {
    q = TALKHUB.nfc(String(q || "").trim()).toLowerCase();
    var curP = C.r ? TALKHUB.nfc(C.r.group || C.r.proj || "단독 태스크") : C.R.proj ? TALKHUB.nfc(C.R.proj) : "", hits = 0, h = [];
    C.B.projects.slice().sort(function (a,b) { return Number(TALKHUB.nfc(b.name) === curP) - Number(TALKHUB.nfc(a.name) === curP); }).forEach(function (P) {
      var ks = P.kinds.map(function (K) { return { K: K, rows: K.rows.filter(function (r) { return thOrgMatch(r, q); }) }; }).filter(function (x) { return x.rows.length; });
      if (!ks.length) return;
      var n = ks.reduce(function (a, x) { return a + x.rows.length; }, 0), isCur = TALKHUB.nfc(P.name) === curP; hits += n;
      h.push('<details class="tho-p' + (isCur ? " tho-cur" : "") + '"' + (isCur || q ? " open" : "") + '><summary><span class="tho-pn">' + (P.arch ? "🗄 " : P.solo ? "📎 " : "📁 ") + esc(thOrgProject(P.name)) + '</span><b class="num">' + n + "</b>" + (isCur ? '<span class="tho-tag">지금</span>' : "") + "</summary>");
      if (isCur && C.r) ks.sort(function(a,b) { return Number(b.K.id === C.r.kindId) - Number(a.K.id === C.r.kindId); });
      ks.forEach(function (x) {
        var K = x.K, kCur = isCur && C.r && C.r.kindId === K.id;
        h.push('<details class="tho-k"' + (kCur || q || (isCur && !C.r) ? " open" : "") + '><summary><span>' + esc(thOrgRoomName(K)) + '</span><b class="num">' + x.rows.length + "</b>" + (K.skills.length ? '<span class="tho-sk">' + esc(K.skills.join(" · ")) + "</span>" : "") + "</summary><ul>");
        x.rows.forEach(function (r) {
          var me = C.r && r.wk === C.r.wk;
          h.push('<li><button type="button" class="tho-row' + (me ? " on" : "") + '" data-tho="go" data-wk="' + esc(r.wk) + '"' + (me ? ' aria-current="true"' : "") + '><span class="tho-t">' + (me ? "👉 " : "") + esc(noT(r.title)) + "</span>" + thPill(r) + '<code class="tho-wk">' + esc(r.wk) + "</code>" + '<span class="tho-to">→ ' + esc(thOrgConvo(r)) + "</span></button></li>");
        });
        h.push("</ul></details>");
      });
      h.push("</details>");
    });
    if (!hits) return '<p class="small" role="status">' + (q ? "「" + esc(q) + "」에 맞는 업무 대화가 없어요." : "아직 업무 대화가 없어요.") + "</p>";
    return (q ? '<p class="small" role="status">' + hits + "개 찾음</p>" : "") + h.join("");
  }
  function thOrgRooms() {
    var ids = TALKHUB.table().order;
    if (!ids.length) try { ids = TALKHUB.rooms({ projects: [] }, null).map(function (x) { return x.id; }); } catch (e) { ids = []; }
    return '<details class="tho-rooms"><summary>공통 전문방 ' + ids.length + "곳 · 스킬 찾아가기</summary><ul>" + ids.map(function (id) {
      var K = TALKHUB.kindInfo(id);
      return '<li><a class="tho-room" href="' + esc(thSkillHref(id)) + '" data-tho="nav"><span>' + esc(thOrgRoomName(K)) + "</span>" + (K.skills.length ? '<span class="tho-sk">' + esc(K.skills.join(" · ")) + "</span>" : "") + "</a></li>";
    }).join("") + "</ul></details>";
  }
  function thOrgBody(C) {
    return '<header class="tho-top"><h2 id="tho-title">🗂 세부 조직도</h2><button type="button" class="btn quiet tho-x" data-tho="close" aria-label="조직도 닫기">✕</button></header>' +
      '<div class="tho-scroll">' + thOrgHere(C) +
      '<section class="tho-tree" aria-label="프로젝트 › 전문방 › 업무 대화"><h3 class="tho-h">프로젝트 › 전문방 › 업무 대화</h3>' +
      '<input type="search" id="tho-q" class="tho-q" placeholder="프로젝트 · 담당 · 스킬 · 대화 찾기" aria-label="조직도에서 찾기" autocomplete="off" data-ime="1" value="' + esc(thOrgS.q) + '">' +
      '<div id="tho-list">' + thOrgTree(C, thOrgS.q) + "</div></section>" + thOrgRooms() +
      '<p class="small tho-note">여기서는 보기 · 이동만 해요. 승인 · 보내기 · 상태 바꾸기는 하지 않아요.</p></div>';
  }
  function thOrgClose() {
    var d = thOrgS.dlg; if (!d) return;
    if (d.open) { try { d.close(); } catch (e) { d.removeAttribute("open"); } }
  }
  function thOrgEnsure() {
    if (thOrgS.dlg && document.body.contains(thOrgS.dlg)) return thOrgS.dlg;
    var d = document.createElement("dialog");
    d.className = "tho-dlg"; d.setAttribute("aria-labelledby", "tho-title");
    d.addEventListener("close", function () {
      var f = thOrgS.from; thOrgS.from = null; document.documentElement.classList.remove("tho-lock");
      if (f && document.body.contains(f)) try { f.focus({ preventScroll: true }); } catch (e) {}
    });
    d.addEventListener("click", function (e) {
      if (e.target === d) { thOrgClose(); return; }   /* 바깥(배경) 누르면 닫기 */
      var b = e.target.closest && e.target.closest("[data-tho]"); if (!b || !d.contains(b)) return;
      var a = b.getAttribute("data-tho");
      e.stopPropagation();
      if (a === "close") { thOrgClose(); return; }
      if (a === "nav") { thOrgS.from = null; thOrgClose(); return; }   /* 링크는 그대로 따라감 — 창만 닫기 */
      if (a === "go") {
        e.preventDefault();
        var wk = b.getAttribute("data-wk") || "", cur = thOrgCur(thOrgS.wk), R = cur.R;
        var same = wk && wk === S.thSel && !R.proj && !R.skill && location.hash === thIdHref(wk);
        thOrgS.from = same ? thOrgS.from : null; thOrgClose();
        if (!same && TH_WK.test(wk)) thAct("thsel", b);
      }
    });
    d.addEventListener("compositionstart", function () { thOrgS.comp = true; });
    d.addEventListener("compositionend", function (e) { thOrgS.comp = false; if (e.target && e.target.id === "tho-q") thOrgFilter(e.target.value); });
    d.addEventListener("input", function (e) { if (e.target && e.target.id === "tho-q" && !thOrgS.comp && !e.isComposing) thOrgFilter(e.target.value); });
    window.addEventListener("hashchange", thOrgClose);
    document.body.appendChild(d);
    return (thOrgS.dlg = d);
  }
  function thOrgFilter(v) {   /* 목록 칸만 다시 그림 — 찾기 칸(한글 조합 중)은 건드리지 않음 */
    thOrgS.q = String(v || "");
    var L = document.getElementById("tho-list"); if (L) L.innerHTML = thOrgTree(thOrgCur(thOrgS.wk), thOrgS.q);
  }
  function thOrgOpen(t) {
    var wk = (t && t.getAttribute && t.getAttribute("data-wk")) || "";
    if (wk && !TH_WK.test(wk)) wk = "";
    var d = thOrgEnsure(), C = thOrgCur(wk);
    if (d.open && thOrgS.wk === C.wk) { thOrgClose(); return; }   /* 같은 단추 다시 누름 — 닫기만 */
    thOrgS.wk = C.wk; thOrgS.from = t && t.focus ? t : document.activeElement;
    thOrgS.q = ""; thOrgS.comp = false;
    d.innerHTML = thOrgBody(C);
    document.documentElement.classList.add("tho-lock");
    if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute("open", ""); } }

    setTimeout(function () {
      if (!d.open) return;
      var x = d.querySelector(".tho-x");
      if (x) x.focus({ preventScroll: true });
      d.querySelector(".tho-scroll").scrollTop = 0;
    }, 0);
  }
