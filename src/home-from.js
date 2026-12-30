  /* ---------- 한눈에 세 줄: 끝나면 · 어디서 왔나 · 지금 정할 것 (2026-12-28 동욱 「지금 너무 줄글로 파악하기 힘들어 … 이 태스크가 어디서 왔는지가 직관적으로 바로 보이도록」) ----------
     첫 화면 · 맡긴 업무 카드 · 태스크 맨 위가 같이 쓴다. 자료에 적힌 값만 — 없으면 「확인 안 됨」(지어내지 않음).
     · 끝나면: 다음 태스크 후보 = AI 초안의 그 후보 「완료 기준」 첫 문장 · 태스크 = 노트 완료 기준의 마지막 칸 · 대본 = 찍을 영상 한 편.
     · 어디서: 태스크 노트 「생성」 줄. 「Brainy 제안 · 추천」이 적혀 있으면 AI, 동욱이 만들라고 한 말이 적혀 있으면 나, 그 밖은 누가인지 모름 + 적힌 글 그대로.
       다음 태스크 후보(업무 판 kind project)는 맥 AI 가 낸 것 · 대본은 항목의 from(「주간 자동 초안」이면 AI). */
  var FR = {
    who: function (s) {
      s = String(s || "");
      if (/(Brainy|브레이니|AI|Claude|클로드)\s*(제안|추천)/.test(s)) return "ai";
      return /동욱\s*「[^」]*(만들|만들어|태스크해|태스크로|추가해|넣어)/.test(s) ? "me" : "";
    },
    ok: function (s) { return /동욱\s*(OK|승인)/.test(String(s || "")); },
    made: function (log) {   /* 노트 진행 로그에서 「생성」 줄 하나 */
      var m = null; (log || []).some(function (l) { m = /^\s*\[(\d{4}-\d{2}-\d{2})\]\s*생성\s*\|\s*(.+)$/.exec(String(l)); return !!m; });
      return m ? { date: m[1], text: m[2].trim() } : null;
    },
    say: function (s) { return String(s || "").replace(/^할일\s*[—·-]\s*/, "").replace(/\s*·\s*할일\s*$/, "").trim(); },
    one: function (s) {   /* 첫 문장만 · 앞의 과 번호와 이름(「CH01-01 표 만들기 — 」)은 뺀다 */
      s = String(s || "").replace(/\*\*/g, "").replace(/`/g, "").replace(/^[①-⑳]\s*/, "").replace(/^[A-Z]{2}\d[\w-]*\s[^—]{0,40}—\s*/, "").trim();
      var m = /^.{8,}?[.!?](?=\s|$)/.exec(s); return m ? m[0] : s;
    },
    cand: function (text, q) {   /* AI 초안의 후보 가운데 지금 묻는 것 — 물음 속 「이름」과 같은 제목일 때만 */
      var nm = (/「([^」]+)」/.exec(String(q || "")) || [])[1]; if (!nm) return null;
      var L = String(text || "").split("\n"), on = false, out = { name: nm, res: "" };
      for (var i = 0; i < L.length; i++) {
        var hd = /^\s*(?:#+\s*)?\*\*\s*\d+[.)]\s*(.+?)\s*\*\*/.exec(L[i]);
        if (hd) { if (on) break; on = hd[1].replace(/\s*\((추천|새 제안)[^)]*\)\s*$/, "").trim() === nm; continue; }
        var c = on && /^\s*[-*]\s*(?:\*\*)?완료 기준:?(?:\*\*)?:?\s*(.+)$/.exec(L[i]); if (c) { out.res = FR.one(c[1]); break; }
      }
      return out;
    }
  };
  var FR_NO = '<span class="muted">확인 안 됨</span>';
  function frWait() { return !S.pw && !S.pwErr && (S.pwBusy || !S.pwAt); }
  function frBadge(w) { return '<span class="pill fr-w' + (w ? " fr-" + w : "") + '">' + (w === "ai" ? "🤖 AI가 제안한 일" : w === "me" ? "🙋 내가 만든 일" : "누가 만들었는지 확인 안 됨") + "</span>"; }
  function frFrom(w, proj, mis, note) {   /* mis === null 이면 채널처럼 미션이 없는 자리 */
    return frBadge(w) + '<span class="fr-wh">' + (mis === null ? "채널 <b>" + esc(proj) + "</b>" : (proj ? "프로젝트 <b>" + esc(proj) + "</b>" : "프로젝트 없음") + ' <span aria-hidden="true">›</span> ' + (mis ? "미션 <b>" + esc(mis) + "</b>" : "미션 없음")) + "</span>" + (note ? '<span class="fr-n small muted">' + note + "</span>" : "");
  }
  function frMade(m) { return m && m.text ? "기록: " + esc(clip(FR.say(m.text), 90)) + (m.date ? " (" + md(m.date) + ")" : "") + (FR.ok(m.text) ? " · 내가 좋다고 한 기록 있음" : "") : "만든 기록이 앱에 없어요"; }
  /* 태스크 이름으로 — 끝나면 · 어디서 */
  function frTask(name, proj, mis, logs, made) {
    var x = pwByName(name), C = (x && x.crit) || [], last = C.length ? C[C.length - 1] : null, m = (made && made.text ? made : null) || FR.made(logs) || (x && x.origin ? FR.made([x.origin]) : null) || FR.made(x && x.log), load = !x && frWait();
    return { res: last ? richTx(FR.one(last.t), 150) + (C.length > 1 ? '<span class="fr-n small muted">완료 기준 ' + C.length + "개 중 마지막 칸</span>" : "") : load ? muted("읽는 중…") : FR_NO,
      from: load && !m ? muted("읽는 중…") : frFrom(m ? FR.who(m.text) : "", proj || (x && x.project) || "", mis || "", frMade(m)) };
  }
  /* 정할 것 한 건 — {name, res, from, q, rec} */
  function frItem(x) {
    if (x.kind === "script") {
      var it = dcFull(x), f = it && it.from, w = f && /자동|AI|Brainy/.test(f) ? "ai" : "", c = S.hfSum[x.bid] || {};
      return { name: x.title, q: "이 대본으로 찍을까요?", res: "이 대본으로 찍을 영상 한 편", from: !it && c.st === "load" ? muted("읽는 중…") : frFrom(w, x.bname, null, f ? "기록: " + esc(f) : "대본 기록에 안 적혀 있어요") };
    }
    var o = dcOps(x) || {}, A = o.ask || {}, C = o.context || {}, q = x.q || "이 일의 방향을 정해 주세요";
    if (o.kind === "project") {
      var cd = FR.cand(o.text, x.q);
      return { name: cd ? cd.name : x.title, q: q, res: cd && cd.res ? esc(clip(cd.res, 170)) + '<span class="fr-n small muted">AI 초안에 적힌 완료 기준</span>' : FR_NO, from: frFrom("ai", o.project, o.mission, "열린 태스크가 없어서 AI가 낸 다음 태스크 후보예요") };
    }
    var t = frTask(o.title || x.title, o.project, o.mission, C.log, A.made); return { name: x.title, q: q, res: t.res, from: t.from };
  }
  function frRec(x) { var r = String(x.rec || "").split(" — ")[0].trim(); return r ? '<span class="fr-n small">AI 추천: <b>' + esc(clip(r, 60)) + "</b></span>" : ""; }
  function frDl(x) { var f = frItem(x); return '<dl class="hf-dl fr-dl">' + hfRow("끝나면", f.res) + hfRow("어디서 왔나", f.from) + hfRow("지금 정할 것", "<b>" + esc(f.q) + "</b>" + frRec(x)) + "</dl>"; }
  function frName(x) { return frItem(x).name; }
  /* 보이는 말만 쉬운 말로 — 저장된 글은 그대로. 맥이 쓰는 안쪽 표시(업무 판정 · 기준판 · 담당)는 빼고, 어려운 말은 뜻이 같은 말로 */
  function frSay(s) {
    return String(s == null ? "" : s).replace(/\s*·\s*업무 판정 [^·|\n]*/g, "").replace(/\s*·\s*기준판 [0-9a-f]{6,}/g, "").replace(/\s*·\s*담당 (?=사람|AI)[^·\n]*/g, "")
      .replace(/실행기 AI/g, "맥의 AI").replace(/선행 결과/g, "앞 일의 결과").replace(/선행 (태스크|일|단계)/g, "먼저 할 $1").replace(/후속 (\d+)단계/g, "다음 $1단계").replace(/외부 집행/g, "밖으로 내보내는 일").replace(/옛 허브 개요/g, "옛 프로젝트 노트").replace(/프로젝트 허브/g, "프로젝트 노트").replace(/이 허브/g, "이 프로젝트")
      .replace(/남은 단계 없음 — 다음 칸·태스크 확인/g, "이 일에 남은 단계가 없어요. 다음 태스크를 확인해요").replace(/동욱 결정이 걸린/g, "내가 정할 것이 있는").replace(/동욱 결정/g, "내가 정할 것").replace(/동욱 몫/g, "내 몫").replace(/동욱 직접/g, "내가 직접");
  }
  /* 꼭 볼 것만 밑줄 + 굵게 — 한 문단에 둘까지: 「이름」 · 날짜 · 금액 */
  function frRich(s, n) {
    var k = 0, max = n || 2;
    return esc(frSay(s)).replace(/「[^」]{2,40}」|\d{1,2}월 \d{1,2}일|\b\d{1,2}[-\/]\d{1,2}\b|\d[\d,]*(?:만)? ?원/g, function (m) { return k++ < max ? '<b class="fr-u">' + m + "</b>" : m; });
  }
  /* AI 초안 전체 글 — 맥이 적은 맨 위 안쪽 줄(기준판 · 단위)만 숨기고, 물음 · 추천 이름표를 굵게 */
  function frDoc(s) { return frSay(String(s || "").replace(/^>\s*기준판 .*$\n?/gm, "").replace(/^(물음|추천|볼 것|막힘): /gm, "**$1:** ")); }
