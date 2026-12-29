/* 🧭 실습 → 일로 — 배우며 진행하는 대화(광고 실습 과 · 강의 실습 칸)에서 나온 것을 세 갈래로 가른다
   (2026-12-29 — 실습 대화를 배우기에서 끝내지 않고 새 일 · 반복할 업무 방식을 만드는 대화로).
     📘 지금 배우는 내용 — 이 과에서 배우는 것(교과서 · 완료 기준 · 대화의 핵심 줄). 읽기만.
     ✅ 한 번 할 일 — 끝나면 끝나는 일. 결과물 · 완료 기준 · 언제 · 누가를 채운 뒤 기존 일과 잇거나(그 일의 원래 방으로) /log 제안을 대화 칸에 넣는다.
     🔁 반복할 업무 방식 — 매번 같은 순서로 도는 일. 언제 시작(입력) · 순서 · 결과 · 사람 확인 · 검수 · 기존 스킬 대조를 채워 /log 제안(카드 · 지침 후보)까지만.
   후보는 ① 대화 줄에서 자동으로(할 일: · 매번: · 머리 아래 목록 · 내 말의 「~할 때마다 ~하자」 「매주 ~해야겠다」 같은 보통 말투) ② 자동이 놓친 것은
   「✍ 대화에서 직접 고르기」로 실제 문장을 골라 지정. 어느 쪽이든 근거(누가 · 언제 · 원문)를 같이 보인다(AI 를 부르지 않음).
   지킬 것: 승인 전에는 「만듦 · 완료」로 적지 않는다 — 상태는 후보 · 고침 · 이을 일 고름 · /log 제안 넣음(확정 전)뿐.
   고친 글 · 설계 칸 · 직접 고른 문장 · 뺀 후보 · 고른 일은 이 기기에만(localStorage) — 대화 · 체크 · 복습 · 승인 기록은 건드리지 않는다. 태스크를 만들거나 저장하지 않는다.
   대화 칸에 넣을 때는 쓰던 글 뒤에 붙이고(덮지 않음) 같은 제안이 이미 있으면 다시 붙이지 않는다(work-talk.js fill append) · 빈 글 · 연타는 막는다.
   기존 일과 잇기: 같은 일 두 줄(광고 과 = 작업실 태스크) · 자기 자신은 빼고, 보류 · 끝인 일은 고를 수 있어도 다시 열지 않는다. 같은 앱 다른 과로 가면 「↩ 원래 과로」가 뜬다.
   순수 계산(extract · sentences · linkList)은 node 시험에서도(require). 화면(panel · nudge)은 앱이 cfg 로 부른다 — 광고 실습(ad-talk.js) · 강의 실습(course-talk.js). */
(function (root) {
  var TH = root.TALKHUB || ((typeof module === "object" && module.exports && typeof require === "function") ? require("./talk-hub.js") : null);
  function nfc(s) { s = String(s == null ? "" : s); return s.normalize ? s.normalize("NFC") : s; }
  function norm(s) { return nfc(s).replace(/\s+/g, " ").trim(); }
  function hash(s) { var h = 5381; s = norm(s); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  var HEAD = /^(?:#{1,6}\s+(.+?)|\*\*([^*]+?)\*\*)\s*[:：]?\s*$/;   /* 「## 머리」 또는 줄 전체가 굵은 「**머리**」만 — 굵게 시작하는 보통 문장은 머리가 아님 */
  var H_DO = /(실제\s*할\s*일|직접\s*할\s*(?:일|것)|해야\s*할\s*일|다음\s*할\s*일|할\s*일|실행할\s*것|해\s*볼\s*것)/;
  var H_WAY = /(반복|업무\s*방식|일하는\s*방식|순서|체크리스트|루틴|매번|규칙|템플릿)/;
  var H_LEARN = /(핵심|요점|배운\s*(?:것|점)|개념|정리|한\s*줄\s*요약|오늘\s*배운)/;
  var L_DO = /^(?:\[\s\]\s*|(?:실제\s*할\s*일|직접\s*할\s*(?:일|것)|해야\s*할\s*일|다음\s*할\s*일|할\s*일|직접|TODO)\s*[:：]\s*)/i;
  var L_WAY = /^(?:(?:매번|반복|업무\s*방식|순서|체크리스트|루틴|규칙)\s*[:：]\s*)/;
  var L_WAY_IN = /(매번|할\s*때마다|매주|매일|반복해서|반복\s*업무|업무\s*방식으로|체크리스트로)/;
  var L_LEARN = /^(?:(?:핵심|요점|배운\s*것|개념|한\s*줄\s*요약)\s*[:：]\s*)/;
  /* 내 말의 보통 말투 — 「문의가 들어올 때마다 계약 결과를 남기자」(반복) · 「이거 매주 확인해야겠다」(반복) · 「광고 문구를 내일 바꿔야겠다」(할 일) */
  var U_WAY = /(때마다|매번|매주|매일|매달|매월|주마다|달마다|날마다|정기적으로|반복해서|늘\s+\S+\s*(?:하자|해야))/;
  var U_DO = /(야겠|야\s*(?:해|돼|되|지|함|할)|(?:자|자요|할게|할게요|볼게|볼게요|야지)\s*[.!~]*$)/;
  var U_ASK = /[?？]\s*$|(?:까요|나요|ㄹ까|할까|인가요|뭐야|어때)\s*[.!]?\s*$/;   /* 묻는 말은 후보가 아님 */
  var U_ACK = /^(?:좋아|좋습니다|넵|그래|알겠|오케이|그렇게\s|그럼\s+그렇게|(?:네|응|ok)(?=[\s.,!~]|$))/i;   /* 맞장구 · 대답은 후보가 아님 */
  var SKIP_FENCE = /^```/;
  function clean(line) { return norm(String(line).replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").replace(/\*\*/g, "").replace(/`/g, "")); }
  /* 한 줄 → 문장들(마침표 · 느낌표 · 물음표 뒤 띄어쓰기에서) */
  function splitSent(line) { return String(line).replace(/([.!?。！？])\s+/g, "$1\u0000").split("\u0000").map(function (x) { return x.trim(); }).filter(Boolean); }
  /* 대화 → { learn, do, way } — 각 줄 { id, kind, text, quote, at, role, idx } · 최근 것부터 · 갈래마다 최대 max(기본 8) */
  function extract(turns, opt) {
    opt = opt || {}; var max = opt.max || 8, out = { learn: [], do: [], way: [] }, seen = {};
    function put(kind, text, line, u, role, idx) {
      text = clean(text).replace(/[.。]+$/, "");
      if (text.length < 4 || text.length > 160) return;
      var k = kind + ":" + norm(text).toLowerCase(); if (seen[k]) return; seen[k] = true;
      out[kind].push({ id: kind[0] + hash(text), kind: kind, text: text, quote: clean(line).slice(0, 160), at: u.at || "", role: role, idx: idx });
    }
    (turns || []).forEach(function (u, idx) {
      if (!u || !u.content || u.wait || u.err) return;
      var role = u.role === "user" ? "user" : "assistant", sec = "", secN = 0, fence = false;
      String(u.content).split(/\r?\n/).forEach(function (raw) {
        var line = String(raw).trim();
        if (SKIP_FENCE.test(line)) { fence = !fence; return; }   /* 승인 · 확인 문제 · 보고 블록 · 코드 안은 후보가 아니다 */
        if (fence || !line) return;
        var hm = HEAD.exec(line);
        if (hm) { var h = hm[1] || hm[2]; sec = H_DO.test(h) ? "do" : H_WAY.test(h) ? "way" : H_LEARN.test(h) ? "learn" : ""; secN = 0; return; }
        var bullet = /^\s*(?:[-*•]|\d+[.)])\s+/.test(raw) || /^\[\s\]/.test(line), body = line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ""), kind = "";
        if (bullet) secN++; else if (secN) sec = "";   /* 목록이 시작된 뒤 나온 보통 문장은 그 갈래의 끝(머리 바로 아래 안내 문장은 괜찮음) */
        if (/^\[\s\]/.test(body) || L_DO.test(body)) kind = "do";
        else if (L_WAY.test(body)) kind = "way";
        else if (L_LEARN.test(body)) kind = role === "assistant" ? "learn" : "";
        else if (sec && bullet) kind = sec === "learn" && role !== "assistant" ? "" : sec;
        else if (role === "assistant" && bullet && L_WAY_IN.test(body)) kind = "way";
        if (kind) { put(kind, body.replace(/^\[\s\]\s*/, "").replace(L_DO, "").replace(L_WAY, "").replace(L_LEARN, ""), line, u, role, idx); return; }
        if (role !== "user") return;
        /* 내 말 — 문장마다 반복 말투가 먼저, 아니면 할 일 말투. 묻는 말은 빼고 */
        splitSent(body).forEach(function (sx) {
          if (U_ASK.test(sx) || U_ACK.test(sx)) return;
          if (U_WAY.test(sx) && U_DO.test(sx)) put("way", sx, sx, u, role, idx);
          else if (U_WAY.test(sx) && /(확인|남기|보|챙기|정리|올리|보내|기록|적|체크)/.test(sx)) put("way", sx, sx, u, role, idx);
          else if (U_DO.test(sx)) put("do", sx, sx, u, role, idx);
        });
      });
    });
    ["learn", "do", "way"].forEach(function (k) { out[k] = out[k].reverse().slice(0, max); });
    return out;
  }
  /* 대화 → 고를 수 있는 실제 문장(최근 것부터 · 코드 · 승인 · 문제 블록 밖) — 「✍ 대화에서 직접 고르기」 */
  function sentences(turns, max) {
    var out = [], seen = {};
    (turns || []).forEach(function (u, idx) {
      if (!u || !u.content || u.wait || u.err) return;
      var role = u.role === "user" ? "user" : "assistant", fence = false;
      String(u.content).split(/\r?\n/).forEach(function (raw) {
        var line = String(raw).trim();
        if (SKIP_FENCE.test(line)) { fence = !fence; return; }
        if (fence || !line || HEAD.test(line) || /^\|/.test(line)) return;
        splitSent(clean(line)).forEach(function (sx) {
          sx = clean(sx); if (sx.length < 6 || sx.length > 160) return;
          var k = norm(sx).toLowerCase(); if (seen[k]) return; seen[k] = 1;
          out.push({ sid: "s" + hash(sx), text: sx, role: role, at: u.at || "", idx: idx });
        });
      });
    });
    return out.reverse().slice(0, max || 40);
  }

  /* ---------- 기존 일 목록 — 같은 일 두 줄 · 자기 자신 빼기 ----------
     L: [{ name, proj, href, here, st, same?(같은 일을 가리키는 다른 열쇠 — 예: 작업실 태스크가 이어 둔 광고 과 id), self? }] → 같은 href · 같은 이름+프로젝트는 하나, self 는 뺌 */
  function linkList(L, selfKeys) {
    var self = {}, out = [], by = {};
    (selfKeys || []).forEach(function (k) { if (k) self[norm(k).toLowerCase()] = 1; });
    (L || []).forEach(function (x) {
      if (!x || !x.name) return;
      var keys = [x.href, x.same, x.name].filter(Boolean).map(function (k) { return norm(k).toLowerCase(); });
      if (x.self || keys.some(function (k) { return self[k]; })) return;
      var dk = [x.href ? "h:" + norm(x.href) : "", "n:" + norm(x.name).toLowerCase() + "\u0001" + norm(x.proj || "").toLowerCase(), x.same ? "s:" + norm(x.same).toLowerCase() : ""].filter(Boolean);
      if (dk.some(function (k) { return by[k]; })) return;
      dk.forEach(function (k) { by[k] = 1; }); out.push(x);
    });
    return out;
  }
  function stKind(st) { st = String(st || ""); return /완료|끝|done/i.test(st) ? "done" : /보류|넘김|hold/i.test(st) ? "hold" : ""; }

  /* ---------- 이 기기 기억 — 고친 글 · 설계 칸 · 직접 고른 문장 · 뺀 후보 · 고른 일 · /log 넣음 (localStorage, 실패해도 화면은 그대로) ---------- */
  function memGet(scope) { try { var v = JSON.parse(localStorage.getItem("pwk:" + scope) || "{}"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } }
  function memSet(scope, v) { try { localStorage.setItem("pwk:" + scope, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function when(at) { var t = Date.parse(at || ""); if (!t) return ""; var d = new Date(t + 9 * 3600000); return (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + " " + String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0"); }

  /* ---------- 설계 칸 — 한 번 할 일과 반복할 방식은 채울 것이 다르다 ---------- */
  var PLAN = {
    do: [["out", "결과물 · 완료 기준", "예: 문의 기록표 칸 5개를 정한 표 한 장"], ["when", "언제까지", "예: 이번 주 금요일"], ["who", "누가", "예: 내가 · Brainy 초안 → 내가 확인"]],
    way: [["in", "언제 시작 · 입력", "예: 문의가 들어올 때 · 문의 글과 상담 메모"], ["steps", "순서", "예: 1 기록표에 적기 → 2 계약 여부 → 3 결과 칸"], ["out", "결과 · 남길 곳", "예: 기록표 한 줄"],
      ["who", "사람 확인", "예: 고객에게 보내기 전에 내가 봄"], ["check", "검수", "예: 매주 월요일 빠진 칸 대조"], ["skill", "기존 스킬 대조", "같은 일을 하는 스킬이 있으면 새로 만들지 않고 그것에"]]
  };
  /* 💡 제안 — 실제 글 · 분류표에서만(지어내지 않음): 반복 말투의 시작 조건 · 주기, 전문방의 스킬 · 지킬 선 */
  function suggest(kind, text) {
    var f = {}, inf = TH ? TH.kindInfo(TH.kindOf({ title: text }).id) : null;
    if (kind === "way") {
      var m = /^(.*?(?:때마다|할\s*때))/.exec(text); if (m) f.in = m[1].replace(/\s*(?:이거|그거)\s*/g, " ").trim();
      var p = /(매번|매주|매일|매달|매월|주마다|달마다|날마다)/.exec(text); if (p) f.in = (f.in ? f.in + " · " : "") + "주기 " + p[1];
      if (inf && inf.skills.length) f.skill = inf.skills.join(" · ") + " (" + inf.label + " 방 스킬 — 같은 일을 하면 거기에)";
      if (inf && inf.gate) f.who = inf.gate;
    } else if (inf && inf.gate) f.who = inf.gate;
    return f;
  }
  function planLines(kind, f) { return (PLAN[kind] || []).filter(function (p) { return String((f || {})[p[0]] || "").trim(); }).map(function (p) { return p[1] + ": " + String(f[p[0]]).trim(); }); }

  /* ---------- 화면 ----------
     cfg = { scope: "ad:C3", place: "광고 실습 C3 과 이름", proj, learnHead: html(지금 배우는 내용 머리 — 과 이름 · 완료 기준),
             turns: () => 대화 줄, tasks: () => Promise<[{ name, proj, href, here, st, same }]>(이을 수 있는 기존 일), self: [자기 자신 열쇠(과 id · 이름 · 주소)],
             back: 이 과 주소(#book/C3 — 다른 과로 갔다 돌아올 때), fill: text => 이 과 대화 칸 쓰던 글 뒤에 붙이기(보내지 않음), toast, repaint } */
  var CFG = {}, PICK = {}, Q = {}, LOGAT = {};
  function stateOf(m, c) { var L = (m.l || {})[c.id]; return L ? "이을 일 고름 · 저장 안 함" : (m.g || {})[c.id] ? "/log 제안 넣음 · 확정 전" : (m.e || {})[c.id] != null || (m.f || {})[c.id] ? "고침" : "후보"; }
  function linkHref(h) { return /^(#book\/|#cell\/|\.\.\/home\/#work\/pw\/t\/)/.test(String(h || "")) ? String(h) : ""; }
  function candHtml(scope, c, m) {
    var tx = (m.e || {})[c.id] != null ? m.e[c.id] : c.text, L = (m.l || {})[c.id], pick = PICK[scope] === c.id, f = (m.f || {})[c.id] || {}, fn = planLines(c.kind, f).length;
    var src = (c.pin ? "직접 고름 · " : "") + (c.role === "user" ? "내 말" : "Brainy 답") + (c.at ? " " + when(c.at) : "");
    var lh = L && linkHref(L.h), ext = lh && lh.indexOf("../") === 0, sk = L && stKind(L.st);
    return '<li class="pwk-c" data-pwk-c="' + esc(c.id) + '"><div class="pwk-ch"><span class="pwk-st">' + esc(stateOf(m, c)) + '</span><button type="button" class="pwk-x" data-pwk="drop" data-c="' + esc(c.id) + '" aria-label="이 후보 빼기">빼기</button></div>' +
      '<textarea rows="2" data-pwk-edit="' + esc(c.id) + '" aria-label="후보 글 고치기">' + esc(tx) + "</textarea>" +
      '<p class="small muted pwk-ev">근거 · ' + esc(src) + " 「" + esc(c.quote) + "」</p>" +
      '<details class="pwk-plan"><summary>' + (c.kind === "way" ? "🔁 반복 설계 채우기" : "✅ 할 일 정하기") + (fn ? " · " + fn + "칸 채움" : "") + "</summary>" +
        '<div class="pwk-pf">' + PLAN[c.kind].map(function (p) { return '<label class="small">' + esc(p[1]) + '<input type="text" data-pwk-f="' + esc(c.id) + '" data-k="' + p[0] + '" value="' + esc(f[p[0]] || "") + '" placeholder="' + esc(p[2]) + '" autocomplete="off"></label>'; }).join("") + "</div>" +
        '<p class="small"><button type="button" class="btn quiet" data-pwk="hint" data-c="' + esc(c.id) + '">💡 빈 칸에 제안 넣기</button> <span class="muted">대화 글 · 분류표에서만 — 고쳐 써요</span></p></details>' +
      (L ? '<p class="small pwk-ln">이을 일: <b>' + esc(L.n) + "</b>" + (L.st ? ' <span class="pill">' + esc(L.st) + "</span>" : "") +
        (sk ? ' <span class="muted">' + (sk === "done" ? "끝난 일" : "보류 · 넘긴 일") + " — 여기서 다시 열지 않아요. 다시 시작은 그 일에서 직접 정해요</span>" : "") +
        (lh ? ' <a class="btn" href="' + esc(lh) + '"' + (ext ? ' target="_blank" rel="noopener"' : ' data-pwk-back="' + esc(scope) + '"') + ">그 일의 방으로 →" + (ext ? " (새 탭)" : "") + "</a>" : "") + '  <button type="button" class="btn quiet" data-pwk="unlink" data-c="' + esc(c.id) + '">고르기 풀기</button></p>' : "") +
      '<div class="pwk-acts"><button type="button" class="btn" data-pwk="pick" data-c="' + esc(c.id) + '" aria-expanded="' + pick + '">🔗 기존 일과 잇기</button><button type="button" class="btn" data-pwk="log" data-c="' + esc(c.id) + '">📋 /log 제안 → 대화 칸</button></div>' +
      (pick ? pickHtml(scope, c) : "") + "</li>";
  }
  function pickHtml(scope, c) {
    var P = Q[scope] || {}, list = P.list, q = P.q || "";
    var body = !list ? '<p class="small muted" role="status">' + (P.err ? esc(P.err) : "일 목록을 읽는 중…") + "</p>" : (function () {
      var ws = norm(q).toLowerCase().split(" ").filter(Boolean), L = list.filter(function (x) { var h = norm(x.name + " " + (x.proj || "")).toLowerCase(); return ws.every(function (w) { return h.indexOf(w) >= 0; }); }).slice(0, 12);
      return L.length ? '<ul class="pwk-pl">' + L.map(function (x) { var sk = stKind(x.st); return '<li><button type="button" class="btn quiet" data-pwk="choose" data-c="' + esc(c.id) + '" data-i="' + list.indexOf(x) + '">' + esc(x.name) + (x.proj ? ' <span class="small muted">· ' + esc(x.proj) + "</span>" : "") + (x.here ? ' <span class="small muted">· 이 앱</span>' : "") + (x.st ? ' <span class="small' + (sk ? " pwk-old" : " muted") + '">· ' + esc(x.st) + (sk ? " (다시 열지 않음)" : "") + "</span>" : "") + "</button></li>"; }).join("") + "</ul>"
        : '<p class="small muted">맞는 일이 없어요 — 같은 일이 없으면 /log 제안으로 새 일을 물어요.</p>';
    })();
    return '<div class="pwk-pick"><input type="search" data-pwk-q="' + esc(c.id) + '" value="' + esc(q) + '" placeholder="기존 일 찾기" aria-label="이을 기존 일 찾기" autocomplete="off"><p class="small muted">이름이 비슷하다고 같은 일이 아니에요 — 프로젝트까지 보고 골라요. 이 과 자신과 같은 일을 가리키는 두 번째 줄은 뺐어요. 고르기만으론 아무것도 저장하지 않아요.</p><div class="pwk-pr">' + body + "</div></div>";
  }
  function secHtml(scope, kind, head, sub, L, m) {
    var keep = L.filter(function (c) { return !(m.x || {})[c.id]; }), gone = L.length - keep.length;
    return '<section class="pwk-sec pwk-' + kind + '"><h4>' + head + ' <span class="pill">' + keep.length + "</span></h4><p class=\"small muted\">" + sub + "</p>" +
      (keep.length ? '<ul class="pwk-list">' + keep.map(function (c) { return candHtml(scope, c, m); }).join("") + "</ul>" : '<p class="small muted">이 대화에서 아직 없어요 — 아래 「✍ 대화에서 직접 고르기」로 문장을 고르거나, Brainy에게 「할 일 · 반복할 방식을 「할 일:」 「매번:」 줄로 정리해 줘」라고 물어보면 여기에 떠요.</p>') +
      (gone ? '<p class="small"><button type="button" class="btn quiet" data-pwk="undrop" data-k="' + kind + '">뺀 후보 ' + gone + "개 되돌리기</button></p>" : "") + "</section>";
  }
  /* 자동 후보 + 직접 고른 문장(m.p) — 같은 글이면 하나 */
  function cands(cfg, m) {
    var X = extract(cfg.turns ? cfg.turns() : []);
    Object.keys(m.p || {}).forEach(function (id) {
      var p = m.p[id]; if (!p || !X[p.kind]) return;
      if (X[p.kind].some(function (c) { return norm(c.text).toLowerCase() === norm(p.text).toLowerCase(); })) return;
      X[p.kind].unshift({ id: id, kind: p.kind, text: p.text, quote: p.text, at: p.at || "", role: p.role || "user", pin: true });
    });
    return X;
  }
  function pinHtml(cfg, m) {
    var S = sentences(cfg.turns ? cfg.turns() : [], 40), pq = norm((Q[cfg.scope] || {}).pq || "").toLowerCase(), picked = {};
    Object.keys(m.p || {}).forEach(function (id) { var p = m.p[id]; if (p) picked[norm(p.text).toLowerCase()] = p.kind; });
    var L = S.filter(function (x) { return !pq || norm(x.text).toLowerCase().indexOf(pq) >= 0; }).slice(0, 15);
    return '<details class="pwk-pin"' + ((Q[cfg.scope] || {}).pinOpen ? " open" : "") + ' data-pwk-pin><summary>✍ 대화에서 직접 고르기 — 자동으로 못 찾은 문장을 할 일 · 반복 방식으로</summary>' +
      '<input type="search" data-pwk-pq value="' + esc((Q[cfg.scope] || {}).pq || "") + '" placeholder="대화 문장 찾기" aria-label="대화 문장 찾기" autocomplete="off">' +
      (L.length ? '<ul class="pwk-sl">' + L.map(function (x) { var k = picked[norm(x.text).toLowerCase()];
        return '<li><p class="small">' + esc(x.text) + ' <span class="muted">· ' + (x.role === "user" ? "내 말" : "Brainy 답") + (x.at ? " " + esc(when(x.at)) : "") + "</span></p>" +
          (k ? '<p class="small muted">' + (k === "do" ? "✅ 할 일" : "🔁 반복 방식") + " 후보로 고름</p>" : '<div class="pwk-acts"><button type="button" class="btn quiet" data-pwk="pin" data-k="do" data-s="' + esc(x.sid) + '">✅ 할 일로</button><button type="button" class="btn quiet" data-pwk="pin" data-k="way" data-s="' + esc(x.sid) + '">🔁 반복 방식으로</button></div>') + "</li>"; }).join("") + "</ul>"
        : '<p class="small muted">' + (S.length ? "맞는 문장이 없어요" : "아직 대화가 없어요") + "</p>") + "</details>";
  }
  var LAST = {};
  function typing(scope) { var a = typeof document !== "undefined" && document.activeElement; return !!(a && a.closest && (a.matches("textarea,input")) && a.closest('[data-pwk-scope="' + scope.replace(/"/g, "") + '"]')); }
  function panel(cfg) {
    CFG[cfg.scope] = cfg;
    if (typing(cfg.scope) && LAST[cfg.scope]) return LAST[cfg.scope];   /* 고치거나 찾는 중엔 앞 그림 그대로 — 다시 그려도 글자 · 커서가 끊기지 않게(칸을 떠나면 다시 그림) */
    return (LAST[cfg.scope] = panelHtml(cfg));
  }
  function backHtml(cfg) {
    var b = null; try { b = JSON.parse(sessionStorage.getItem("pwk:back") || "null"); } catch (e) {}
    return b && b.scope !== cfg.scope && b.href && linkHref(b.href) ? '<p class="small pwk-back"><a class="btn" href="' + esc(b.href) + '" data-pwk-home>↩ 원래 자리 「' + esc(b.label || b.href) + "」로 돌아가기</a></p>" : "";
  }
  function panelHtml(cfg) {
    var m = memGet(cfg.scope), X = cands(cfg, m);
    var learn = X.learn.length ? '<ul class="pwk-learn">' + X.learn.slice(0, 5).map(function (c) { return "<li>" + esc(c.text) + ' <span class="small muted">· ' + esc((c.at ? when(c.at) : "")) + "</span></li>"; }).join("") + "</ul>" : "";
    return '<div class="pwk" data-pwk-scope="' + esc(cfg.scope) + '"><h3 class="pwk-h">🧭 실습 → 일로</h3>' + backHtml(cfg) +
      '<p class="small muted">배우는 것 · 한 번 할 일 · 반복할 방식을 나눠요. 후보는 이 대화의 실제 문장에서만 나오고, 확정 전에는 만들거나 끝냈다고 적지 않아요. 고친 글 · 설계 칸은 이 기기에만 남아요 — 대화 · 체크 · 복습 · 승인 기록은 그대로예요.</p>' +
      '<section class="pwk-sec pwk-now"><h4>📘 지금 배우는 내용</h4>' + (cfg.learnHead || "") + learn + '<button type="button" class="btn" data-wt-tab="chat" data-wt-end>↩ 실습 대화로 돌아가기</button></section>' +
      secHtml(cfg.scope, "do", "✅ 한 번 할 일로 만들기", "끝나면 끝나는 일 — 결과물 · 완료 기준 · 언제 · 누가를 정한 뒤, 기존 일과 잇기(그 일의 원래 방) 또는 /log 제안(확정 전 · 대화 칸에 붙이기만)", X.do, m) +
      secHtml(cfg.scope, "way", "🔁 반복할 업무 방식으로 남기기", "매번 같은 순서로 도는 일 — 언제 시작(입력) · 순서 · 결과 · 사람 확인 · 검수 · 기존 스킬 대조를 설계한 뒤, /log 제안으로 카드 · 지침 후보까지만(실행은 설계 확정 뒤)", X.way, m) +
      pinHtml(cfg, m) + "</div>";
  }
  /* quiet: 남은 완료 기준이 있는 동안은 새 일 후보를 대화 아래에 띄우지 않는다 — 있는 일부터 (2026-12-29). 칸은 진행 맨 아래에 그대로.
     대화 아래 한 줄 — 후보가 있거나 다른 과에서 넘어왔을 때만 · 폰에선 진행 칸으로 */
  function nudge(cfg) {
    CFG[cfg.scope] = cfg;
    var m = memGet(cfg.scope), X = cands(cfg, m), n = function (L) { return L.filter(function (c) { return !(m.x || {})[c.id]; }).length; }, a = n(X.do), b = n(X.way), bk = backHtml(cfg);
    return ((a || b) && !cfg.quiet ? '<p class="pwk-nudge small"><button type="button" class="btn quiet" data-wt-tab="side" data-pwk-go>🧭 이 대화에서 할 일 후보 ' + a + " · 업무 방식 후보 " + b + " — 확인하기</button></p>" : "") + (bk ? '<div class="pwk-nudge">' + bk + "</div>" : "");
  }
  function find(scope, id) { var c = CFG[scope]; if (!c) return null; var X = cands(c, memGet(scope)); return X.do.concat(X.way).filter(function (x) { return x.id === id; })[0] || null; }
  function repaint(cfg) { if (cfg && cfg.repaint) cfg.repaint(); }
  function textOf(scope, c) { var m = memGet(scope); return (m.e || {})[c.id] != null ? m.e[c.id] : c.text; }
  function onClick(e) {
    var bk = e.target.closest && e.target.closest("[data-pwk-back]");
    if (bk) { var sc = bk.getAttribute("data-pwk-back"), cf = CFG[sc]; try { if (cf && cf.back) sessionStorage.setItem("pwk:back", JSON.stringify({ scope: sc, href: cf.back, label: cf.place })); } catch (x) {} return; }
    var hm = e.target.closest && e.target.closest("[data-pwk-home]");
    if (hm) { try { sessionStorage.removeItem("pwk:back"); } catch (x) {} return; }
    var b = e.target.closest && e.target.closest("[data-pwk]"); if (!b) return;
    var box = b.closest("[data-pwk-scope]"); if (!box) return;
    var scope = box.getAttribute("data-pwk-scope"), cfg = CFG[scope], act = b.getAttribute("data-pwk"), id = b.getAttribute("data-c"), m = memGet(scope);
    if (!cfg) return;
    var ae = document.activeElement; if (ae && ae !== b && box.contains(ae) && ae.matches("input,textarea")) ae.blur();   /* 단추를 눌렀으면 쓰던 칸은 끝 — 새 그림으로 */
    if (act === "undrop") { var k = b.getAttribute("data-k"), X = cands(cfg, m); (X[k] || []).forEach(function (c) { if (m.x) delete m.x[c.id]; }); memSet(scope, m); repaint(cfg); return; }
    if (act === "pin") {
      var s = sentences(cfg.turns ? cfg.turns() : [], 200).filter(function (x) { return x.sid === b.getAttribute("data-s"); })[0], kd = b.getAttribute("data-k");
      if (!s || !/^(do|way)$/.test(kd)) return;
      var pid = "p" + kd[0] + hash(s.text); (m.p = m.p || {})[pid] = { kind: kd, text: s.text, at: s.at, role: s.role }; if (m.x) delete m.x[pid]; memSet(scope, m);
      (Q[scope] = Q[scope] || {}).pinOpen = true;
      if (cfg.toast) cfg.toast((kd === "do" ? "✅ 할 일" : "🔁 반복 방식") + " 후보로 골랐어요 — 이 기기에만, 대화는 그대로예요.");
      repaint(cfg); return;
    }
    var c = find(scope, id); if (!c) return;
    if (act === "drop") { (m.x = m.x || {})[id] = 1; memSet(scope, m); if (cfg.toast) cfg.toast("후보를 뺐어요 — 대화는 그대로예요. 「되돌리기」로 다시 볼 수 있어요."); repaint(cfg); return; }
    if (act === "unlink") { if (m.l) delete m.l[id]; memSet(scope, m); repaint(cfg); return; }
    if (act === "hint") {
      var sg = suggest(c.kind, textOf(scope, c)), f = (m.f = m.f || {})[id] = Object.assign({}, (m.f || {})[id] || {}), n = 0;
      Object.keys(sg).forEach(function (k) { if (!String(f[k] || "").trim() && sg[k]) { f[k] = sg[k]; n++; } });
      memSet(scope, m); if (cfg.toast) cfg.toast(n ? "빈 칸 " + n + "개에 제안을 넣었어요 — 고쳐 써요" : "넣을 제안이 없어요 — 직접 채워요");
      repaint(cfg); return;
    }
    if (act === "pick") {
      PICK[scope] = PICK[scope] === id ? "" : id;
      if (PICK[scope] && !(Q[scope] && Q[scope].list) && cfg.tasks) {
        Q[scope] = Object.assign({}, Q[scope] || {}, { q: (Q[scope] || {}).q || "", err: "" });
        Promise.resolve().then(cfg.tasks).then(function (L) { Q[scope].list = linkList(L || [], cfg.self || []); pickNow(scope); }, function () { Q[scope].err = "일 목록을 읽지 못했어요 — 인터넷을 보고 다시 눌러 주세요."; Q[scope].list = null; pickNow(scope); });
      }
      repaint(cfg); return;
    }
    if (act === "choose") {
      var x = ((Q[scope] || {}).list || [])[+b.getAttribute("data-i")]; if (!x) return;
      (m.l = m.l || {})[id] = { n: x.name, h: x.href, st: x.st || "", p: x.proj || "" }; memSet(scope, m); PICK[scope] = "";
      if (cfg.toast) cfg.toast("「" + x.name + "」로 고름 — 저장한 것은 없어요" + (stKind(x.st) ? " · " + x.st + "인 일은 다시 열지 않아요" : "") + ".");
      repaint(cfg); return;
    }
    if (act === "log") {
      var tx = String(textOf(scope, c) || "").trim();
      if (!tx) { if (cfg.toast) cfg.toast("후보 글이 비어 있어요 — 글을 쓰거나 「빼기」를 눌러요."); return; }
      if (Date.now() - (LOGAT[scope + "|" + id] || 0) < 1500) return;   /* 연타 — 한 번만 */
      LOGAT[scope + "|" + id] = Date.now();
      var kd2 = TH ? TH.kindInfo(TH.kindOf({ title: tx }).id).label : "", ln = (m.l || {})[id] || {};
      var d = TH ? TH.logDraft({ text: tx, way: c.kind === "way", proj: cfg.proj || "", kindLabel: kd2, from: cfg.place + " 대화 · " + (c.pin ? "직접 고름 · " : "") + (c.role === "user" ? "내 말" : "Brainy 답") + (c.at ? " " + when(c.at) : "") + " 「" + c.quote + "」",
        link: ln.n ? ln.n + (ln.p ? " · " + ln.p : "") + (stKind(ln.st) ? " — " + ln.st + "인 일: 다시 열지 않음(재개는 확인 뒤)" : "") : "", plan: planLines(c.kind, (m.f || {})[id]) }) : "/log " + tx;
      if (cfg.fill) cfg.fill(d);
      (m.g = m.g || {})[id] = 1; memSet(scope, m);
      if (cfg.toast) cfg.toast("/log 제안을 대화 칸 쓰던 글 뒤에 붙였어요 — 보내기 전에 고칠 수 있고, 보내도 확인 전에는 만들지 않아요.");
      repaint(cfg); return;
    }
  }
  /* 찾기 결과만 다시 — 찾기 칸에 쓰는 중이어도 목록이 도착하면 보이게 */
  function pickNow(scope) {
    var cfg = CFG[scope], id = PICK[scope]; if (!cfg) return;
    if (!typing(scope)) { repaint(cfg); return; }
    var box = document.querySelector('[data-pwk-scope="' + scope.replace(/"/g, "") + '"]'), c = id && find(scope, id), ob = box && box.querySelector(".pwk-pick .pwk-pr");
    if (!c || !ob) return;
    var tmp = document.createElement("div"); tmp.innerHTML = pickHtml(scope, c); var nb = tmp.querySelector(".pwk-pr"); if (nb) ob.replaceWith(nb);
  }
  function onInput(e) {
    var el = e.target; if (!el || !el.closest) return;
    var box = el.closest("[data-pwk-scope]"); if (!box) return;
    var scope = box.getAttribute("data-pwk-scope"), m = memGet(scope);
    if (el.hasAttribute("data-pwk-edit")) { (m.e = m.e || {})[el.getAttribute("data-pwk-edit")] = el.value; memSet(scope, m); return; }   /* 글만 저장 — 다시 그리지 않는다(쓰는 중) */
    if (el.hasAttribute("data-pwk-f")) { var fid = el.getAttribute("data-pwk-f"); ((m.f = m.f || {})[fid] = m.f[fid] || {})[el.getAttribute("data-k")] = el.value; memSet(scope, m); return; }
    if (el.hasAttribute("data-pwk-pq") && !e.isComposing) {
      Q[scope] = Object.assign({}, Q[scope] || {}, { pq: el.value, pinOpen: true });
      var cf = CFG[scope], det = el.closest(".pwk-pin"); if (!cf || !det) return;
      var tmp0 = document.createElement("div"); tmp0.innerHTML = pinHtml(cf, m); var nl = tmp0.querySelector(".pwk-sl") || tmp0.querySelector(".pwk-pin > p"), ol = det.querySelector(".pwk-sl") || det.querySelector(".pwk-pin > p");
      if (nl && ol) ol.replaceWith(nl);   /* 찾기 칸은 그대로 두고 목록만 */
      return;
    }
    if (el.hasAttribute("data-pwk-q") && !e.isComposing) {
      Q[scope] = Object.assign({}, Q[scope] || {}, { q: el.value });
      var pr = el.closest(".pwk-pick"), c = find(scope, el.getAttribute("data-pwk-q"));
      if (pr && c) { var tmp = document.createElement("div"); tmp.innerHTML = pickHtml(scope, c); var nb = tmp.querySelector(".pwk-pr"), ob = pr.querySelector(".pwk-pr"); if (nb && ob) ob.replaceWith(nb); }   /* 찾기 칸은 그대로 두고 결과만 */
    }
  }
  if (typeof document !== "undefined") {
    document.addEventListener("click", onClick);
    document.addEventListener("input", onInput);
    document.addEventListener("toggle", function (e) { var d = e.target; if (d && d.hasAttribute && d.hasAttribute("data-pwk-pin")) { var box = d.closest("[data-pwk-scope]"); if (box) (Q[box.getAttribute("data-pwk-scope")] = Q[box.getAttribute("data-pwk-scope")] || {}).pinOpen = d.open; } }, true);
    document.addEventListener("focusout", function (e) {
      var el = e.target, box = el && el.closest && el.closest("[data-pwk-scope]"); if (!box) return;
      var scope = box.getAttribute("data-pwk-scope");
      setTimeout(function () { if (!typing(scope)) repaint(CFG[scope]); }, 0);
    });
    document.addEventListener("click", function (e) {   /* 대화 아래 「확인하기」 — 진행 칸으로 넘어간 뒤 이 칸까지 내려 준다 */
      var g = e.target.closest && e.target.closest("[data-pwk-go]"); if (!g) return;
      setTimeout(function () { var p = document.querySelector(".pwk"); if (p && p.scrollIntoView) p.scrollIntoView({ block: "start", behavior: "smooth" }); }, 80);
    });
    document.addEventListener("compositionend", function (e) { var el = e.target; if (el && el.hasAttribute && (el.hasAttribute("data-pwk-q") || el.hasAttribute("data-pwk-pq"))) onInput({ target: el, isComposing: false }); });
  }
  var api = { extract: extract, sentences: sentences, linkList: linkList, suggest: suggest, planLines: planLines, panel: panel, nudge: nudge, memGet: memGet };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PWK = api;
})(typeof window !== "undefined" ? window : globalThis);
