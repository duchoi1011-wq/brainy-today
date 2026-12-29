/* 📌 다음에도 적용할 기준 — 업무 대화(WT) 안 「내가 보낸 피드백」 감지 · 범위 · 주간 묶음 (계산만 · 화면은 home-feedback-view.js · node 로도 돎) 2026-12-29
   · 재료는 이미 연 대화 문서의 turns 뿐 — 새로 읽거나 · 동기화하거나 · AI 를 부르거나 · 저장소에 쓰지 않는다(화면이 이 기기에 작은 색인만 둔다).
   · 내 말(role user)만 본다. AI 답 · 초안(wait · err · draft · auto · sys 표시) · /명령(/log …) · 이 모듈이 만든 제안 글(MARK)은 거두지 않는다.
   · 신호 넷 — 「이번만」 이번 건 · 「이 채널/프로젝트는 앞으로」 프로젝트 기준 · 「다음에도/항상/매번」 반복 절차 · 주기 · 예약 말(매주 · 매일 · ~마다 · 예약) 자동화 후보.
   · 빼는 것 — 역할 지정 · 인용(> 줄 · 따옴표 안에만 신호) · 신호를 부정(「매번 그럴 필요 없어」) · 취소(그 말 · 바로 다음 내 말의 「취소 · 없던 걸로」) · 코드 · 묻는 말.
   · 범위 고르기는 늘 「이번 건」이 기본 — 추천(suggest)은 보여만 준다. 적용 상태는 만들지 않는다(제안 글은 「아직 적용 안 됨」 · /log 확인 뒤).
   · 일 번호(wk)를 열쇠에 섞어 다른 일 · 다른 프로젝트의 같은 말과 한 줄이 되지 않게. 주간 묶음은 서로 다른 일이 둘 이상일 때만. */
(function (root) {
  "use strict";
  var MARK = "Brainy 기준 제안";
  var CLS = {
    once: { label: "이번 건만", icon: "1️⃣" },
    project: { label: "프로젝트 기준", icon: "📁" },
    repeat: { label: "반복 절차", icon: "🔁" },
    auto: { label: "자동화 후보", icon: "⏰" }
  };
  var SCOPES = [["once", "이번 건"], ["project", "프로젝트 한정"], ["skill", "공통 스킬"], ["auto", "자동화 검토"]];
  var SCOPE_OF = {}; SCOPES.forEach(function (s) { SCOPE_OF[s[0]] = s[1]; });

  var nfc = function (s) { s = String(s == null ? "" : s); return s.normalize ? s.normalize("NFC") : s; };
  var hid = function (s) { var h = 2166136261; s = nfc(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  var norm = function (s) { return nfc(s).toLowerCase().replace(/[\s.,!?~…·'"“”‘’「」『』()\[\]\-_:;]+/g, ""); };

  /* ---------- 신호 ---------- */
  var DAY = "[월화수목금토일]";
  var RX = {
    once: /(이번\s?(?:만|에만|\s?한\s?번만|\s?건만|\s?건은|\s?것만|에는|엔)|오늘만|지금만)/,
    project: new RegExp("(이\\s?(?:채널|프로젝트|브랜드|방|계정|시리즈|고객사?)\\s?(?:은|는|에서는|에선|에서|도|의|에)?)[^.!?\\n]{0,24}?(앞으로|이제부터|계속|항상|매번|다음에도|다음부터|(?:^|\\s)늘\\s)|(앞으로|이제부터|다음부터)[^.!?\\n]{0,16}?이\\s?(?:채널|프로젝트|브랜드|방|계정|시리즈)"),
    auto: new RegExp("(매주|매일|매달|매월|매년|주마다|날마다|달마다|아침마다|저녁마다|밤마다|주말마다|평일마다|" + DAY + "요일마다|매\\s?" + DAY + "요일|정기적으로|주기적으로|(?:\\d+|한|두|세|네)\\s?(?:시간|일|주|달)\\s?마다|예약(?:해|을|으로|걸어|해서|돌려|으로\\s?돌)|자동으로\\s?(?:돌|해|실행|올려|보내|정리|모아))"),
    repeat: /(다음에도|다음부터|다음\s?번에도|앞으로는?|이제부터|항상|언제나|매번|번번이|(?:할|쓸|만들|올릴|보낼|볼|넣을|고칠)\s?때마다|때마다|(?:^|\s)늘\s)/
  };
  /* 신호 뒤 같은 마디에서 그 신호를 부정 — 「매번 그럴 필요 없어」 「항상 그런 건 아니고」. 「하지 마」(금지 기준)는 부정이 아니다 */
  var NEG = /(필요(?:는|가)?\s?없|안\s?해도|않아도|안\s?그래도|(?:건|게|것은|거는|것이|것도)\s?아니|아니야|아니고|아닙니다|아니에요|아니다)/;
  var CANCEL = /(취소|없던\s?(?:걸로|일로|거로)|무시해|잊어\s?(?:줘|주세요|버려)|철회|번복)/;
  var ROLE = /^(?:너는|넌|당신은|you\s+are|act\s+as|역할\s*[:：]|role\s*[:：])|역할(?:을|로)?\s?(?:맡아|해\s?줘|해줘|로\s?해|해\s?주세요)|처럼\s?(?:행동해|굴어|말해\s?줘)/i;
  var ASK = /[?？]\s*$|(?:까요|나요|ㄹ까|할까|인가요|뭐야|어때|되나|될까)\s*[.!]?\s*$/;
  var CODE_LINE = /^\s{4,}\S|^\s*(?:const|let|var|function|import|export|return|if\s*\(|for\s*\(|def |class |SELECT |UPDATE |INSERT )|[;{}]\s*$|=>|<\/?[a-z][^>]*>/i;
  var QUOTE = /「[^」]*」|『[^』]*』|“[^”]*”|"[^"\n]*"|‘[^’]*’/g;

  function cueOf(s) {
    var m;
    if ((m = RX.auto.exec(s))) return { cls: "auto", cue: m[0].trim(), at: m.index, end: m.index + m[0].length };
    if ((m = RX.project.exec(s))) { var w = (m[2] || m[3] || "").trim(); return { cls: "project", cue: m[0].trim().slice(0, 24), at: m.index, end: m.index + m[0].length, w: w }; }
    if ((m = RX.repeat.exec(s))) return { cls: "repeat", cue: m[0].trim(), at: m.index, end: m.index + m[0].length };
    if ((m = RX.once.exec(s))) return { cls: "once", cue: m[0].trim(), at: m.index, end: m.index + m[0].length };
    return null;
  }
  /* 신호 뒤 16자 안의 부정만 — 「제목은 A가 아니고 B로 매번」은 부정이 아니다 */
  function negated(s, c) { var tail = s.slice(c.end, c.end + 18); return NEG.test(tail); }

  /* ---------- 문장 나누기 · 코드 · 인용 ---------- */
  function stripCode(text) {
    return String(text || "").replace(/```[\s\S]*?(?:```|$)/g, function (m) { return "\n\u0001code\u0001\n"; }).replace(/`[^`\n]+`/g, " ");
  }
  function sentences(text) {
    var out = [];
    stripCode(nfc(text)).split("\n").forEach(function (line) {
      if (/^\u0001code\u0001$/.test(line.trim())) { out.push({ s: "", code: true }); return; }
      var quote = /^\s*>/.test(line), code = CODE_LINE.test(line);
      var l = line.replace(/^\s*>\s?/, "").replace(/^\s*(?:[-•*]|\d+[.)])\s+/, "").trim(); if (!l) return;
      l.replace(/([.!?。！？~])\s+/g, "$1\n").split("\n").forEach(function (s) { s = s.trim(); if (s) out.push({ s: s, quote: quote, code: code }); });
    });
    return out;
  }
  /* 글자 묶음 — 주간 묶음 · 겹침 판단용. 숫자 · 주소가 든 낱말은 버린다(사람 · 금액 · 연락처를 색인에 남기지 않게) */
  var STOP = {};
  ("이번 이번만 다음 다음에도 다음부터 앞으로 앞으로는 이제부터 항상 언제나 매번 번번이 때마다 이거 그거 저거 이건 그건 이렇게 그렇게 저렇게 해줘 해주세요 하자 해야 하기 해서 해요 했어 했으면 " +
   "좋겠어 좋겠다 좋아 그냥 같이 지금 오늘 정도 조금 좀 더 꼭 제발 그리고 근데 그래서 그러니까 진짜 너무 아주 매주 매일 매달 매월 마다 예약 자동으로 정기적으로 주기적으로 채널 프로젝트 브랜드 계정 " +
   "것은 거는 것도 것이 하는 하면 해도 안돼 말고 부분 이런 저런 그런 모든 전부 다시 계속 무조건 우리 내가 너가 네가 니가").split(" ").forEach(function (w) { STOP[w] = 1; });
  var TAIL = /(?:으로는|에서는|에게는|으로|에서|에게|까지|부터|처럼|보다|이랑|하고|해줘|해주세요|하자|해야|하기|해서|은|는|이|가|을|를|에|의|도|로|와|과|랑|만|요)$/;
  function tokens(s) {
    var seen = {}, out = [];
    nfc(s).replace(QUOTE, function (m) { return " " + m.slice(1, -1) + " "; }).split(/[^0-9A-Za-z가-힣]+/).forEach(function (w) {
      if (!w || /\d/.test(w) || /^(?:https?|www)$/i.test(w)) return;
      var t = w.toLowerCase(); for (var i = 0; i < 2 && t.length > 2 && TAIL.test(t); i++) t = t.replace(TAIL, "");
      if (t.length < 2 || STOP[t] || STOP[w] || seen[t]) return;
      seen[t] = 1; out.push(t);
    });
    return out.slice(0, 8);
  }
  function overlap(a, b) {
    var A = {}, n = 0; (a || []).forEach(function (x) { A[x] = 1; }); (b || []).forEach(function (x) { if (A[x]) n++; });
    var u = (a || []).length + (b || []).length - n; return { n: n, j: u ? n / u : 0 };
  }
  function similar(a, b) { var o = overlap(a, b); return o.n >= 2 || (o.n >= 1 && o.j >= 0.5); }

  /* ---------- 감지 — turns(대화 문서) → { cands, skipped } ----------
     o: { wk, skip(text, turn) 앱이 더 뺄 말 } · 후보 = { id, wk, ti 몇 번째 말, at, text 그 문장(원문 그대로), msg 그 말 전체(원문 그대로), cls, cue, suggest, sig, n 같은 말 횟수 } */
  function turnSkip(x) { return !x || x.role !== "user" || x.wait || x.err || x.draft || x.auto || x.sys || x.gen || typeof x.content !== "string"; }
  function detect(turns, o) {
    o = o || {}; var wk = String(o.wk || ""), L = Array.isArray(turns) ? turns : [], cands = [], skipped = [], byKey = {}, lastUser = -1;
    var put = function (c) {
      var k = norm(c.text), hit = byKey[k];
      if (!hit) { for (var i = 0; i < cands.length; i++) { var p = cands[i]; if (p.cls === c.cls && p.sig.length >= 3 && overlap(p.sig, c.sig).j >= 0.8) { hit = p; break; } } }
      if (hit) { hit.n++; if (c.at > hit.at) { hit.at = c.at; hit.ti = c.ti; hit.text = c.text; hit.msg = c.msg; } return; }
      byKey[k] = c; cands.push(c);
    };
    var skip = function (s, why, ti, at) { skipped.push({ text: s, why: why, ti: ti, at: at }); };
    L.forEach(function (x, ti) {
      if (turnSkip(x)) return;
      var msg = nfc(x.content), at = String(x.at || ""), prevUser = lastUser; lastUser = ti;
      if (!msg.trim()) return;
      if (msg.indexOf(MARK) >= 0) { if (cueOf(msg)) skip(clipS(msg), "제안 글(다시 거두지 않음)", ti, at); return; }
      if (/^\s*\//.test(msg)) { if (cueOf(msg)) skip(clipS(msg), "명령(/log 등)", ti, at); return; }
      if (o.skip && o.skip(msg, x)) return;
      /* 바로 다음 내 말이 짧은 「취소 · 없던 걸로」면 앞 말의 후보를 뺀다 */
      if (msg.length <= 60 && CANCEL.test(msg) && !cueOf(msg.replace(CANCEL, ""))) {
        for (var i = cands.length - 1; i >= 0; i--) if (cands[i].ti === prevUser) { skip(cands[i].text, "다음 말에서 취소", cands[i].ti, cands[i].at); cands.splice(i, 1); }
        Object.keys(byKey).forEach(function (k) { if (cands.indexOf(byKey[k]) < 0) delete byKey[k]; });
        return;
      }
      (msg.match(/```[\s\S]*?(?:```|$)/g) || []).forEach(function (b) { if (cueOf(b)) skip(clipS(b.replace(/```\w*/g, "")), "코드", ti, at); });
      sentences(msg).forEach(function (q) {
        var s = q.s;
        if (!s) return;   /* ``` 묶음 자리 — 안의 신호는 위에서 「코드」로 뺐다 */
        var c0 = cueOf(s); if (!c0) return;
        if (q.code) { skip(s, "코드", ti, at); return; }
        if (q.quote) { skip(s, "인용", ti, at); return; }
        if (ROLE.test(s)) { skip(s, "역할 지정", ti, at); return; }
        if (CANCEL.test(s)) { skip(s, "취소", ti, at); return; }
        if (ASK.test(s)) { skip(s, "묻는 말", ti, at); return; }
        var bare = s.replace(QUOTE, "…"), c = cueOf(bare);
        if (!c) { skip(s, "인용", ti, at); return; }
        if (c.cls !== "once" && negated(bare, c)) {
          var once = RX.once.exec(bare);
          if (!once) { skip(s, "부정(" + c.cue + ")", ti, at); return; }
          c = { cls: "once", cue: once[0].trim() };
        }
        var rest = bare.replace(c.cue, "").replace(/[\s.,!~…]+/g, "");
        if (rest.length < 4) return;   /* 「매번요」 같은 맞장구 */
        var sig = tokens(s);
        put({ id: "fb-" + hid(wk + "|" + norm(s)), wk: wk, ti: ti, at: at, text: s, msg: msg, cls: c.cls, cue: c.cue, sig: sig, n: 1 });
      });
    });
    cands.forEach(function (c) { c.suggest = suggest(c, o); });
    return { cands: cands, skipped: skipped };
  }
  function clipS(s) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > 80 ? s.slice(0, 79) + "…" : s; }
  /* 추천 범위 — 보여 주기만(고른 값은 늘 「이번 건」에서 시작) */
  function suggest(c, o) {
    o = o || {};
    if (c.cls === "once") return "once";
    if (c.cls === "auto") return "auto";
    if (c.cls === "project") return o.proj ? "project" : "once";
    return o.proj ? "project" : (o.skills && o.skills.length ? "skill" : "once");
  }

  /* ---------- 이 기기 색인 — 문장은 남기지 않고 일 번호 · 프로젝트 · 전문방 · 신호 · 낱말 묶음 · 시각만 ----------
     idx = { v: 1, items: { id: { id, wk, doc, proj, kind, cls, cue, sig, at, n, seen, old? } } }
     같은 문서를 다시 보면 — 그 대화의 시각 범위 안인데 이번에 없는 것은 지워진(삭제 · 취소 · 고침) 것으로 빼고,
     범위보다 오래된 것은 지난 대화로 넘어갔거나 60마디 밖으로 밀린 것이라 남긴다(old). */
  var KEEP_DAYS = 56, KEEP_MAX = 400;
  function emptyIdx() { return { v: 1, items: {} }; }
  function okIdx(x) { return x && x.v === 1 && x.items && typeof x.items === "object" ? x : emptyIdx(); }
  function ms(at) { var t = Date.parse(at || ""); return isNaN(t) ? 0 : t; }
  function merge(idx, doc, meta, cands, turns, now) {
    idx = okIdx(idx); meta = meta || {}; now = now || Date.now();
    var wk = String(meta.wk || ""); if (!doc || !wk) return idx;
    var T = (Array.isArray(turns) ? turns : []).map(function (x) { return ms(x && x.at); }).filter(Boolean), lo = T.length ? Math.min.apply(null, T) : 0;
    var keep = {}; (cands || []).forEach(function (c) { if (c.cls !== "once") keep[c.id] = c; });
    Object.keys(idx.items).forEach(function (id) {
      var it = idx.items[id]; if (!it || it.doc !== doc) return;
      if (it.wk !== wk) { delete idx.items[id]; return; }   /* 같은 문서가 다른 일 번호로 — 일이 옮겨졌으면 옛 줄은 버린다(섞지 않음) */
      if (keep[id]) return;
      if (lo && ms(it.at) && ms(it.at) < lo) { it.old = 1; return; }
      delete idx.items[id];
    });
    Object.keys(keep).forEach(function (id) {
      var c = keep[id], p = idx.items[id];
      idx.items[id] = { id: id, wk: wk, doc: doc, proj: String(meta.proj || ""), kind: String(meta.kind || ""), cls: c.cls, cue: String(c.cue || "").slice(0, 24), sig: (c.sig || []).slice(0, 6), at: c.at, n: c.n || 1, seen: now, first: p && p.first ? p.first : now };
    });
    return prune(idx, now);
  }
  function prune(idx, now) {
    idx = okIdx(idx); now = now || Date.now();
    var L = Object.keys(idx.items).map(function (k) { return idx.items[k]; }).filter(function (it) { return it && it.wk && (now - (ms(it.at) || it.seen || 0)) < KEEP_DAYS * 864e5; });
    L.sort(function (a, b) { return (ms(b.at) || b.seen) - (ms(a.at) || a.seen); });
    var o = {}; L.slice(0, KEEP_MAX).forEach(function (it) { o[it.id] = it; }); idx.items = o; return idx;
  }

  /* ---------- 주간 — 서로 다른 일에서 되풀이된 기준 묶음 ----------
     o: { now, days(7), skip(id) 뺀 것, info(wk) → { title, proj, kind, skills[], gone } | null, skillsOf(kind) }
     묶음 = { id, sig 공통 낱말, items, works [{ wk, proj, title, kind, at, cue, ids }], projs, first, last, kind: skill|auto|new, skills, scope: project|common } */
  function weekItems(idx, o) {
    o = o || {}; idx = okIdx(idx);
    var now = o.now || Date.now(), from = now - (o.days || 7) * 864e5;
    return Object.keys(idx.items).map(function (k) { return idx.items[k]; }).filter(function (it) {
      if (!it || !it.wk || !Array.isArray(it.sig) || it.cls === "once") return false;
      var t = ms(it.at), choice = o.scope && o.scope(it.id);
      if (t < from || t > now + 6e4 || choice === "once" || (o.skip && o.skip(it.id))) return false;
      // 묶기 전에 제외해야 옛 프로젝트의 낱말·예약 신호도 남지 않는다.
      var info = o.info && o.info(it.wk);
      if (o.knownOnly && (!info || info.gone)) return false;
      return !info || info.proj == null || nfc(info.proj) === nfc(it.proj);
    });
  }
  function weekly(idx, o) {
    o = o || {};
    var L = weekItems(idx, o);
    function local(it) {
      var choice = o.scope && o.scope(it.id);
      return choice ? choice === "project" : it.cls === "project";
    }
    L.sort(function (a, b) { return ms(a.at) - ms(b.at); });
    var G = [];
    L.forEach(function (it) {
      var g = null; for (var i = 0; i < G.length && !g; i++) {
        var group = G[i];
        if (group.items.some(function (x) { return (local(it) || local(x)) && (!x.proj || nfc(x.proj) !== nfc(it.proj)); })) continue;
        if (group.items.some(function (x) { return similar(x.sig, it.sig); })) g = group;
      }
      if (!g) G.push(g = { items: [] }); g.items.push(it);
    });
    return G.map(function (g) {
      var W = {}, order = [];
      g.items.forEach(function (it) {
        var key = it.wk + "\u0001" + it.proj;   /* 일 번호 + 프로젝트 — 같은 번호가 다른 프로젝트로 적혀 있으면 따로 */
        if (!W[key]) { var inf = (o.info && o.info(it.wk)) || null; W[key] = { wk: it.wk, proj: it.proj, title: inf ? inf.title : "", kind: (inf && inf.kind) || it.kind, gone: !inf || !!inf.gone, mismatch: !!(inf && inf.proj != null && nfc(inf.proj) !== nfc(it.proj)), at: it.at, cue: it.cue, ids: [] }; order.push(key); }
        var w = W[key]; w.ids.push(it.id); if (ms(it.at) > ms(w.at)) { w.at = it.at; w.cue = it.cue; }
      });
      var works = order.map(function (k) { return W[k]; }).filter(function (w) { return !w.mismatch; });
      var wks = {}; works.forEach(function (w) { wks[w.wk] = 1; });
      if (Object.keys(wks).length < 2) return null;
      var cnt = {}; g.items.forEach(function (it) { (it.sig || []).forEach(function (t) { cnt[t] = (cnt[t] || 0) + 1; }); });
      var sig = Object.keys(cnt).filter(function (t) { return cnt[t] >= 2; }).sort(function (a, b) { return cnt[b] - cnt[a]; }).slice(0, 4);
      var projs = []; works.forEach(function (w) { if (projs.indexOf(w.proj) < 0) projs.push(w.proj); });
      var skillSets = works.map(function (w) { return (o.skillsOf && o.skillsOf(w.kind)) || []; }), common = skillSets.length ? skillSets.reduce(function (a, b) { return a.filter(function (x) { return b.indexOf(x) >= 0; }); }) : [];
      var anyAuto = g.items.some(function (it) { var choice = o.scope && o.scope(it.id); return choice ? choice === "auto" : it.cls === "auto"; });
      var times = g.items.map(function (it) { return ms(it.at); });
      return { id: "fg-" + hid(works.map(function (w) { return w.wk; }).sort().join(",") + "|" + sig.join(",")), sig: sig, items: g.items, works: works, projs: projs,
        first: new Date(Math.min.apply(null, times)).toISOString(), last: new Date(Math.max.apply(null, times)).toISOString(),
        kind: anyAuto ? "auto" : common.length ? "skill" : "new", skills: common, scope: projs.length === 1 && projs[0] ? "project" : "common" };
    }).filter(Boolean).sort(function (a, b) { return b.works.length - a.works.length || ms(b.last) - ms(a.last); });
  }

  /* ---------- 제안 글 — /log 가 확인을 묻는 모양. 내 말은 그대로 · 적용 · 완료로 적지 않는다 ---------- */
  function when(at) { var d = new Date(ms(at)); if (!ms(at)) return "시각 모름"; var p = function (n) { return (n < 10 ? "0" : "") + n; }; return (d.getMonth() + 1) + "/" + d.getDate() + " " + p(d.getHours()) + ":" + p(d.getMinutes()); }
  function day(at) { var d = new Date(ms(at)); return ms(at) ? (d.getMonth() + 1) + "/" + d.getDate() : "?"; }
  function scopeLine(scope, o) {
    if (scope === "project") return "프로젝트 한정 — " + (o.proj || "(프로젝트 없음 — 확인 필요)");
    if (scope === "skill") return "공통 스킬 — " + (o.skills && o.skills.length ? o.skills.join(" · ") : (o.kindLabel || "전문방") + " 일 전체(정해진 스킬 없음 — 어디에 둘지 확인)");
    if (scope === "auto") return "자동화 검토 — 예약은 만들지 않고 언제 · 무엇을 · 누가 확인할지만 정리";
    return "이번 건만 — 이 일 하나(다른 일 · 전체 규칙은 바꾸지 않음)";
  }
  function recheck(scope, o) {
    if (scope === "skill") return o.skills && o.skills.length ? "기존 스킬 「" + o.skills.join(" · ") + "」를 최근 이 전문방 일 자료 하나로 다시 돌려 이 기준이 지켜지는지 확인" : "같은 전문방의 기존 스킬 · 체크리스트에 이미 같은 기준이 있는지 먼저 대조";
    if (scope === "project") return "이 프로젝트의 다음 일 하나에 적용해 보고 결과를 이 대화에 남겨 비교";
    if (scope === "auto") return "주기 · 시각을 정한 뒤 실제 예약 전에 한 번 손으로 돌려 결과를 확인";
    return "이 일의 다음 결과에서 반영됐는지만 확인";
  }
  function draft(c, o) {
    o = o || {}; var scope = SCOPE_OF[o.scope] ? o.scope : "once";
    return ["/log 제안 — 다음에도 적용할 기준 (" + MARK + " · 아직 적용 안 됨)",
      "- 일: " + (c.wk || o.wk || "") + " · " + (o.proj || "프로젝트 없음") + (o.title ? " · " + o.title : ""),
      "- 범위: " + scopeLine(scope, o),
      "- 내 말 그대로: 「" + String(c.text || "") + "」",
      "- 근거: " + when(c.at) + " 이 일 대화의 내 말" + (c.n > 1 ? " · 같은 말 " + c.n + "번" : "") + " · 신호 「" + (c.cue || "") + "」",
      "- 재검증: " + recheck(scope, o),
      "- 확인 전에는 노트 · 스킬 · 예약을 만들거나 고치지 말고, 반영할 자리 후보만 보여 줘."].join("\n");
  }
  function weekDraft(g, o) {
    o = o || {};
    var head = g.kind === "auto" ? "신규 자동화 검토" : g.kind === "skill" ? "기존 스킬 개선 검토 — " + g.skills.join(" · ") : "공통 기준 · 새 스킬 후보 검토";
    return ["/log 제안 — 여러 일에서 되풀이된 기준 (" + MARK + " · 주간 · 아직 적용 안 됨)",
      "- 제안: " + head,
      "- 범위 후보: " + (g.scope === "project" ? "프로젝트 한정 — " + g.projs[0] : "여러 프로젝트 공통 — " + g.projs.map(function (p) { return p || "프로젝트 없음"; }).join(" · ")),
      "- 겹친 말: " + (g.sig.join(" · ") || "(낱말 묶음)"),
      "- 근거(" + day(g.first) + "~" + day(g.last) + "):"].concat(g.works.map(function (w) {
        return "  · " + w.wk + " · " + (w.proj || "프로젝트 없음") + (w.title ? " · " + w.title : "") + " · " + day(w.at) + " · 신호 「" + w.cue + "」";
      })).concat([
      "- 재검증: " + (g.kind === "skill" ? "기존 스킬 「" + g.skills.join(" · ") + "」를 이번 주 새 자료(위 일들의 최근 결과)로 다시 돌려 기준이 빠지는지 확인" : g.kind === "auto" ? "예약을 만들기 전에 한 주 손으로 돌려 보고 결과를 비교" : "기존 스킬 · 체크리스트에 같은 기준이 있는지 먼저 대조하고, 없을 때만 새 스킬 후보로"),
      "- 원래 말은 각 일의 대화(업무 대화 #work/talk/id/<일 번호>)에서 확인. 확인 전에는 스킬 · 예약 · 노트를 만들거나 고치지 말아 줘."]).join("\n");
  }

  var api = { turnSkip: turnSkip, MARK: MARK, CLS: CLS, SCOPES: SCOPES, SCOPE_OF: SCOPE_OF, detect: detect, sentences: sentences, cueOf: cueOf, tokens: tokens, similar: similar, hid: hid, norm: norm,
    merge: merge, prune: prune, emptyIdx: emptyIdx, okIdx: okIdx, weekItems: weekItems, weekly: weekly, draft: draft, weekDraft: weekDraft, scopeLine: scopeLine, when: when, day: day, suggest: suggest };
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FB = api;
})(typeof window !== "undefined" ? window : this);
