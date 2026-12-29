/* 🗑 태스크 정리 — 지우기 · 합치기 · 보류 · 다시 열기 · 되돌리기 (2026-12-29 동욱 「계속 이렇게 되는데 대화로 자체 태스크 정리하게 해주고 태스크 지우는 버튼도 만들어」).
   왜: 앱에도 맥에도 태스크를 지우는 길이 없어 대화가 「옵시디언에서 지워 주세요」로만 끝났다.
   두 길이 같은 문서를 쓴다 — ① 태스크 화면의 「🗑 지우기 · 합치기」 ② 대화 답 속 ```tidy 블록을 그린 확인 카드. 둘 다 사람이 누를 때만 보낸다(AI 답만으로는 아무것도 바뀌지 않음).
   계약(맥 task_tidy.py 와 같이 — 바꾸면 양쪽 같이):
     taskwork/td<번호> = { task, kind: "tidy", op: 지우기|합치기|보류|다시 열기|되돌리기, into(합치기만), why, expect: { status: 화면에서 본 상태 }, from, synced: false, updatedAt }
     맥이 돌려주는 것: res = { at(=보낸 updatedAt), ok, op, now, why?, half?(일부만 옮김), note?, into?, crit?, same?, doneAt }
   지우기는 노트를 _to_delete 로 옮기기만 — 되돌리기는 같은 문서에 op 「되돌리기」.
   앱마다 다른 것은 setup 으로 받는다: { from, write(id, doc) → Promise, find(이름) → { name, status, ad } | null, names(이름) → 합칠 후보 이름들, can() → 쓸 수 있나, paint(), refresh() } */
(function (root) {
  "use strict";
  var OPS = ["지우기", "합치기", "보류", "다시 열기"], LATE = 3 * 60 * 1000, KEEP = 30 * 864e5, FRESH = 10 * 60 * 1000;
  var DONE = { "지우기": "지웠어요", "합치기": "합쳤어요", "보류": "보류했어요", "다시 열기": "다시 열었어요", "되돌리기": "되돌렸어요" };
  var C = null, HIDE = 0, DOCS = {}, L = {}, OPEN = "", SEL = {}, BAR = "", SEEN = {}, T0 = Date.now();

  function str(v) { return v == null ? "" : String(v); }
  function esc(s) { return str(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function nm(s) { s = str(s).replace(/^\s*\[\[|\]\]\s*$/g, "").replace(/^\s*T-/, "").replace(/\.md\s*$/, "").replace(/\s+/g, " ").trim(); return s.normalize ? s.normalize("NFC") : s; }
  function idOf(name) { var h = 5381, k = nm(name); for (var i = 0; i < k.length; i++) h = ((h << 5) + h + k.charCodeAt(i)) >>> 0; return "td" + h.toString(36); }
  function ms(v) { var n = Date.parse(str(v)); return isFinite(n) ? n : 0; }

  /* ---------- 답 속 블록 — 한 줄에 하나 「동작 | 태스크 이름 | 합칠 태스크 이름 | 이유」 ---------- */
  var RE = /```tidy[ \t]*\n([\s\S]*?)\n?```/;
  function parse(text) {
    var m = RE.exec(str(text)); if (!m) return null;
    var rows = [], seen = {};
    m[1].split("\n").forEach(function (l) {
      var p = l.replace(/^\s*[•\-*]\s*/, "").split("|").map(function (x) { return x.trim(); }), op = p[0] === "삭제" ? "지우기" : p[0] === "통합" ? "합치기" : p[0];
      if (OPS.indexOf(op) < 0 || !nm(p[1]) || seen[nm(p[1])]) return;
      seen[nm(p[1])] = 1;   /* 한 태스크에 한 동작만 — 앞줄이 이긴다 */
      rows.push({ op: op, task: nm(p[1]), into: op === "합치기" ? nm(p[2]) : "", why: (p.length > 3 ? p.slice(3).join(" ") : op === "합치기" ? "" : p[2] || "").trim() });
    });
    return { rows: rows.slice(0, 10), before: text.slice(0, m.index).trim(), after: text.slice(m.index + m[0].length).trim() };
  }

  /* ---------- 상태 — { k: ""|send|wait|late|ok|stop|fail, tx, undo } ---------- */
  function state(d, l, now) {
    now = now || Date.now();
    if (l && l.k === "fail") return { k: "fail", tx: "보내지 못했어요 — 인터넷을 확인하고 다시 눌러 주세요", op: l.op };
    if (l && l.k === "send" && !(d && d.updatedAt === l.at)) return { k: "send", tx: "보내는 중…", op: l.op };
    if (!d || d.kind !== "tidy") return { k: "", tx: "" };
    var r = d.res;
    if (r && r.at === d.updatedAt) {
      if (!r.ok) return { k: "stop", tx: str(r.why) || "맥이 멈췄어요", op: d.op, now: r.now, at: r.doneAt, undo: !!r.half || d.op === "되돌리기", out: d.op === "되돌리기" };   /* 되돌리기가 멈춰도 되돌릴 길은 남긴다 */
      var gone = d.op === "지우기" || d.op === "합치기";
      return { k: "ok", op: d.op, into: r.into, at: r.doneAt, now: r.now, undo: gone, out: gone,
        tx: (d.op === "합치기" ? "「" + str(r.into) + "」에 합쳤어요" + (r.crit ? " · 완료 기준 " + r.crit + "칸 옮김" : "") : DONE[d.op] || "됐어요") + (r.note ? " · " + r.note : "") };
    }
    var age = now - ms(d.updatedAt);
    return age < LATE ? { k: "wait", tx: d.op === "되돌리기" ? "되돌리는 중…" : "맥이 옮기는 중…", op: d.op } : { k: "late", tx: "3분 넘게 답이 없어요 — 맥이 꺼져 있거나 잠들었을 수 있어요. 맥이 켜지면 이어서 해요", op: d.op };
  }
  function view(name) { var id = idOf(name); return state(DOCS[id], L[id]); }
  /* 목록에서 감출 이름인가 — 지웠고, 그 뒤에 새로 올라온 목록(listAt)에 같은 이름이 다시 없을 때 */
  function gone(name, listAt, inList) {
    var v = view(name);
    return !!(v.out && !(inList && ms(listAt) > ms(v.at) + 60000));
  }

  /* ---------- 그리기 ---------- */
  function btn(op, r, cls, tx) { return '<button type="button" class="btn ' + (cls || "") + '" data-tidy="' + esc(op) + '" data-t="' + esc(r.task) + '"' + (r.into ? ' data-into="' + esc(r.into) + '"' : "") + (r.why ? ' data-why="' + esc(r.why) + '"' : "") + (C && C.can() ? "" : " disabled") + ">" + esc(tx) + "</button>"; }
  function say(v) { return v.tx ? '<span class="td-s td-' + v.k + '" role="status">' + (v.k === "ok" ? "✓ " : v.k === "stop" || v.k === "fail" || v.k === "late" ? "⚠ " : "⏳ ") + esc(v.tx) + "</span>" : ""; }
  function busy(v) { return v.k === "send" || v.k === "wait" || v.k === "late"; }
  /* 카드 한 줄이 지금 할 수 있는 일인가 → { v, go, no } */
  function rowOf(r) {
    var v = view(r.task), t = C && C.find(r.task), same = v.op === r.op;
    if (v.undo && (v.k === "ok" || same)) return { v: v, undo: true };
    if (busy(v)) return { v: v };
    if (v.k === "ok" && !(same && Date.now() - ms(v.at) < FRESH)) v = { k: "", tx: "" };   /* 예전 정리의 결과는 이번 제안의 답이 아니다 */
    if (v.k === "ok") return { v: v };
    if (!same) v = { k: "", tx: "" };
    if (!t) return { v: v, no: "태스크 목록에서 이 이름을 못 찾았어요" };
    if (t.ad && (r.op === "지우기" || r.op === "합치기")) return { v: v, no: "광고 실습 과와 이어진 태스크라 지우지 않아요 — 보류로 해 주세요" };
    if (r.op === "합치기" && (!r.into || !C.find(r.into))) return { v: v, no: "합칠 태스크 「" + (r.into || "이름 없음") + "」을 목록에서 못 찾았어요" };
    if (r.op === "합치기" && r.into === r.task) return { v: v, no: "같은 태스크끼리는 합칠 수 없어요" };
    return { v: v, go: true };
  }
  function deco(text, last, rich) {
    var P = parse(text); if (!P || !C) return null;
    rich = rich || function (s) { return '<div class="tx">' + esc(s) + "</div>"; };
    var able = 0, body = P.rows.map(function (r) {
      var x = rowOf(r); if (x.go) able++;
      return '<div class="td-r"><p class="td-t"><b>' + esc(r.op) + "</b> 「" + esc(r.task) + "」" + (r.into ? " → <b>「" + esc(r.into) + "」</b>" : "") + "</p>" + (r.why ? '<p class="td-y">' + esc(r.why) + "</p>" : "") +
        (x.no ? '<p class="td-s td-stop">⚠ ' + esc(x.no) + "</p>" : say(x.v)) +
        (x.undo ? btn("되돌리기", r, "", "↩ 되돌리기") : x.go && last ? btn(r.op, r, "primary", r.op === "합치기" ? "합치기" : r.op) : "") + "</div>";
    }).join("");
    var card = P.rows.length ? '<div class="td-card" role="group" aria-label="태스크 정리"><p class="td-h">🗂 태스크 정리 — 누르면 맥이 바로 해요</p>' + body +
      (last && able > 1 ? '<button type="button" class="btn" data-tidy="__all">' + able + "개 모두 하기</button>" : "") +
      '<p class="td-y">지운 노트는 없애지 않고 _to_delete 폴더로 옮겨요. 언제든 되돌릴 수 있어요.</p></div>' : '<p class="td-s td-stop">⚠ 정리할 태스크를 읽지 못했어요 — 태스크 이름을 넣어 다시 말해 주세요</p>';
    return (P.before ? rich(P.before) : "") + card + (P.after ? rich(P.after) : "");
  }
  /* 태스크 화면의 단추 — 닫혀 있으면 단추 하나, 누르면 그 자리에서 한 번 더 묻는다 */
  function box(name) {
    name = nm(name); if (!C || !name) return "";
    var v = view(name), t = C.find(name), r = { task: name };
    if (busy(v) || (v.k === "ok" && v.undo)) return '<div class="td-box">' + say(v) + (v.undo ? btn("되돌리기", r, "", "↩ 되돌리기") : "") + "</div>";
    if (!t) return v.undo ? '<div class="td-box">' + say(v) + btn("되돌리기", r, "", "↩ 되돌리기") + "</div>" : "";
    var err = v.k === "stop" || v.k === "fail" ? say(v) + (v.undo ? btn("되돌리기", r, "", "↩ 되돌리기") : "") : "";
    if (t.ad) return OPEN !== name ? '<div class="td-box">' + err + '<button type="button" class="btn quiet" data-tidy="__open" data-t="' + esc(name) + '" aria-expanded="false">🗑 지우기</button></div>'
      : '<div class="td-box td-on"><p>광고 실습 과와 이어진 태스크라 지우면 과 순서가 끊겨요. 멈추려면 보류로 해 주세요.</p><div class="td-b">' + (t.status === "보류" ? "" : btn("보류", r, "", "⏸ 보류")) + '<button type="button" class="btn quiet" data-tidy="__close">닫기</button></div></div>';
    if (OPEN !== name) return '<div class="td-box">' + err + '<button type="button" class="btn quiet" data-tidy="__open" data-t="' + esc(name) + '" aria-expanded="false">🗑 지우기 · 합치기</button></div>';
    var N = C.names(name), sel = SEL[name] || "";
    return '<div class="td-box td-on" role="group" aria-label="이 태스크 정리"><p><b>「' + esc(name) + "」을 지울까요?</b><br>목록에서 빠지고 노트는 _to_delete 폴더로 옮겨요. 되돌릴 수 있어요.</p>" + err +
      '<div class="td-b">' + btn("지우기", r, "danger", "🗑 지우기") + '<button type="button" class="btn quiet" data-tidy="__close">취소</button></div>' +
      (N.length ? '<div class="td-b td-m"><label for="td-sel">다른 태스크에 합치기</label><select id="td-sel" data-tidysel="' + esc(name) + '"><option value="">합칠 태스크 고르기</option>' + N.map(function (x) { return '<option value="' + esc(x) + '"' + (x === sel ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("") + "</select>" +
        (sel ? btn("합치기", { task: name, into: sel }, "", "합치기") : "") + '</div><p class="td-y">합치면 안 끝난 완료 기준과 「왜」를 고른 태스크로 옮긴 뒤 이 노트를 지워요.</p>' : "") + "</div>";
  }
  /* 최근 30일에 지운 것 — 되돌리는 자리 */
  function trash() {
    if (!C) return "";
    var X = Object.keys(DOCS).map(function (k) { return DOCS[k]; }).filter(function (d) { var v = d && d.kind === "tidy" && d.task ? view(d.task) : {}; return v.out && Date.now() - ms(v.at) < KEEP; })
      .sort(function (a, b) { return str(b.updatedAt).localeCompare(str(a.updatedAt)); });
    if (!X.length) return "";
    return '<details class="td-trash"><summary>🗑 지운 태스크 ' + X.length + "개 — 되돌리기</summary>" + X.slice(0, 30).map(function (d) { return '<div class="td-r"><p class="td-t">' + esc(d.task) + "</p>" + say(view(d.task)) + btn("되돌리기", { task: d.task }, "", "↩ 되돌리기") + "</div>"; }).join("") + "</details>";
  }
  /* 지운 직후 — 그 태스크 화면이 사라져도 되돌릴 수 있게 화면 위에 한 줄(아래는 대화 입력줄이 있어 가린다) */
  function bar() {
    if (typeof document === "undefined") return;
    var e = document.getElementById("td-bar"), v = BAR ? view(BAR) : {};
    if (!BAR || !v.tx) { if (e) e.hidden = true; return; }
    if (!e) { e = document.createElement("div"); e.id = "td-bar"; document.body.appendChild(e); }
    var h = '<p><b>' + esc(BAR) + "</b><br>" + say(v) + "</p>" + (v.undo ? btn("되돌리기", { task: BAR }, "", "↩ 되돌리기") : "") + '<button type="button" class="btn quiet" data-tidy="__bar">닫기</button>';
    if (e._h !== h) {
      e.innerHTML = h; e._h = h; clearTimeout(HIDE);
      if (!busy(v)) HIDE = setTimeout(function () { BAR = ""; bar(); }, 12000);   /* 결과가 나오면 12초 뒤 저절로 사라진다 — 그 뒤에는 「지운 태스크」에서 되돌린다 */
    }
    e.hidden = false;
  }
  function paint() { bar(); if (C) C.paint(); }

  /* ---------- 보내기 ---------- */
  function send(op, r) {
    if (!C || !C.can()) return;
    var name = nm(r.task), id = idOf(name), t = C.find(name), v = view(name);
    if (v.k === "send" || v.k === "wait" || (op !== "되돌리기" && !t)) return;
    var at = new Date().toISOString(), doc = { task: t ? t.name : (DOCS[id] || {}).task || name, kind: "tidy", op: op, why: str(r.why).slice(0, 200), expect: { status: t ? t.status : "" }, from: C.from, synced: false, updatedAt: at };
    if (op === "합치기") { var g = C.find(r.into); if (!g) return; doc.into = g.name; }
    L[id] = { k: "send", at: at, op: op }; OPEN = ""; BAR = name; paint();
    C.write(id, doc).then(function () { if (L[id] && L[id].at === at) { DOCS[id] = DOCS[id] && DOCS[id].updatedAt >= at ? DOCS[id] : doc; delete L[id]; paint(); setTimeout(paint, LATE + 1000); } },
      function () { if (L[id] && L[id].at === at) { L[id].k = "fail"; paint(); } });
  }
  function docs(all) {
    var o = {}, fresh = false;
    Object.keys(all || {}).forEach(function (k) {
      var d = all[k]; if (!/^td/.test(k) || !d || d.kind !== "tidy") return;
      o[k] = DOCS[k] && str(DOCS[k].updatedAt) > str(d.updatedAt) ? DOCS[k] : d;
      var r = o[k].res; if (r && r.at === o[k].updatedAt && SEEN[k] !== r.at) { SEEN[k] = r.at; if (ms(r.doneAt) > T0 - 60000) fresh = true; }
    });
    Object.keys(DOCS).forEach(function (k) { if (!o[k]) o[k] = DOCS[k]; });
    DOCS = o; bar();
    if (fresh && C && C.refresh) C.refresh();   /* 맥이 답한 뒤 목록을 새로 읽는다 */
  }
  function click(e) {
    var b = e.target.closest && e.target.closest("[data-tidy]"); if (!b || b.disabled) return;
    var a = b.getAttribute("data-tidy");
    if (a === "__open") { OPEN = nm(b.getAttribute("data-t")); return paint(); }
    if (a === "__close") { OPEN = ""; return paint(); }
    if (a === "__bar") { BAR = ""; return bar(); }
    if (a === "__all") { [].slice.call(b.parentNode.querySelectorAll(".td-r .btn.primary[data-tidy]")).map(get).forEach(function (x) { send(x.op, x); }); return; }
    var g = get(b); send(g.op, g);
  }
  function get(b) { return { op: b.getAttribute("data-tidy"), task: b.getAttribute("data-t"), into: b.getAttribute("data-into") || "", why: b.getAttribute("data-why") || "" }; }
  function setup(c) {
    C = c;
    document.addEventListener("click", click);
    document.addEventListener("change", function (e) { var k = e.target.getAttribute && e.target.getAttribute("data-tidysel"); if (k) { SEL[k] = e.target.value; paint(); } });
  }
  /* 대화 AI 에게 — 태스크 정리 부탁을 받았을 때(TTR.pw 가 붙인다) */
  var RULE = ["- [태스크 정리] 동욱이 태스크를 지우기 · 합치기(통합) · 보류 · 다시 열기 해 달라고 하면 「권한이 없다」 · 「옵시디언에서 지워 달라」고 하지 않는다. 이 앱이 할 수 있다: 노트 파일은 직접 지우거나 옮기지 말고, 답 맨 끝에 정리 블록을 넣는다(보고 블록 앞). 앱이 확인 단추가 있는 카드로 그리고, 동욱이 누르면 맥이 바로 한다(되돌리기 있음). 이 네 가지는 approve 승인 블록을 쓰지 않는다.",
    "  · 모양: 첫 줄 ```tidy · 한 줄에 하나 「동작 | 태스크 이름 | 합칠 태스크 이름 | 이유 한 줄」(합치기가 아니면 셋째 칸은 비움) · 끝 줄 ```. 동작은 지우기 · 합치기 · 보류 · 다시 열기 넷뿐.",
    "  · 태스크 이름은 볼트 3_Action/32_태스크 의 실제 파일 이름에서 T- 와 .md 를 뺀 그대로 — 노트 안 제목이 아니라 파일 이름을 확인해 쓴다.",
    "  · 「통합할 거니 지워」처럼 말하면 합칠 태스크를 폴더에서 찾는다. 하나로 분명하면 합치기, 내용이 이미 그쪽에 다 옮겨져 있으면 지우기로 낸다. 후보가 여럿이면 가장 맞는 것 하나를 이유와 함께 블록에 넣고 다른 후보는 글로 한 줄.",
    "  · 겹치는 태스크를 정리해 달라고 하면 같은 프로젝트의 열린 태스크를 직접 읽어 보고 한 블록에 10줄까지 묶는다. 동욱이 시키지 않은 정리를 먼저 꺼내지 않는다.",
    "  · 블록을 낸 답에서는 「지웠어요」라고 쓰지 않는다 — 누르기 전이다. 「아래 카드에서 누르면 돼요」로 짧게."];

  var api = { RE: RE, parse: parse, state: state, idOf: idOf, nm: nm, setup: setup, docs: docs, deco: deco, box: box, trash: trash, gone: gone, view: view, RULE: RULE };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.TIDY = api;
})(typeof window !== "undefined" ? window : this);
