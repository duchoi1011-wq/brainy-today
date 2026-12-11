/* ───────── 📘 참고서 — 강의 실습 · 광고 실습 공통 (course.html · ad.html 이 끼움 · 2026-12-07 동욱
   「정말 중고등학교 참고서 수준을 원했는데 … 각 단원의 요약과 해설이 잘 설명되야 … 버튼으로 제대로 생성하게」
   · 「파트의 요약 해설 챕터의 요약해설이 다 있어야지. 실습은 그중 어느 부분을 하는 거고 그걸 바로 펼쳐서 보고 공부하고 학습앱에 넘길 수 있게 …
     학습앱에 통째로 보내기보다는 어느 정도 첨삭해서 보낼 수 있게」) ─────────
   · 단원(강의 Part 하나 · 광고 과 하나)마다 문서 하나. 정본은 볼트 `4_Outputs/<앱>/교과서/…md` (모양 = 볼트 `4_Outputs/강의 실습 앱/참고서 틀.md`).
     맥 `textbook_gen.py` 가 tb.page/<id> {app, key, unit, md, at, path, chars} 로 올린다. 앱은 읽어서 그리기만 한다.
   · 「📘 참고서 만들기」 = tb.req/<id> {app, key, status "대기", …원본 찾는 데 쓰는 값} → 맥이 「만드는 중」(step · n · started) → 「끝」/「오류」(msg).
   · 그리는 모양: 파트 요약 해설(늘 펼침) → 챕터마다 접는 칸(「## CH01-04 …」 — 챕터 요약 · 해설 · ★ 핵심 · 따라 하기) → 용어 · 한눈에 · 확인 문제(정답 접힘) · 내 일에.
   · 실습 칸 → 그 칸이 하는 챕터만 펼쳐 보이기(chapterFor — 칸 코드 · 차시 코드 · 제목으로 찾는다).
   · 📒 학습 앱에 보내기 = 챕터마다 편집 칸(제목 · 외울 흐름 · 떠올리기)을 고친 뒤 보낸다 → pl.edit/<id> kind learn-in (to-vocab.js 와 같은 길 —
     맥 learn_app.apply_learn_in 이 러닝 노트 「체화」 탭에 「대기」로 넣는다).
   · ✏ 챗으로 고치기 = 단원 맨 위 대화 칸 · 챕터마다 「✏ 이 챕터 고치기」 → tb.edit/<id> {status "대기", say, scope(챕터 코드), turns}
     → 맥 textbook_gen.edit 가 참고서 틀을 지키며 볼트 md 를 고치고 turns 에 답 한 줄 (2026-12-07 동욱 「챗으로 교과서를 수정할수 있게」). 「↶ 되돌리기」 = undo.
   · 강조: **굵게** · ==형광펜== (참고서 틀 「줄글과 줄 세우기」).
   id = 강의 "course-<강의 id>-<p Part 번호 | ch 차시 | all>" · 광고 "ad-<과 번호>". */
var TB = (function () {
  var db = null, onChange = function () {};
  var PAGE = {}, REQ = {}, EDT = {}, CHAT = {}, ON = {}, INFO = {}, PARSED = {}, OPEN = {}, DRAFT = {}, FOCUSED = "";
  var FIXED = ["파트 요약 해설", "용어 풀이", "한눈에 정리", "확인 문제", "내 일에 옮기기"];
  var LEARN = "../palace/#learn", MAX_FLOW = 8;
  var SENT = (function () { try { return JSON.parse(lsGet("tb.sent") || "{}") || {}; } catch (e) { return {}; } })();

  function init(d, cb) { db = d; if (cb) onChange = cb; Object.keys(ON).forEach(function (id) { delete ON[id]; watch(id); }); }
  function watch(id) {
    if (!db || ON[id]) return; ON[id] = true;
    db.doc("tb.page/" + id).onSnapshot(function (s) { PAGE[id] = s.exists ? s.data() : null; onChange(id); }, function () {});
    db.doc("tb.req/" + id).onSnapshot(function (s) { REQ[id] = s.exists ? s.data() : null; onChange(id); }, function () {});
    db.doc("tb.edit/" + id).onSnapshot(function (s) { EDT[id] = s.exists ? s.data() : null; onChange(id); }, function () {});
  }
  function has(id) { return !!(PAGE[id] && PAGE[id].md); }
  function busy(id) { var r = REQ[id]; return !!(r && (r.status === "대기" || r.status === "만드는 중")); }
  function sig(id) { var p = PAGE[id], r = REQ[id], e = EDT[id]; return (p ? p.at + p.chars : "-") + "|" + (r ? r.status + (r.step || "") + (r.n || "") + (r.msg || "") : "-") + "|" + (e ? e.status + (e.step || "") + (e.n || "") + (e.turns || []).length : "-"); }
  function editing(id) { var e = EDT[id]; return !!(e && (e.status === "대기" || e.status === "고치는 중")); }

  /* ── 마크다운 → HTML (참고서 틀의 모양만: 머리말 · 문단 · 목록 · 표 · 코드 · > [!상자]) ── */
  function inl(s) {
    return String(s == null ? "" : s).split("`").map(function (p, i) {
      if (i % 2) return "<code>" + esc(p) + "</code>";
      return esc(p).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/==([^=]+?)==/g, '<mark class="tb-mk">$1</mark>').replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, "$1")
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/★/g, '<span class="tb-star">★</span>');
    }).join("");
  }
  var LI = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
  var BOX = { "목표": ["goal", "🎯 학습 목표"], "핵심": ["key", "★ 핵심"], "예시": ["ex", "예시"], "주의": ["warn", "⚠ 주의"], "팁": ["tip", "💡 팁"] };
  function special(l) { return /^```/.test(l) || /^#{3,6}\s/.test(l) || /^>/.test(l) || /^\s*\|/.test(l) || LI.test(l) || /^-{3,}\s*$/.test(l); }
  function blocks(L) {
    var out = [], i = 0, m;
    while (i < L.length) {
      var l = L[i];
      if (!l.trim()) { i++; continue; }
      if (/^```/.test(l)) { var b = []; i++; while (i < L.length && !/^```/.test(L[i])) b.push(L[i++]); i++; out.push('<pre class="tb-code"><code>' + esc(b.join("\n")) + "</code></pre>"); continue; }
      if ((m = l.match(/^(#{3,6})\s+(.*)$/))) { out.push(m[1].length === 3 ? '<h4 class="tb-h3">' + inl(m[2]) + "</h4>" : '<h5 class="tb-h4">' + inl(m[2]) + "</h5>"); i++; continue; }
      if (/^>/.test(l)) { var q = []; while (i < L.length && /^>/.test(L[i])) q.push(L[i++].replace(/^>\s?/, "")); out.push(callout(q)); continue; }
      if (/^\s*\|/.test(l)) {
        var rows = [];
        for (; i < L.length && /^\s*\|/.test(L[i]); i++) {
          if (/^\s*\|[\s:|-]+\|?\s*$/.test(L[i])) continue;
          rows.push(L[i].trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map(function (c) { return c.trim().replace(/\\\|/g, "|"); }));
        }
        var head = rows.shift() || [];
        out.push('<div class="tb-tw"><table class="tb-t"><thead><tr>' + head.map(function (c) { return "<th>" + inl(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + inl(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>");
        continue;
      }
      if (LI.test(l)) {
        var ord = /^\d/.test(l.match(LI)[2]), items = [];
        for (; i < L.length && (LI.test(L[i]) || (/^\s{2,}\S/.test(L[i]) && items.length)); i++) {
          var mm = L[i].match(LI);
          if (!mm) { items[items.length - 1].t += " " + L[i].trim(); continue; }
          if (mm[1].length >= 2 && items.length) items[items.length - 1].sub.push(mm[3]); else items.push({ t: mm[3], sub: [] });
        }
        var tag = ord ? "ol" : "ul", st = ord ? parseInt(l.match(LI)[2], 10) : 1;   // 단계 사이에 코드 칸이 있어도 3. 은 3 으로
        out.push("<" + tag + ' class="tb-l"' + (st > 1 ? ' start="' + st + '"' : "") + ">" + items.map(function (it) { return "<li>" + inl(it.t) + (it.sub.length ? "<ul>" + it.sub.map(function (x) { return "<li>" + inl(x) + "</li>"; }).join("") + "</ul>" : "") + "</li>"; }).join("") + "</" + tag + ">");
        continue;
      }
      if (/^-{3,}\s*$/.test(l)) { out.push("<hr>"); i++; continue; }
      var para = [];
      for (; i < L.length && L[i].trim() && !special(L[i]); i++) para.push(L[i].trim());
      out.push("<p>" + inl(para.join(" ")) + "</p>");
    }
    return out.join("");
  }
  function callout(q) {
    var m = (q[0] || "").match(/^\[!([^\]]+)\]\s*(.*)$/);
    if (!m) return '<blockquote class="tb-q">' + blocks(q) + "</blockquote>";
    var t = m[1].trim(), rest = q.slice(1);
    if (t === "정답") return '<details class="tb-ans"><summary>정답과 해설 보기</summary><div class="tb-ansb"><p><b>정답</b> ' + inl(m[2]) + "</p>" + blocks(rest) + "</div></details>";
    var k = BOX[t] || ["tip", t];
    return '<div class="tb-co tb-co-' + k[0] + '"><div class="tb-co-h">' + esc(k[1]) + "</div>" + (m[2] ? "<p" + (k[0] === "key" ? ' class="tb-co-big"' : "") + ">" + inl(m[2]) + "</p>" : "") + blocks(rest) + "</div>";
  }

  /* ── 문서 나누기 — # 제목 · ## 칸들 ── */
  function codeOf(h) { return FIXED.some(function (f) { return h.indexOf(f) === 0; }) ? "" : ((h.match(/^([A-Za-z]*\d+(?:[-.]\d+)*)\.?(?=\s)/) || [])[1] || ""); }
  function parse(id) {
    var p = PAGE[id]; if (!p || !p.md) return null;
    if (PARSED[id] && PARSED[id].md === p.md) return PARSED[id];
    var L = String(p.md).split("\n"), o = { md: p.md, title: "", pre: [], secs: [] }, cur = null, fence = false;
    L.forEach(function (l) {
      if (/^```/.test(l)) fence = !fence;
      if (!fence && !cur && !o.title && /^# /.test(l)) { o.title = l.slice(2).trim(); return; }
      var m = !fence && l.match(/^## (.+)$/);
      if (m) { cur = { h: m[1].trim(), L: [] }; cur.code = codeOf(cur.h); cur.fixed = FIXED.filter(function (f) { return cur.h.indexOf(f) === 0; })[0] || ""; o.secs.push(cur); return; }
      (cur ? cur.L : o.pre).push(l);
    });
    PARSED[id] = o; return o;
  }
  function plain(s) { return String(s || "").replace(/`([^`]*)`/g, "$1").replace(/\*\*|__|==/g, "").replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim(); }
  /* 칸 안의 「### 이름」 아래 첫 문단 */
  function subPara(sec, name) {
    var i = sec.L.findIndex(function (l) { return new RegExp("^###\\s+" + name).test(l); }); if (i < 0) return "";
    var out = [];
    for (var j = i + 1; j < sec.L.length && !/^#{3,}\s/.test(sec.L[j]); j++) { if (!sec.L[j].trim()) { if (out.length) break; continue; } if (special(sec.L[j])) { if (out.length) break; continue; } out.push(sec.L[j].trim()); }
    return plain(out.join(" "));
  }
  function firstSentence(s, n) { s = String(s || ""); var m = s.match(/^.+?[.다요!?](?=\s|$)/); s = m ? m[0] : s; return s.length > (n || 90) ? s.slice(0, (n || 90) - 1) + "…" : s; }
  function shortH(sec) { return sec.code ? sec.h.slice(sec.code.length).replace(/^\.?\s*/, "") : sec.h; }
  function ago(iso) { var t = Date.parse(iso || ""); if (!t) return ""; var m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? "방금" : m + "분째"; }
  function when(iso) { var d = new Date(iso || ""); return isNaN(d) ? "" : (d.getMonth() + 1) + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }

  /* ── 상태 칸 — 만드는 중 · 없음(만들기) · 오류 ── */
  function genHtml(id, mini) {
    var r = REQ[id], p = PAGE[id];
    if (busy(id)) {
      var wait = r.status === "대기";
      return '<div class="tb-gen tb-busy" role="status" aria-live="polite"><div class="tb-gen-h"><span class="tb-dot" aria-hidden="true"></span><b>📘 참고서 ' + (wait ? "만들기 요청 — 맥이 받기를 기다려요" : "만드는 중") + '</b><span class="tb-min" data-since="' + esc((wait ? r.at : r.started) || "") + '">' + esc(ago((wait ? r.at : r.started) || "")) + "</span></div>" +
        (wait ? '<p class="tb-hint">맥이 켜져 있으면 몇 초 안에 시작해요.</p>' : '<p class="tb-step">지금: ' + esc(r.step || "시작") + (r.n ? " · 동작 " + r.n : "") + "</p>" +
          (mini ? "" : '<p class="tb-hint">맥의 Claude가 교안 원본을 끝까지 읽고 「파트 요약 해설 → 챕터마다 요약 · 해설 → 용어 · 확인 문제」 순서로 써요. 보통 5~15분. 화면을 닫아도 맥에서 계속 돌아요.</p>')) +
        (p ? '<p class="tb-hint">끝나면 아래 참고서가 새 판으로 바뀌어요.</p>' : "") + "</div>";
    }
    var err = r && r.status === "오류" ? '<p class="tb-err">지난번에 못 만들었어요 — ' + esc(r.msg || "") + "</p>" : "";
    if (p) return err;
    if (mini) return '<div class="tb-gen tb-mini"><b>📘 이 단원 참고서가 아직 없어요.</b> ' + err + '<button type="button" class="btn primary" data-tbgen="' + esc(id) + '">📘 참고서 만들기</button></div>';
    return '<div class="tb-gen"><div class="tb-gen-h"><b>📘 이 단원 참고서가 아직 없어요</b></div>' + err +
      "<p>누르면 맥의 Claude가 교안 원본을 끝까지 읽고 중고등 참고서처럼 써요.</p>" +
      '<ul class="tb-l"><li><b>파트 요약 해설</b> — 이 단원 전체를 줄글로</li><li><b>챕터마다</b> 챕터 요약 · 해설 · ★ 핵심 · 따라 하기 · 주의</li><li><b>용어 풀이 · 한눈에 정리</b> 표</li><li><b>확인 문제</b>와 정답 · 해설</li></ul>' +
      '<button type="button" class="btn primary tb-big" data-tbgen="' + esc(id) + '">📘 참고서 만들기 · 5~15분</button>' +
      '<p class="tb-hint">다 만든 글은 볼트 교과서 폴더에도 남아요. 틀(모양)은 볼트 「참고서 틀」에서 바꿔요.</p></div>';
  }

  /* ── 한 칸(파트 요약 해설 · 챕터 · 용어 …) ── */
  function sendBtn(id, i) { var k = id + "|" + i, s = SENT[k]; return '<div class="tb-send">' + (s ? '<span class="pill tb-ok">✓ 학습 앱에 보냄 ' + esc(when(s)) + '</span> <a class="btn" href="' + LEARN + '" target="_blank" rel="noopener">러닝 노트 열기 →</a> ' : "") + '<button type="button" class="btn" data-tbsend="' + esc(k) + '">📒 ' + (s ? "다시 고쳐서 보내기" : "학습 앱에 보내기 · 고쳐서") + "</button></div>"; }
  function secBody(id, i, sec) { return blocks(sec.L) + (sec.fixed === "확인 문제" ? "" : sendBtn(id, i)) + '<p class="tb-fixit"><button type="button" class="tb-fixbtn" data-tbfix="' + esc(id + "|" + i) + '">✏ 이 칸 고쳐 달라기 — 표로 · 쉽게 · 짧게 …</button></p>'; }
  function secHtml(id, i, sec) {
    var o = OPEN[id] || {}, k = id + "|" + i;
    if (sec.fixed === "파트 요약 해설") return '<section class="tb-sec tb-part" id="tb-' + esc(id) + "-" + i + '"><h3 class="tb-sh">📖 파트 요약 해설</h3>' + secBody(id, i, sec) + "</section>";
    var pv = sec.fixed ? "" : firstSentence(subPara(sec, "챕터 요약") || subPara(sec, "해설"), 80);
    return '<details class="tb-sec' + (sec.fixed ? " tb-fix" : " tb-ch") + '" id="tb-' + esc(id) + "-" + i + '" data-tbsec="' + esc(k) + '"' + (o[i] ? " open" : "") + ">" +
      "<summary>" + (sec.code ? '<span class="tb-cd">' + esc(sec.code) + "</span>" : "") + '<span class="tb-st"><b>' + inl(shortH(sec)) + "</b>" + (pv ? "<small>" + esc(pv) + "</small>" : "") + "</span></summary>" +
      '<div class="tb-body">' + secBody(id, i, sec) + "</div></details>";
  }

  /* ── 큰 화면 — 단원 하나 전체 (강의 교과서 장 · 광고 과 「크게 읽기」) ── */
  function view(id, info, opt) {
    opt = opt || {}; INFO[id] = info; watch(id);
    if (opt.compact) return compact(id, opt);
    var d = parse(id), p = PAGE[id];
    if (!d) return '<section class="card tb-card">' + genHtml(id) + "</section>";
    var chs = d.secs.filter(function (s) { return !s.fixed; }).length, qn = (d.md.match(/^### 문제/mg) || []).length;
    if (opt.focus) focus(id, opt.focus);
    var allOpen = d.secs.every(function (s, i) { return s.fixed === "파트 요약 해설" || (OPEN[id] || {})[i]; });
    var h = '<article class="card tb-doc" data-tbdoc="' + esc(id) + '">' + genHtml(id) +
      '<div class="tb-head"><span class="tb-eye">📘 참고서</span><h2 class="tb-title">' + inl(d.title || info.unit || "") + "</h2>" +
      '<p class="tb-meta">챕터 ' + chs + " · 확인 문제 " + qn + " · 약 " + Math.round((p.chars || d.md.length) / 100) / 10 + "천 자 · " + esc(when(p.at)) + " 판</p>" +
      '<div class="tb-acts"><button type="button" class="btn" data-tball="' + esc(id) + '">' + (allOpen ? "모두 접기" : "모두 펼치기") + "</button>" +
      (busy(id) ? "" : '<button type="button" class="btn" data-tbgen="' + esc(id) + '">↻ 다시 만들기</button>') + "</div>" + PICK_HINT + "</div>" +
      blocks(d.pre) +
      tocHtml(id, d) + chatHtml(id, d) +
      d.secs.map(function (s, i) { return secHtml(id, i, s); }).join("") +
      '<p class="tb-src">정본: 볼트 <code>' + esc(p.path || "") + "</code> — 볼트에서 고치면 10초 안에 여기도 바뀌어요</p></article>";
    if (FOCUSED && FOCUSED !== "done") { var el = FOCUSED; FOCUSED = "done"; [60, 400, 1200].forEach(function (ms, n) { setTimeout(function () { var e = document.getElementById(el); if (!e) return; var top = e.getBoundingClientRect().top; if (n === 0 || Math.abs(top - 72) > 40) e.scrollIntoView({ block: "start" }); }, ms); }); }   // 처음 열 때 위 칸이 늦게 그려지면 자리가 밀린다 — 두 번 더 맞춘다
    return h;
  }
  /* ── 차례 — 교과서처럼 번호 · 챕터 코드 · 제목 · 한 줄 (누르면 그 칸이 펼쳐지며 간다) ── */
  function tocHtml(id, d) {
    var n = 0;
    return '<nav class="tb-toc" aria-label="참고서 차례"><div class="tb-toc-h">차례</div><ol class="tb-toc-l">' + d.secs.map(function (s, i) {
      var pv = s.fixed ? "" : firstSentence(subPara(s, "챕터 요약") || subPara(s, "해설"), 56);
      return '<li class="' + (s.fixed ? "tb-tf" : "tb-tch") + '"><button type="button" class="tb-tc" data-tbgo="' + esc(id + "|" + i) + '">' +
        '<span class="tb-tn">' + (s.fixed ? "·" : ++n) + "</span>" + (s.code ? '<b class="tb-tcd">' + esc(s.code) + "</b>" : "") +
        '<span class="tb-tt">' + esc(plain(shortH(s))) + (pv ? "<small>" + esc(pv) + "</small>" : "") + "</span></button></li>";
    }).join("") + "</ol></nav>";
  }

  /* ── ✏ 챗으로 고치기 — 말로 시키면 맥이 이 단원 md 를 고친다 ── */
  function chatHtml(id, d) {
    var e = EDT[id] || {}, turns = (e.turns || []).slice(-8), c = CHAT[id] || (CHAT[id] = { say: "", scope: "" }), busyE = editing(id);
    var opts = '<option value="">단원 전체</option>' + d.secs.map(function (s) { var v = s.code || s.h; return '<option value="' + esc(v) + '"' + (c.scope === v ? " selected" : "") + ">" + esc((s.code ? s.code + " " : "") + plain(shortH(s))) + "</option>"; }).join("");
    var log = turns.map(function (t) { return '<div class="tb-tk tb-tk-' + (t.who === "me" ? "me" : "ai") + '"><span class="tb-tw">' + (t.who === "me" ? "나" : "Brainy") + (t.scopeName ? " · " + esc(t.scopeName) : "") + " · " + esc(when(t.at)) + "</span>" + "<p>" + esc(t.t || "") + "</p></div>"; }).join("");
    var st = busyE ? '<p class="tb-step" role="status" aria-live="polite"><span class="tb-dot" aria-hidden="true"></span> ' + (e.status === "대기" ? "맥이 받기를 기다려요 — 켜져 있으면 몇 초 안에 시작해요" : "고치는 중 · " + esc(e.step || "시작") + (e.n ? " · 동작 " + e.n : "")) +
      ' <span class="tb-min" data-since="' + esc((e.status === "대기" ? e.at : e.started) || "") + '">' + esc(ago((e.status === "대기" ? e.at : e.started) || "")) + "</span></p>" : (e.status === "오류" ? '<p class="tb-err">지난 고침이 멈췄어요 — ' + esc(e.msg || "") + "</p>" : "");
    var hasEdit = (e.turns || []).some(function (t) { return t.who === "brainy" && !/되돌렸|그대로|못 /.test(t.t || ""); });
    return '<details class="tb-chat" data-tbchat="' + esc(id) + '"' + (c.open || busyE || turns.length ? " open" : "") + '><summary><b>✏ 챗으로 고치기</b><span class="tb-hint">말로 시키면 맥의 Claude가 이 참고서를 고쳐요 · 1~5분</span></summary>' +
      (log ? '<div class="tb-tks">' + log + "</div>" : '<p class="tb-hint">예: 「CH01-02 단축키를 표로 정리해 줘」 · 「파트 요약 해설을 더 쉽게」 · 「확인 문제 2개 더」</p>') + st +
      '<div class="tb-cf"><label class="tb-cs"><span>고칠 곳</span><select class="tb-in" data-tbcs="' + esc(id) + '">' + opts + "</select></label>" +
      '<textarea class="tb-in" data-tbsay="' + esc(id) + '" rows="2" placeholder="어떻게 고칠지 말해 주세요"' + (busyE ? " disabled" : "") + ">" + esc(c.say) + "</textarea>" +
      '<div class="tb-acts"><button type="button" class="btn primary" data-tbchatgo="' + esc(id) + '"' + (busyE ? " disabled" : "") + ">고쳐 줘</button>" +
      (hasEdit && !busyE ? '<button type="button" class="btn" data-tbundo="' + esc(id) + '">↶ 마지막 고침 되돌리기</button>' : "") + "</div></div></details>";
  }
  function chatSend(id, undo) {
    var info = INFO[id] || {}, c = CHAT[id] || {}, d = parse(id), e = EDT[id] || {};
    if (!db || !d) { toast("기록 저장소에 연결된 뒤 고칠 수 있어요. 새로고침해 주세요."); return; }
    if (editing(id)) { toast("지난 고침이 아직 도는 중이에요. 끝나면 다시 보내 주세요."); return; }
    var say = undo ? "마지막 고침 되돌리기" : String(c.say || "").trim();
    if (!say) { toast("어떻게 고칠지 한 줄 써 주세요."); return; }
    if (undo && !confirm("마지막으로 챗으로 고친 것을 고치기 전 판으로 되돌려요. 진행할까요?")) return;
    var sec = d.secs.filter(function (s) { return (s.code || s.h) === c.scope; })[0], scopeName = undo ? "" : (sec ? (sec.code ? sec.code + " " : "") + plain(shortH(sec)) : "단원 전체");
    var now = new Date().toISOString(), turns = (e.turns || []).slice(-29).concat([{ who: "me", t: say, scopeName: scopeName, at: now }]);
    var r = { status: "대기", say: say, scope: undo ? "" : (sec ? (sec.code || sec.h) : ""), scopeName: scopeName, undo: !!undo, app: info.app || "", unit: info.unit || d.title || "", at: now, turns: turns, step: "", n: 0, msg: "" };
    EDT[id] = r; if (!undo) c.say = ""; repaint();
    db.doc("tb.edit/" + id).set(r).catch(function () { EDT[id] = e; toast("못 보냈어요 — 인터넷 연결을 보고 다시 눌러 주세요."); repaint(); });
  }
  function focus(id, code) {
    var d = parse(id), key = location.hash + "|" + code; if (!d || focus._k === key) return;
    focus._k = key;
    var i = findSec(d, { code: code }); if (i < 0) return;
    (OPEN[id] = OPEN[id] || {})[i] = true; FOCUSED = "tb-" + id + "-" + i;
  }
  /* 작은 칸 — 광고 과 작업실 오른쪽 「교과서」 */
  function compact(id, opt) {
    var d = parse(id);
    if (!d) return '<section class="tb-card tb-cmp">' + genHtml(id, true) + "</section>";
    var part = d.secs.filter(function (s) { return s.fixed === "파트 요약 해설"; })[0];
    return '<section class="tb-card tb-cmp">' + genHtml(id, true) + '<div class="tb-gen-h"><b>📘 참고서</b><span class="tb-min">' + esc(when(PAGE[id].at)) + " 판</span></div>" +
      (part ? "<p>" + esc(firstSentence(plain(part.L.filter(function (l) { return l.trim() && !special(l); }).join(" ")), 140)) + "</p>" : "") +
      '<a class="btn primary" href="' + esc(opt.href || "#") + '">참고서 크게 읽기 — 요약 해설 · 챕터 · 확인 문제 →</a>' + PICK_HINT + "</section>";
  }
  /* ── 실습 칸 → 그 칸이 하는 챕터 ── */
  var norm = function (s) { return String(s || "").toLowerCase().replace(/[^a-z0-9가-힣]/g, ""); };
  var nums = function (s) { return (String(s || "").match(/\d+/g) || []).map(Number).join("-"); };
  function findSec(d, x) {
    var codes = [x.code, x.easy && x.easy.code, x.ch && x.ch.code].filter(Boolean);
    for (var k = 0; k < codes.length; k++) {
      var c = codes[k], i = d.secs.findIndex(function (s) { return s.code && (norm(s.code) === norm(c) || (nums(s.code).indexOf("-") > 0 && nums(s.code) === nums(c))); });
      if (i >= 0) return i;
    }
    var t = norm(x.title);
    if (t.length >= 4) return d.secs.findIndex(function (s) { var h = norm(shortH(s)); return !s.fixed && h.length >= 4 && (t.indexOf(h) >= 0 || h.indexOf(t) >= 0); });
    return -1;
  }
  function chapterFor(id, info, x, opt) {
    opt = opt || {}; INFO[id] = info; watch(id);
    var d = parse(id);
    if (!d) return '<section class="tb-card tb-cell">' + genHtml(id, true) + "</section>";
    var i = findSec(d, x), all = opt.href ? ' <a href="' + esc(opt.href) + '">참고서 전체 →</a>' : "";
    if (i < 0) return '<section class="tb-card tb-cell"><p class="tb-hint">📘 참고서에서 이 칸이 하는 챕터를 못 찾았어요.' + all + "</p></section>";
    var s = d.secs[i], k = id + "|" + i;
    return '<section class="tb-card tb-cell">' + genHtml(id, true) + '<details class="tb-sec tb-ch" open data-tbsec="' + esc(k) + '-cell"><summary><span class="tb-eye">📘 이 칸이 하는 챕터</span>' +
      (s.code ? '<span class="tb-cd">' + esc(s.code) + "</span>" : "") + '<span class="tb-st"><b>' + inl(shortH(s)) + "</b></span></summary>" +
      '<div class="tb-body">' + secBody(id, i, s) + '<p class="tb-hint">이 챕터는 「' + esc(d.title || info.unit || "") + "」 참고서의 한 부분이에요." + (opt.href ? ' <a href="' + esc(opt.href + "/" + encodeURIComponent(s.code || "")) + '">참고서에서 앞뒤 챕터 · 파트 요약 해설 보기 →</a>' : "") + "</p></div></details></section>";
  }

  /* ── 📒 학습 앱에 보내기 — 고쳐서 ── */
  function draftOf(id, i) {
    var k = id + "|" + i; if (DRAFT[k]) return DRAFT[k];
    var d = parse(id), s = d.secs[i], info = INFO[id] || {};
    var key = [];   // ★ 핵심 상자 → 챕터 요약 · 해설 문장들
    s.L.forEach(function (l) { var m = l.match(/^>\s*\[!핵심\]\s*(.+)$/); if (m) key.push(plain(m[1])); });
    var sum = subPara(s, "챕터 요약") || plain(s.L.filter(function (l) { return l.trim() && !special(l); }).slice(0, 6).join(" "));
    // 마침표·물음표 뒤 빈칸에서만 자른다 (README.md · 「부서마다 」에서 안 끊기게)
    var sents = (sum.match(/[^]+?(?:[.!?](?=\s|$)|$)/g) || [sum]).map(function (x) { return x.trim(); }).filter(Boolean);
    var flow = key.concat(sents).filter(function (x, n, a) { return x && a.indexOf(x) === n; }).slice(0, 6);
    var title = (s.fixed === "파트 요약 해설" ? (d.title || info.unit || "") + " 요약" : s.h);
    return (DRAFT[k] = { t: plain(title), flow: flow.join("\n"), ask: "「" + plain(shortH(s)) + "」" + eul(plain(shortH(s))) + " 내 말로 설명해 봐" });
  }
  function eul(w) { var c = String(w).replace(/[\s」)\]]+$/, "").slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 === 0 ? "를" : "을"; }   // 받침 없으면 「를」
  var hid = function (s) { var h = 2166136261; for (var c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };


  /* 러닝 노트 「체화」로 한 덩이 — 참고서 챕터 · 광고 실습 「개념 더 설명」이 같이 쓴다. 같은 key 로 다시 보내면 흐름만 바뀐다 */
  function learnIn(o) {
    if (!db) return Promise.reject(new Error("no db"));
    var ed = { kind: "learn-in", from: o.app || "", cid: String(o.cid || o.app || ""), cname: o.cname || "", chid: String(o.chid || ""),
      chtitle: String(o.t || "").trim(), flow: o.flow, ask: (o.ask || []).slice(0, 2), status: "올림", at: new Date().toISOString() };
    return db.doc("pl.edit/tb-" + hid(o.key || ed.chid + "|" + ed.chtitle)).set(ed).then(function () { return ed; });
  }
  /* ── 📒 고른 글 → 학습 노트 — 모든 학습 앱의 교과서 (2026-12-11 동욱 「교과서 자체에서 … 지정해서 … 어느 부분이든 그대로 학습노트에 가져올수 있도록」 · 앱 규칙 「만들 때」 기준)
     교과서 칸(.tb-card · 광고 .adbk · [data-learnpick]) 안에서 글을 고르면(드래그 · 폰은 길게 누르기) 아래에 「📒 고른 글 학습 노트로」 줄이 뜬다 →
     창(sheet)에서 제목 · 외울 흐름 · 떠올리기 질문을 고친 뒤 learnIn. 개념 더 설명 답 · 다른 칸도 sheet() 를 같이 쓴다 ── */
  var PICK_IN = ".tb-card, .tb-doc, .adbk, [data-learnpick]", PICK_SKIP = ".tb-gen, .tb-hint, .tb-pickhint, .tb-send, .tb-fixit, .tb-acts, .tb-src, .tb-meta, .tb-eye, .tb-err, [data-tbchat], .btn, a.btn, button, input, textarea, select, .tb-pickbar, .ex-chips, .ex-f, .muted.small, .ex-sent, .ex-wait, .ex-err", PICK = null, SHEET = null;
  var PICK_HINT = '<p class="tb-pickhint">💡 외우고 싶은 곳을 골라 보세요(드래그 · 폰은 길게 누르기) — 「📒 학습 노트로」 줄이 떠요.</p>';
  function appInfo() { var a = window.BRAINY_APP || {}; return { cid: a.key || "", cname: a.name || "" }; }
  function linesOf(txt) {
    var L = String(txt || "").replace(/\r/g, "").split(/\n+/).map(function (l) { return l.replace(/^[\s•\-*·▸►✓✔]+/, "").replace(/`|\*\*/g, "").replace(/\t+/g, " · ").trim(); }).filter(function (l) { return l.length > 1; });
    L = L.reduce(function (a, l) { return a.concat(l.length > 90 ? l.split(/(?<=[.!?])\s+/).map(function (x) { return x.trim(); }).filter(Boolean) : [l]); }, []);   // 긴 문단은 문장마다 한 줄 — 줄마다 골라 보낸다
    return L;
  }
  function cleanT(x) { return shortT(String(x || "").replace(/^[^0-9A-Za-z가-힣]+/, "").replace(/\s*[—-]\s*눌러서.*$/, "").trim(), 30); }
  function titleNear(node) {
    var e = node && (node.nodeType === 1 ? node : node.parentElement); if (!e) return "";
    var d = e.closest("details"), s = d && d.querySelector(":scope > summary"), sb = s && s.querySelector(".tb-st b");
    if (sb) return cleanT(plain(sb.textContent));   // 참고서 챕터: 번호 · 미리보기 빼고 챕터 이름만
    if (s) return cleanT(plain(s.textContent).replace(/^📘\s*이 칸이 하는 챕터\s*/, ""));
    for (var x = e; x && !x.matches(PICK_IN); x = x.parentElement) { var h = x.querySelector && x.querySelector(":scope > h2, :scope > h3, :scope > h4"); if (h) return cleanT(h.textContent); }
    return "";
  }
  function pickNow() {
    var sel = window.getSelection && window.getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    var r = sel.getRangeAt(0), box = r.commonAncestorContainer; box = box.nodeType === 1 ? box : box.parentElement;
    var NO = "input, textarea, .tb-sheet, .tb-pickbar, .tb-gen, .tb-pickhint, [data-tbchat]", st = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
    if (!box || !box.closest(PICK_IN) || box.closest(NO) || (st && st.closest(NO))) return null;   // 고르기 시작이 안내 · 대화 칸이면 줄 없음
    var tmp = document.createElement("div"); tmp.style.cssText = "position:fixed;left:-9999px;top:0;white-space:pre-wrap"; tmp.appendChild(r.cloneContents());
    tmp.querySelectorAll(PICK_SKIP).forEach(function (x) { x.remove(); });   // 단추 글자·안내 글은 빼고 본문만
    tmp.querySelectorAll("p, li, h2, h3, h4, div, summary, tr").forEach(function (x) { x.appendChild(document.createTextNode("\n")); });
    document.body.appendChild(tmp); var txt = (tmp.innerText || tmp.textContent || "").trim(); tmp.remove();
    if (txt.length < 4) return null;
    return { txt: txt, title: titleNear(r.startContainer) };
  }
  function shortT(x, n) { n = n || 24; x = String(x).replace(/[.。!?]+$/, ""); if (x.length <= n) return x; var c = x.slice(0, n), k = c.lastIndexOf(" "); return (k > 8 ? c.slice(0, k) : c) + "…"; }
  function pickBar() {
    var b = document.querySelector(".tb-pickbar"); if (b) return b;
    b = document.createElement("div"); b.className = "tb-pickbar"; b.hidden = true; b.setAttribute("role", "region"); b.setAttribute("aria-label", "고른 글 학습 노트로");
    b.innerHTML = '<button type="button" class="btn primary" data-tbpick>📒 고른 글 학습 노트로 · <span data-tbpickn></span></button><button type="button" class="btn" data-tbpickx aria-label="고르기 풀기">✕</button>';
    b.addEventListener("mousedown", function (e) { e.preventDefault(); });   // 누를 때 고른 글이 풀리지 않게
    document.body.appendChild(b); return b;
  }
  function placeBar(b) {   // 마우스 화면은 고른 글 바로 위(아래 입력칸을 안 가리게) · 터치 화면은 아래(폰 복사 메뉴가 위에 뜸)
    b.style.top = ""; b.style.bottom = "";
    if (!window.matchMedia || !matchMedia("(pointer: fine)").matches) return;
    try { var r = getSelection().getRangeAt(0).getBoundingClientRect(), h = b.offsetHeight || 62, y = r.top - h - 8; if (y < 8) y = Math.min(innerHeight - h - 8, r.bottom + 8); b.style.top = Math.round(y) + "px"; b.style.bottom = "auto"; } catch (e) {}
  }
  var pickT = 0;
  document.addEventListener("selectionchange", function () {
    clearTimeout(pickT); pickT = setTimeout(function () {
      if (SHEET) return;
      var p = pickNow(), b = pickBar();
      if (p) { PICK = p; b.querySelector("[data-tbpickn]").textContent = linesOf(p.txt).length + "줄"; b.hidden = false; placeBar(b); } else { b.hidden = true; }
    }, 150);
  });
  function sheet(o) {   // o: {t, flow:[…] 또는 글, ask, src, key, chid, onSent}
    var ai = appInfo(), flow = Array.isArray(o.flow) ? o.flow : linesOf(o.flow);
    if (o.t && flow.length > 1 && cleanT(flow[0]) === cleanT(o.t)) flow = flow.slice(1);   // 고른 글 첫 줄이 칸 제목이면 뺀다
    // 외울 흐름은 줄마다 체크 + 그 자리 고치기 (2026-12-11 동욱 「다 보내고 싶지 않을 수 있으니 수정을 어느 정도 해서」) — 처음엔 소제목 빼고 앞 8줄만 체크
    SHEET = { o: o, t: o.t || "", rows: rowsInit(flow), ask: o.ask || (o.t ? "「" + o.t + "」" + eul(o.t) + " 내 말로 설명해 봐" : "") };
    var w = document.querySelector(".tb-sheet"); if (w) w.remove();
    w = document.createElement("div"); w.className = "tb-sheet"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "학습 노트로 보내기");
    w.innerHTML = '<div class="tb-sh-bd" data-tbshx></div><div class="tb-sh-in"><b>📒 학습 노트(러닝 노트 「체화」)로 — 고친 뒤 보내요</b>' +
      (o.src ? '<p class="tb-hint">가져온 곳: ' + esc((ai.cname ? ai.cname + " · " : "") + o.src) + "</p>" : "") +
      '<label><span>제목</span><input class="tb-in" data-tbsh="t" value="' + esc(SHEET.t) + '"></label>' +
      '<div class="tb-flow"><div class="tb-flow-h"><b>외울 흐름</b> <span data-tbshn></span></div>' +
      '<p class="tb-hint">보낼 줄만 체크하세요. 글은 눌러서 바로 고쳐요.</p><div class="tb-rows" data-tbrows></div>' +
      '<div class="tb-acts"><button type="button" class="btn" data-tbadd>＋ 줄 더하기</button><button type="button" class="btn" data-tball2></button></div></div>' +
      '<label><span>떠올리기 질문 · 한 줄에 하나 (2개까지)</span><textarea class="tb-in" data-tbsh="ask" rows="2">' + esc(SHEET.ask) + "</textarea></label>" +
      '<p class="tb-hint">같은 제목으로 다시 보내면 흐름만 바뀌어요. 외울지는 러닝 노트에서 정해요.</p>' +
      '<div class="tb-acts"><button type="button" class="btn primary" data-tbshok>보내기</button><button type="button" class="btn" data-tbshx>닫기</button></div></div>';
    document.body.appendChild(w); pickBar().hidden = true; rowsPaint();
    setTimeout(function () { var t = w.querySelector('[data-tbsh="t"]'); if (t) t.focus(); }, 30);
  }
  function headish(x) { x = String(x).trim(); return x.length <= 12 && !/[.!?다요]$/.test(x); }   // 「해설」 「★ 핵심」 「예시로 보기」 같은 소제목 줄
  function rowsInit(flow) { var n = 0; return flow.map(function (x) { var on = !headish(x) && n < MAX_FLOW; if (on) n++; return { t: x, on: on }; }); }   // 처음엔 소제목 빼고 앞 8줄만 체크
  function rowsOn() { return SHEET.rows.filter(function (r) { return r.on; }).map(function (r) { return r.t.split("\n"); }).reduce(function (a, b) { return a.concat(b); }, []).map(function (x) { return x.trim(); }).filter(Boolean); }
  function rowsCount() {
    var w = document.querySelector(".tb-sheet"); if (!w || !SHEET) return;
    var n = rowsOn().length, c = w.querySelector("[data-tbshn]"), all = SHEET.rows.length && SHEET.rows.every(function (r) { return r.on; });
    c.textContent = "보낼 줄 " + n + " / " + MAX_FLOW + (n > MAX_FLOW ? " — 체크를 줄여 주세요" : ""); c.classList.toggle("tb-over", n > MAX_FLOW);
    w.querySelector("[data-tball2]").textContent = all ? "모두 풀기" : "모두 체크";
    w.querySelectorAll(".tb-row").forEach(function (el, i) { el.classList.toggle("tb-off", !SHEET.rows[i].on); });
  }
  function grow(t) { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; }
  function rowsPaint(focusI) {
    var box = document.querySelector(".tb-sheet [data-tbrows]"); if (!box) return;
    box.innerHTML = SHEET.rows.map(function (r, i) {
      return '<div class="tb-row"><label class="tb-chk"><input type="checkbox" data-tbon="' + i + '"' + (r.on ? " checked" : "") + ' aria-label="' + (i + 1) + '번째 줄 보내기"></label>' +
        '<textarea class="tb-in tb-rt" data-tbrt="' + i + '" rows="1" aria-label="' + (i + 1) + '번째 줄">' + esc(r.t) + "</textarea></div>";
    }).join("");
    box.querySelectorAll("textarea").forEach(grow); rowsCount();
    if (focusI != null) { var t = box.querySelector('[data-tbrt="' + focusI + '"]'); if (t) t.focus(); }
  }
  function sheetClose() { var w = document.querySelector(".tb-sheet"); if (w) w.remove(); SHEET = null; }
  function sheetSend() {
    var S = SHEET; if (!S) return;
    var flow = rowsOn(), ask = S.ask.split("\n").map(function (x) { return x.trim(); }).filter(Boolean), ai = appInfo();
    if (!S.t.trim() || !flow.length) { toast("제목과 외울 흐름 한 줄은 있어야 해요."); return; }
    if (flow.length > MAX_FLOW) { toast("외울 흐름은 " + MAX_FLOW + "줄까지예요. 지금 " + flow.length + "줄 체크 — 체크를 줄여 주세요."); return; }
    if (!db) { toast("기록 저장소에 연결된 뒤 보낼 수 있어요. 새로고침해 주세요."); return; }
    learnIn({ app: ai.cid, cid: ai.cid, cname: ai.cname, chid: S.o.chid || (location.hash || "") + "|pick|" + hid(flow.join("\n")), t: S.t, flow: flow, ask: ask, key: S.o.key || ai.cid + "|pick|" + S.t.trim() }).then(function (ed) {
      sheetClose(); toast("러닝 노트 「체화」 탭에 보냈어요 — 흐름 " + flow.length + "줄 (맥이 볼트에 넣으면 보여요)");
      if (S.o.onSent) S.o.onSent(ed);
    }, function () { toast("못 보냈어요 — 인터넷 연결을 보고 다시 눌러 주세요."); });
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-tbpick]") && PICK) { var p = PICK; try { window.getSelection().removeAllRanges(); } catch (x) {} sheet({ t: p.title || shortT(linesOf(p.txt)[0] || ""), flow: p.txt, src: p.title || "고른 글" }); return; }
    if (e.target.closest("[data-tbpickx]")) { try { window.getSelection().removeAllRanges(); } catch (x) {} pickBar().hidden = true; return; }
    if (e.target.closest("[data-tbshok]")) return sheetSend();
    if (e.target.closest("[data-tbadd]") && SHEET) { SHEET.rows.push({ t: "", on: false }); /* 빈 줄은 안 감 — 글을 쓰면(8줄 안일 때) 저절로 체크 */ return rowsPaint(SHEET.rows.length - 1); }
    if (e.target.closest("[data-tball2]") && SHEET) { var all = SHEET.rows.every(function (r) { return r.on; }); SHEET.rows.forEach(function (r) { r.on = !all; }); return rowsPaint(); }
    if (e.target.closest("[data-tbshx]")) return sheetClose();
  });
  document.addEventListener("input", function (e) {
    var f = e.target.closest && e.target.closest("[data-tbsh]"); if (!f || !SHEET) return;
    SHEET[f.dataset.tbsh] = f.value;
  });
  document.addEventListener("input", function (e) {   // 흐름 줄 고치기 · 체크
    if (!SHEET || !e.target.closest) return;
    var rt = e.target.closest("[data-tbrt]"); if (rt) { var r = SHEET.rows[+rt.dataset.tbrt]; r.t = rt.value; if (rt.value.trim() && !r.on && rowsOn().length < MAX_FLOW && rt.value.trim().length <= 2) { r.on = true; var cb = rt.parentNode.querySelector("input"); if (cb) cb.checked = true; } grow(rt); rowsCount(); return; }
  });
  document.addEventListener("change", function (e) {
    var cb = SHEET && e.target.closest && e.target.closest("[data-tbon]"); if (!cb) return; SHEET.rows[+cb.dataset.tbon].on = cb.checked; rowsCount();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && SHEET) sheetClose(); });
  window.addEventListener("resize", function () { if (SHEET) document.querySelectorAll(".tb-sheet .tb-rt").forEach(grow); });   // 폰을 돌려도 줄 칸 높이 맞춤
  function toast(m) { if (window.BRAINY_TOAST) window.BRAINY_TOAST(m); else { var t = document.createElement("div"); t.className = "tb-toast"; t.setAttribute("role", "status"); t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500); } }
  function repaint() { var a = document.activeElement; if (a && a.closest && a.closest("[data-tbchat]")) a.blur(); onChange(""); }   // 편집 칸 안에 포커스가 있으면 앱이 안 그린다(typing) — 닫기·보내기 땐 풀어 준다

  function ask(id) {
    var info = INFO[id]; if (!info || !db) { toast("기록 저장소에 연결된 뒤 만들 수 있어요. 새로고침해 주세요."); return; }
    if (has(id) && !confirm("이 단원 참고서를 처음부터 새로 써요(5~15분). 볼트에서 손으로 고친 내용은 새 판으로 덮여요. 진행할까요?")) return;
    var r = { status: "대기", at: new Date().toISOString() };
    Object.keys(info).forEach(function (k) { if (info[k] != null) r[k] = info[k]; });
    REQ[id] = r; repaint();
    db.doc("tb.req/" + id).set(r).catch(function () { REQ[id] = { status: "오류", msg: "요청을 저장하지 못했어요 — 다시 눌러 주세요" }; repaint(); });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-tbgen],[data-tbgo],[data-tball],[data-tbsend],[data-tbchatgo],[data-tbundo],[data-tbfix]"); if (!b) return;
    if (b.dataset.tbchatgo) return chatSend(b.dataset.tbchatgo);
    if (b.dataset.tbundo) return chatSend(b.dataset.tbundo, true);
    if (b.dataset.tbfix) {   // 칸의 「✏ 이 칸 고쳐 달라기」 → 위 대화 칸을 그 칸으로 맞추고 쓰는 칸에 커서
      var f = b.dataset.tbfix.split("|"), dd = parse(f[0]), sc = dd && dd.secs[+f[1]]; if (!sc) return;
      var cc = CHAT[f[0]] || (CHAT[f[0]] = { say: "", scope: "" }); cc.scope = sc.code || sc.h; cc.open = true; repaint();
      setTimeout(function () { var w = document.querySelector('[data-tbchat="' + f[0] + '"]'); if (!w) return; w.open = true; w.scrollIntoView({ behavior: "smooth", block: "start" }); var t = w.querySelector("textarea"); if (t) t.focus({ preventScroll: true }); }, 40);
      return;
    }
    if (b.dataset.tbgen) return ask(b.dataset.tbgen);
    if (b.dataset.tbgo) { var g = b.dataset.tbgo.split("|"); (OPEN[g[0]] = OPEN[g[0]] || {})[g[1]] = true; var el = document.getElementById("tb-" + g[0] + "-" + g[1]); if (el) { if (el.tagName === "DETAILS") el.open = true; el.scrollIntoView({ behavior: "smooth", block: "start" }); } return; }
    if (b.dataset.tball) { var id = b.dataset.tball, d = parse(id); if (!d) return; var all = d.secs.every(function (s, i) { return s.fixed === "파트 요약 해설" || (OPEN[id] || {})[i]; }); OPEN[id] = {}; if (!all) d.secs.forEach(function (s, i) { OPEN[id][i] = true; }); repaint(); return; }
    if (b.dataset.tbsend) {   // 📒 챕터 보내기도 공용 창 하나 (앱 규칙 「만들 때」 28)
      var sk = b.dataset.tbsend, sp = sk.split("|"), dr = draftOf(sp[0], +sp[1]), dd = parse(sp[0]), sc = dd && dd.secs[+sp[1]];
      return sheet({ t: dr.t, flow: dr.flow.split("\n"), ask: dr.ask, src: sc ? plain(shortH(sc)) : "참고서", chid: sk, key: sp[0] + "|" + dr.t,
        onSent: function (ed) { SENT[sk] = ed.at; try { lsPut("tb.sent", JSON.stringify(SENT)); } catch (x) {} repaint(); } });
    }
  });
  document.addEventListener("input", function (e) {
    var cs = e.target.closest("[data-tbsay],[data-tbcs]");
    if (cs) { var cid = cs.dataset.tbsay || cs.dataset.tbcs, ch = CHAT[cid] || (CHAT[cid] = { say: "", scope: "" }); if (cs.dataset.tbsay) ch.say = cs.value; else ch.scope = cs.value; return; }
  });
  document.addEventListener("toggle", function (e) {
    var s = e.target; if (s.dataset && s.dataset.tbchat) { (CHAT[s.dataset.tbchat] = CHAT[s.dataset.tbchat] || { say: "", scope: "" }).open = s.open; return; }
    if (!s.dataset || !s.dataset.tbsec || /-cell$/.test(s.dataset.tbsec)) return;
    var p = s.dataset.tbsec.split("|"); (OPEN[p[0]] = OPEN[p[0]] || {})[p[1]] = s.open;
  }, true);
  document.addEventListener("keydown", function (e) {
    var t = e.target.closest && e.target.closest("[data-tbsay]"); if (!t || e.isComposing) return;
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); chatSend(t.dataset.tbsay); }
  });
  setInterval(function () { document.querySelectorAll(".tb-min[data-since]").forEach(function (e) { e.textContent = ago(e.dataset.since); }); }, 20000);
  /* 지금 편집 칸에 쓰는 중이면 앱이 본문을 다시 그리지 않게 (한글 조합 보호) */
  function typing() { var a = document.activeElement; return !!(SHEET || a && a.closest && ((a.closest("[data-tbchat]") && a.matches("textarea,select")))); }
  return { init: init, watch: watch, has: has, busy: busy, sig: sig, view: view, chapterFor: chapterFor, typing: typing, learnIn: learnIn, sheet: sheet, MAX_FLOW: MAX_FLOW, LEARN: LEARN };
})();
