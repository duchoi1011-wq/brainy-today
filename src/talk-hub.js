/* 💬 업무 대화 계산 (2026-12-29 — 업무 대화를 프로젝트 › 전문방 › 태스크로 나누고 듀엣 대화 분류도 같은 표로 맞추기로 함)
   프로젝트(브랜드) > 업무별 전문방 > 태스크 대화. 태스크마다 대화는 원래 방 하나(작업실 그 태스크 #work/pw/t/<이름> · 광고 실습 과는 ad.talk)이고,
   여기는 그 방들을 찾고 · 거르고 · 같은 일을 묶어 보일 뿐 새 대화를 만들지 않는다. 분류표는 work-kinds.json 한 곳(듀엣 분류도 같은 표).
   순수 계산 — 브라우저(window.TALKHUB)와 node 시험(require) 둘 다. 화면은 home-talkhub.js, 방 안 맥락 띠는 pw-talk.js.
   지킬 것:
     · 숨은 일 없음 — 들어온 줄은 끝 · 보류 · 보관 허브 · 프로젝트 밖 · 업무판에만 있는 일까지 모두 어느 칸에 한 번 들어간다(build().total = 들어온 수).
     · 같은 일 = 같은 열쇠(NFC · 띄어쓰기 정리) + 같은 프로젝트. 제목이 비슷한 것만으로 잇지 않는다(같은 브랜드의 대본 · 기록표 · 실제 문의는 따로).
     · 내 확인(내 결정) · 직접 할 일 · 진행 · 다음 · 보류 · 끝을 가른다. 열람(보기 링크)과 승인(업무 결재 한 장)은 다른 단추 — 여기는 승인을 보내지 않는다.
     · 새 일은 기존 태스크에 잇거나 /log 제안 글까지만 — 태스크를 만들지 않는다. */
(function (root) {
  var KINDS_DATA = (typeof module === "object" && module.exports && typeof require === "function") ? require("./work-kinds.json") : root.WORK_KINDS_DATA;

  function nfc(s) { s = String(s == null ? "" : s); return s.normalize ? s.normalize("NFC") : s; }
  function key(s) { return nfc(String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim()); }
  function low(s) { return key(s).toLowerCase(); }
  /* 같은 일인가 — 열쇠가 같고 프로젝트가 같을 때만(프로젝트를 둘 다 모르면 열쇠만). sameProj 는 부르는 쪽이 줄임 이름까지 맞추는 함수를 줄 수 있다 */
  function sameWork(a, b, sameProj) {
    if (!a || !b || key(a.title) !== key(b.title)) return false;
    var pa = String(a.proj || "").trim(), pb = String(b.proj || "").trim();
    if (!pa || !pb) return !pa && !pb;
    return sameProj ? !!sameProj(pa, pb) : pa === pb;
  }

  /* ---------- 전문방 고르기 ---------- */
  function table(T) { return T || KINDS_DATA || { order: ["general"], kinds: { general: { label: "그 밖의 일", icon: "📎", match: [] } } }; }
  var reMemo = {};
  function hit(word, text) {
    if (!word) return false;
    if (/^[\x20-\x7e]+$/.test(word)) {   /* 영문 낱말은 낱말 경계로(Part 가 Partner 에, CH 가 CHANNEL 에 걸리지 않게) */
      var re = reMemo[word] || (reMemo[word] = new RegExp("(^|[^A-Za-z])" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![A-Za-z])"));
      return re.test(text);
    }
    return text.indexOf(word) >= 0;
  }
  function kindsIn(text, T) {
    T = table(T); text = nfc(text || "");
    var got = [];
    (T.order || []).forEach(function (id, i) {
      var k = T.kinds[id], best = 0; if (!k) return;
      (k.match || []).forEach(function (w) { w = nfc(w); if (w.length > best && hit(w, text)) best = w.length; });
      if (best) got.push({ id: id, len: best, i: i });
    });
    /* 가장 길게 맞은 말이 먼저(「광고 소재」가 「소재」 · 「영상」보다 그 일을 잘 말한다), 같으면 표 차례 */
    return got.sort(function (a, b) { return b.len - a.len || a.i - b.i; }).map(function (g) { return g.id; });
  }
  /* 태스크 → { id: 주 전문방, also: [제목에서 같이 맞은 다른 방], why: 어디서 맞았나 } */
  function kindOf(t, T) {
    T = table(T);
    var byTitle = kindsIn(t.title, T);
    if (t.kind && T.kinds[t.kind]) return { id: t.kind, also: byTitle.filter(function (k) { return k !== t.kind; }), why: "정해 둔 종류" };
    if (byTitle.length) return { id: byTitle[0], also: byTitle.slice(1), why: "제목" };
    var byNext = kindsIn(t.next, T);
    if (byNext.length) return { id: byNext[0], also: [], why: "다음 걸음" };
    var byProj = kindsIn(t.proj || t.group, T);
    if (byProj.length) return { id: byProj[0], also: [], why: "프로젝트 이름" };
    return { id: "general", also: [], why: "맞는 말 없음" };
  }
  function kindInfo(id, T) { T = table(T); var k = T.kinds[id] || T.kinds.general || {}; return { id: T.kinds[id] ? id : "general", label: k.label || id, icon: k.icon || "📎", skills: k.skills || [], team: k.team || "", review: k.review || null, gate: k.gate || "", in: k.in || "", out: k.out || "", how: k.how || "" }; }
  function isKind(id, T) { T = table(T); return !!(id && T.kinds[id] && (T.order || []).indexOf(id) >= 0); }

  /* ---------- 상태 — 한 줄에 하나(주 상태) + 겹치는 표시 ----------
     st: doing | todo | hold | done (부르는 쪽의 지금 상태) · ops: [{ lane: decide|do|ai|ref, state }] · direct: 사람 몫(담당이 사람)
     주 상태 차례: 내 확인(결정 대기) › 직접 할 일 › 진행 › 다음 › 보류 › 끝. 끝 · 보류는 업무판 값보다 앞선다(끝난 일을 다시 내 확인으로 올리지 않음) */
  var STATE = { mine: "내 확인", direct: "직접 할 일", doing: "진행", todo: "다음", wait: "기다림", hold: "보류", done: "끝" };
  var STATE_ORDER = ["mine", "direct", "doing", "todo", "wait", "hold", "done"];
  /* base: 태스크 자체 상태(doing | todo | hold | done). 보류 · 끝인 일은 업무판에 결정 · 직접 칸이 남아 있어도 내 확인 · 직접에 다시 올리지 않는다(mine 0 · direct false) —
     보류 · 끝을 여기서 다시 여는 것처럼 보이지 않게. 진행 중인 일에 직접 몫이 있으면 「진행」과 「직접 할 일」 두 거르기에서 모두 찾힌다 */
  function stateOf(r) {
    var ops = r.ops || [], mine = ops.filter(function (o) { return o.lane === "decide"; }).length, doOps = ops.filter(function (o) { return o.lane === "do"; }).length;
    var base = r.st === "done" ? "done" : r.st === "hold" ? "hold" : r.st === "wait" ? "wait" : r.st === "doing" ? "doing" : "todo", open = base !== "wait" && base !== "done" && base !== "hold";
    var main = !open ? base : mine ? "mine" : (doOps || r.direct) ? "direct" : base;
    return { main: main, base: base, label: STATE[main], mine: open ? mine : 0, direct: open && (!!r.direct || doOps > 0) };
  }

  /* ---------- 모으기 ----------
     rows: [{ key, title, proj(프로젝트 — 없으면 ""), group(보이는 묶음 이름), arch(보관 허브), st, direct, next, kind?, ops: [{ id, lane, state, title }], src: task|ops }]
     → { projects: [{ name, arch, n: {all, mine, …}, kinds: [{ id, label, icon, rows: [주 전문방 줄], also: [다른 방에서 온 같은 일] }] }], total, n } */
  function build(rows, opt) {
    opt = opt || {}; var T = table(opt.table);
    var byP = {}, order = [], total = 0, N = { all: 0 };
    STATE_ORDER.forEach(function (s) { N[s] = 0; });
    (rows || []).forEach(function (r) {
      if (!r || !key(r.title)) return;
      total++;
      var k = kindOf(r, T), s = stateOf(r), g = r.group || r.proj || "단독 태스크";
      var row = Object.assign({}, r, { kindId: k.id, also: k.also, kindWhy: k.why, state: s });
      var P = byP[g];
      if (!P) { P = byP[g] = { name: g, proj: r.proj || "", arch: !!r.arch, solo: !r.proj, n: { all: 0 }, kinds: {} }; STATE_ORDER.forEach(function (x) { P.n[x] = 0; }); order.push(g); }
      if (!r.arch) P.arch = false;
      P.n.all++; P.n[s.main]++; N.all++; N[s.main]++;
      (P.kinds[k.id] = P.kinds[k.id] || { rows: [], also: [] }).rows.push(row);
      k.also.forEach(function (a) { (P.kinds[a] = P.kinds[a] || { rows: [], also: [] }).also.push(row); });
    });
    var projects = order.map(function (g) {
      var P = byP[g];
      var kinds = (T.order || []).filter(function (id) { return P.kinds[id]; }).concat(Object.keys(P.kinds).filter(function (id) { return (T.order || []).indexOf(id) < 0; })).map(function (id) {
        var K = P.kinds[id], inf = kindInfo(id, T);
        return Object.assign(inf, { rows: K.rows.sort(rowSort), also: K.also.sort(rowSort) });
      });
      return { name: P.name, proj: P.proj, arch: P.arch, solo: P.solo, n: P.n, kinds: kinds };
    });
    if (opt.projOrder) projects.sort(function (a, b) { return opt.projOrder(a) - opt.projOrder(b); });
    else projects.sort(function (a, b) { return (a.arch - b.arch) || (a.solo - b.solo); });
    return { projects: projects, total: total, n: N };
  }
  function rowSort(a, b) { return STATE_ORDER.indexOf(a.state.main) - STATE_ORDER.indexOf(b.state.main) || String(a.title).localeCompare(String(b.title), "ko"); }

  /* 거르기 — f: all | mine | direct | doing | todo | hold | done. 내 확인 · 직접은 겹침 표시로도 센다(주 상태가 진행이어도 직접 몫이 있으면).
     진행 · 다음 · 보류 · 끝은 태스크 자체 상태(base)로 — 직접 몫이 있는 진행 일도 「진행」에서 찾힌다. 보류 · 끝은 내 확인 · 직접에 안 나온다(stateOf) */
  function pass(r, f) {
    if (!f || f === "all") return true;
    var s = r.state || stateOf(r);
    if (f === "open") return s.base !== "hold" && s.base !== "done";   /* 열린 일 — 업무 대화 첫 목록의 기본(보류 · 끝은 칩을 눌러야) */
    if (f === "mine") return s.mine > 0;
    if (f === "direct") return !!s.direct;
    return (s.base || s.main) === f;
  }
  /* 찾기 — 낱말을 모두 품은 줄(제목 · 프로젝트 · 다음 걸음 · 전문방 이름 · 상태). 한글 조합 차이(NFC)와 대소문자는 가리지 않는다 */
  function match(r, q, T) {
    var ws = low(q).split(" ").filter(Boolean); if (!ws.length) return true;
    var inf = kindInfo(r.kindId || kindOf(r, T).id, T);
    var hay = low([r.title, r.group, r.proj, r.next, inf.label, (r.state || stateOf(r)).label, handKey(r)].join(" "));   /* 같은 일 번호(wk-…)로도 찾는다 */
    return ws.every(function (w) { return hay.indexOf(w) >= 0; });
  }
  /* 거르기 + 찾기를 거친 모양 — 칸이 빈 프로젝트 · 방은 뺀다. 개수는 거른 뒤 수 */
  function view(B, f, q, T) {
    var n = 0;
    var projects = B.projects.map(function (P) {
      var kinds = P.kinds.map(function (K) {
        var rows = K.rows.filter(function (r) { return pass(r, f) && match(r, q, T); }), also = K.also.filter(function (r) { return pass(r, f) && match(r, q, T); });
        n += rows.length;
        return Object.assign({}, K, { rows: rows, also: also });
      }).filter(function (K) { return K.rows.length || K.also.length; });
      return Object.assign({}, P, { kinds: kinds, shown: kinds.reduce(function (s, K) { return s + K.rows.length; }, 0) });
    }).filter(function (P) { return P.kinds.length; });
    return { projects: projects, n: n };
  }
  /* 프로젝트가 맨 위 (2026-12-29 정정 — 프로젝트 › 그 안 업무 시스템별 전문방 › 태스크 원래 대화) — 정본 프로젝트 차례(names) 그대로, 일이 없는 프로젝트도 나온다.
     names: [{ name, arch, depth }] (정본 차례 · 보관 여부) · V = view() 결과(거른 줄) · B = build() 결과(거르기 전 수) · isSolo(묶음 이름) = 단독 묶음인가.
     줄마다 { name, arch, solo, misc(정본 밖 묶음), depth, kinds(거른 뒤 방 › 줄), all(방 id → 거르기 전 주 방 줄 수), n(상태별 수), open(열린 일 수), state: open|hold|done|empty }.
     같은 이름(NFC)끼리만 맞춘다 — 비슷한 이름은 다른 프로젝트 */
  function projects(V, B, names, isSolo) {
    var byV = {}, byB = {}, out = [], seen = {};
    (V ? V.projects : []).forEach(function (P) { byV[nfc(P.name)] = P; });
    (B ? B.projects : []).forEach(function (P) { byB[nfc(P.name)] = P; });
    var one = function (name, o) {
      var k = nfc(name); if (!k || seen[k]) return; seen[k] = 1;
      var Pb = byB[k], Pv = byV[k], n = Pb ? Pb.n : { all: 0 }, open = ["mine", "direct", "doing", "todo", "wait"].reduce(function (a, s) { return a + (n[s] || 0); }, 0), all = {};
      (Pb ? Pb.kinds : []).forEach(function (K) { all[K.id] = K.rows.length; });
      out.push({ name: Pb ? Pb.name : name, arch: !!(o.arch || (Pb && Pb.arch)), solo: !!o.solo, misc: !!o.misc, depth: o.depth || 0, kinds: Pv ? Pv.kinds : [], shown: Pv ? Pv.shown : 0, all: all, n: n, open: open,
        state: open ? "open" : (n.hold ? "hold" : n.all ? "done" : "empty") });
    };
    (names || []).forEach(function (x) { if (x && x.name) one(x.name, x); });
    (B ? B.projects : []).forEach(function (P) { var so = isSolo ? !!isSolo(P.name) : !!P.solo; one(P.name, { solo: so, misc: !so, arch: P.arch }); });   /* 정본 밖 — 단독(isSolo) · 그 밖은 미분류(업무판에만 · 이름이 안 맞는 일) */
    return out;
  }
  /* 전문방 먼저 (2026-12-29 정정 — 스킬을 갖춘 전문방 단위 먼저) — view() 결과를 전문방 › 프로젝트로 다시 묶는다.
     표의 모든 방이 나온다(비어 있어도 — 자막 · 음성 · 쇼츠처럼 아직 일이 없는 방도 열고 새 일을 시작하게). n = 거른 뒤 주 방 줄 수 · all = 거르기 전 수 */
  function rooms(V, B, T) {
    T = table(T); var all = {};
    (B ? B.projects : []).forEach(function (P) { P.kinds.forEach(function (K) { all[K.id] = (all[K.id] || 0) + K.rows.length; }); });
    return (T.order || []).map(function (id) {
      var inf = kindInfo(id, T), projects = [];
      V.projects.forEach(function (P) {
        var K = P.kinds.filter(function (k) { return k.id === id; })[0]; if (!K) return;
        projects.push({ name: P.name, proj: P.proj, arch: P.arch, solo: P.solo, rows: K.rows, also: K.also });
      });
      return Object.assign(inf, { projects: projects, n: projects.reduce(function (a, P) { return a + P.rows.length; }, 0), all: all[id] || 0 });
    });
  }
  /* 거르기 칩 수(찾기만 적용) */
  function counts(B, q, T) {
    var c = { all: 0, open: 0 }; STATE_ORDER.forEach(function (s) { c[s] = 0; });
    B.projects.forEach(function (P) { P.kinds.forEach(function (K) { K.rows.forEach(function (r) {
      if (!match(r, q, T)) return;
      STATE_ORDER.forEach(function (s) { if (pass(r, s)) c[s]++; }); c.all++; if (pass(r, "open")) c.open++;   /* 내 확인 · 직접은 거르기와 같은 셈(겹침 포함) — 칩 수 = 누르면 보이는 수 */
    }); }); });
    return c;
  }

  /* ---------- ✋ 승인 · 막힘 모아 보기 (2026-12-29 회의 결론 ③ — 승인 · 막힘만 모으고 보류는 뺀다 · 결재는 기존 결재 한 장에서만) ----------
     승인 = 업무판 「내 결정」 칸(lane decide) · 막힘 = 업무판 오류 · 밖에서 할 일 남음(state error · blocked). 보류 · 끝인 일은 업무판 값이 남아도 안 넣는다.
     q 는 목록 찾기와 같은 말(제목 · 프로젝트 · 같은 일 번호). 줄마다 { r, ok: [승인 업무], block: [막힌 업무] } — 승인 있는 줄 먼저 */
  function inbox(B, q, T) {
    var out = [], seen = {};
    B.projects.forEach(function (P) { P.kinds.forEach(function (K) { K.rows.forEach(function (r) {
      var s = r.state || stateOf(r); if (s.base === "hold" || s.base === "done" || seen[r.key]) return;
      if (!match(r, q, T)) return;
      var ok = (r.ops || []).filter(function (o) { return o.lane === "decide"; }), bl = (r.ops || []).filter(function (o) { return o.state === "error" || o.state === "blocked"; });
      if (!ok.length && !bl.length) return;
      seen[r.key] = 1; out.push({ r: r, ok: ok, block: bl });
    }); }); });
    return out.sort(function (a, b) { return (!a.ok.length) - (!b.ok.length) || String(a.r.title).localeCompare(String(b.r.title), "ko"); });
  }

  /* ---------- 대화 · T3 인계에 붙는 맥락 (읽기 전용 참고 — 노트가 정본) ----------
     o: { title, proj, kindId, state, review: { label, href }, ops: [...], key } → 글 줄 배열 */
  function ctxLines(o, T) {
    var inf = kindInfo(o.kindId || kindOf(o, T).id, T), s = o.state || stateOf(o), L = [];
    L.push("[업무 대화 분류 — 참고 · 태스크 노트가 정본]");
    L.push("- 자리: " + (o.proj || "단독 태스크(어느 프로젝트에도 안 묶임)") + " > " + inf.label + " > " + key(o.title));
    L.push("- 지금 상태: " + s.label + (s.mine && s.main !== "mine" ? " · 내 확인 " + s.mine : "") + (s.direct && s.main !== "direct" ? " · 직접 몫 있음" : ""));
    if (inf.skills.length) L.push("- 이 일에 쓰는 스킬: " + inf.skills.join(", "));
    if (inf.in || inf.out) L.push("- 전문방 흐름: 입력 재료 " + (inf.in || "—") + " → 스킬 " + (inf.skills.join(" · ") || "정해진 스킬 없음") + " → 결과 " + (inf.out || "—") + (inf.review && inf.review.label ? " → 사람이 검수: " + inf.review.label : ""));
    L.push("- 이번 일 범위: 이 태스크 「" + key(o.title) + "」 하나 — 같은 방의 다른 일 · 전문방 규칙 전체 · 스킬 자체는 이 대화로 바꾸지 않는다(한 건으로 전체 규칙을 바꾸지 않음 · 고칠 점은 제안만)");
    if (inf.team) L.push("- 팀 지침: 에이전트 볼트 " + inf.team + " (읽기만)");
    if (o.review && o.review.label) L.push("- 검수 · 시각자료 자리: " + o.review.label + (o.review.href ? " (" + o.review.href + ")" : "") + " — 보기는 승인이 아님");
    if (inf.gate) L.push("- 지킬 선: " + inf.gate);
    /* 대화 진행 방식(2026-12-29 업무 탭 합침) — 광고 · 강의 질문 방식 · 맥 필수 형식(초안 일 번호 등)은 각 규칙 그대로, 여기는 짧은 공통 줄 하나 */
    L.push("- 대화 진행: 첫 요청이면 필요한 자료와 다음 행동 하나만 말한다 · 결과가 있으면 먼저 볼 근거 · 아직 확인 안 된 것 · 사용자가 고를 점을 나눠 보인다 · 이번 건 수정과 다음에도 쓸 기준 제안을 구분한다 · 실행하거나 자료를 확인하지 않고 검수 완료라 하지 않는다");
    L.push("- 같은 일 번호: " + handKey(o) + " — 같은 번호의 대화 · 스레드가 이미 있으면 새로 시작하지 말고 그것을 이어 간다");
    return L;
  }
  /* 같은 일 번호 — 프로젝트 + 태스크 열쇠의 짧은 지문(사람 이름 · 일 이름을 주소에 싣지 않아도 같은 일을 찾을 수 있게) */
  function handKey(o) {
    var s = key(o.proj || "") + "\u0001" + key(o.title), h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul ? Math.imul(h, 16777619) >>> 0 : (h * 16777619) >>> 0; }
    return "wk-" + ("0000000" + h.toString(16)).slice(-8);
  }

  /* ---------- 새 일 — /log 제안 글(쓰지 않음). 기존 태스크에 잇는 것은 부르는 쪽이 그 방을 연다 ---------- */
  function logDraft(o) {
    o = o || {};
    var L = ["/log", "아래는 제안이에요 — 확인 전에는 태스크를 만들거나 완료로 적지 말아 주세요."];
    L.push("- " + (o.way ? "반복할 업무 방식 후보" : "새 태스크 후보") + ": " + String(o.text || "").trim());
    if (o.proj) L.push("- 프로젝트: " + o.proj);
    if (o.kindLabel) L.push("- 전문방: " + o.kindLabel);
    if (o.skills && o.skills.length) L.push("- 쓸 스킬: " + o.skills.join(", ") + " (같은 일을 하는 스킬이 이미 있으면 새로 만들지 않아요)");
    var topen = typeof module === "object" && module.exports ? require("./talk-open.js") : root.TOPEN;
    if (topen) L.push("- " + topen.scopeRule);
    if (o.from) L.push("- 근거: " + o.from);
    if (o.link) L.push("- 이어질 기존 일 후보: " + o.link + " (같은 일인지 먼저 대조)");
    if (o.plan && o.plan.length) { L.push("- " + (o.way ? "반복 설계(정하고 나서 실행)" : "할 일 정하기") + ":"); o.plan.forEach(function (x) { L.push("  · " + x); }); }
    if (o.way) L.push("- 같은 일을 하는 기존 스킬 · 카드 · 지침이 있으면 새로 만들지 말고 거기에 붙여요.");
    L.push("- 기존 기록 · 체크 · 복습은 그대로 둬요.");
    return L.join("\n");
  }

  var api = { key: key, nfc: nfc, sameWork: sameWork, kindsIn: kindsIn, kindOf: kindOf, kindInfo: kindInfo, table: table,
    STATE: STATE, STATE_ORDER: STATE_ORDER, stateOf: stateOf, build: build, pass: pass, match: match, view: view, counts: counts,
    ctxLines: ctxLines, handKey: handKey, logDraft: logDraft, inbox: inbox, rooms: rooms, projects: projects, isKind: isKind };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.TALKHUB = api;
})(typeof window !== "undefined" ? window : globalThis);
