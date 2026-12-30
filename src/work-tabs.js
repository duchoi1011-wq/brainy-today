/* 업무 세 탭 「제안 | 업무진행 | 업무파악」의 순수 계산 (2026-12-30 동욱 — 업무 첫 화면을 정말 단순한 공통 세 탭으로).
   화면은 home-worktabs.js. 브라우저(window.WTAB)와 Node 시험(tests/home/worktabs.cjs) 둘 다에서 돈다.
   · 근거(basis) — 태스크 노트 「생성」 줄 글만 본다. 지어내지 않는다.
       ask    = 동욱이 명시적으로 요청 · 승인한 일만(「동욱 요청」 · 「동욱이 요청」 · 동욱 OK · 승인 · 확정 · 컨펌).
                「대화에서 이어받음」 · 동욱 말 인용(동욱 「…」) · (동욱, …) 같은 출처 표시만으로는 요청으로 보지 않는다(2026-12-30 부모 검수)
       follow = 끝난 일에서 나온 후속([[T-이름]] 이 적혀 있고 그 일이 끝났을 때만)
       ""     = 근거 없음(AI 추천만 · 누가 만들었는지 모름) — 제안에 넣지 않고 수만 센다
   · 제안 = 근거가 ask · follow 인 열린 일 중 아직 업무진행에 없는 것 + 끝난 일 뒤에 맥이 낸 다음 태스크 후보(업무 판 kind project · 끝낸 것이 적힌 것만).
     결산 · 훅 · 예약 수치와 아침 AI 추천 줄은 넣지 않는다(세부 「아침 · 확인」에서만).
   · 업무진행 = 오늘 담은 일(day 항목 · 끝/미룸 아님) + 실제 진행 중인 태스크(상태 진행). 같은 일(태스크 열쇠)은 한 번만. */
(function (root) {
  "use strict";
  var AI_RE = /(Brainy|브레이니|AI|Claude|클로드|GPT|Codex)\s*(제안|추천)/;
  var OK_RE = /동욱(?:이)?\s*(OK|승인|확정|컨펌)/i;
  var ASK_RE = /동욱(?:이)?\s*(?:직접\s*)?요청/;
  var REF_RE = /\[\[T-([^\]|#]+)(?:[|#][^\]]*)?\]\]/g;

  /* 생성 줄 글 → { basis, ref } — refDone(이름)이 참인 [[T-…]] 가 있으면 후속 */
  function basis(text, refDone) {
    var s = String(text || ""), ref = "", m;
    // 대기·부정·취소는 승인으로 세지 않는다. 완료 링크도 후속이라는 설명이 있어야 한다.
    if (/(?:승인|컨펌|확정|요청|OK)\s*(?:을|이|은|도|이란)?\s*(?:아니|아님|안\s*함|받지|대기|기다|필요|예정|보류|전(?:\s|$)|취소|철회|거절|거부|없|하지\s*않|미정|여부|검토|보류|요청|해\s*주|할지)|미승인|미확정/i.test(s)) return { basis: "", ref: "" };
    REF_RE.lastIndex = 0;
    while ((m = REF_RE.exec(s))) { var nm = m[1].trim(); if (nm && /후속|이어(?:서|받)|다음\s*(?:일|단계|걸음|태스크)|쪼개|쪼갬|분리|완료\s*후|끝낸\s*뒤/.test(s.replace(/\[\[.*?\]\]/g, "")) && typeof refDone === "function" && refDone(nm)) { ref = nm; break; } }
    if (AI_RE.test(s) && !OK_RE.test(s)) return { basis: ref ? "follow" : "", ref: ref, ai: true };
    if (ASK_RE.test(s) || OK_RE.test(s)) return { basis: "ask", ref: ref };
    return { basis: ref ? "follow" : "", ref: ref };
  }
  var LABEL = { ask: "🙋 내가 요청한 일", follow: "↪ 끝난 일 다음", next: "↪ 끝난 일 다음 후보" };

  /* 제안 후보 고르기 — rows: [{ key, title, proj, mission, st, made, next }] · inNow: { key: 1 }
     돌려줌 { list: [{ key, title, proj, mission, need, basis, ref }], skipped: 근거 없어 뺀 수 } */
  function sugList(rows, inNow, refDone) {
    var out = [], skipped = 0, seen = {};
    (rows || []).forEach(function (r) {
      if (!r || !r.key || seen[r.key]) return; seen[r.key] = 1;
      if (r.st === "done" || r.st === "hold" || (inNow && inNow[r.key])) return;
      var b = basis(r.made, refDone);
      if (!b.basis) { skipped++; return; }
      out.push({ key: r.key, title: r.title, proj: r.proj || "", mission: r.mission || "", need: String(r.next || "").trim(), basis: b.basis, ref: b.ref, prio: r.prio || "" });
    });
    var P = { A: 0, B: 1, C: 2, D: 3 };
    out.sort(function (a, b) { return (a.basis === b.basis ? 0 : a.basis === "ask" ? -1 : 1) || ((P[a.prio] != null ? P[a.prio] : 4) - (P[b.prio] != null ? P[b.prio] : 4)); });
    return { list: out, skipped: skipped };
  }

  /* 업무진행 묶기 — items: [{ key(태스크 열쇠 또는 day:id), proj, mission, ... }] → [{ proj, mission, items }] (처음 나온 차례 그대로) */
  function group(items) {
    var G = [], at = {};
    (items || []).forEach(function (x) {
      var k = (x.proj || "") + "\u0001" + (x.mission || "");
      if (at[k] == null) { at[k] = G.length; G.push({ proj: x.proj || "", mission: x.mission || "", items: [] }); }
      G[at[k]].items.push(x);
    });
    return G;
  }
  /* 담은 일 + 진행 중 태스크 → 겹침 없는 목록. day: [{ id, task, text, state, proj, mission }] · doing: [{ key, title, proj, mission }] */
  /* 같은 태스크가 오늘 목록에 끝 · 미룸 · 보류로 남아 있으면 그 열쇠는 「진행 중」으로도 다시 넣지 않는다. 진행 중인데 안 담은 일은 inDay false(담기 단추) */
  var OFF = { done: 1, later: 1, hold: 1 };
  function nowList(day, doing) {
    var out = [], seen = {}, off = {};
    (day || []).forEach(function (x) { if (x && x.task && OFF[x.state]) off["t:" + x.task] = 1; });
    (day || []).forEach(function (x) {
      if (!x || OFF[x.state]) return;
      var k = x.task ? "t:" + x.task : "d:" + x.id; if (seen[k]) return; seen[k] = 1;
      out.push({ k: k, task: x.task || "", dayId: x.id, title: x.text || x.task || "", proj: x.proj || "", mission: x.mission || "", src: "day", inDay: true, state: x.state === "doing" ? "doing" : "todo" });
    });
    (doing || []).forEach(function (t) {
      var k = "t:" + t.key; if (!t.key || seen[k] || off[k]) return; seen[k] = 1;
      out.push({ k: k, task: t.key, dayId: "", title: t.title || t.key, proj: t.proj || "", mission: t.mission || "", src: "doing", inDay: false, state: "doing" });
    });
    return out;
  }
  /* 사용자가 남긴 말이 볼트(노트)에 들어갔는지 — taskwork 문서 synced 칸 그대로. 모르면 "unknown" */
  function memoState(tw) { return !tw ? "none" : tw.synced === true ? "in" : tw.synced === false ? "wait" : "unknown"; }
  var MEMO = { in: "최신 반영", wait: "미반영 · 볼트 반영 대기", unknown: "반영 여부 확인 안 됨" };

  /* 내가 직접 할 손 — 다음 걸음 글에서 로그인 · 결제 · 누르기 · 밖에서 하는 일만 이름표로(짐작해 새 일을 만들지 않는다). 없으면 "" */
  var ACTS = [["login", "🔑 로그인", /로그인|인증번호|비밀번호|2단계|OTP/i], ["pay", "💳 결제", /결제|입금|송금|구매|카드\s*등록|충전/], ["out", "🚶 밖에서", /오프라인|방문|만나|미팅|촬영|통화|전화|매장|현장/], ["click", "👆 누르기", /버튼|누르|클릭|승인|확인\s*(?:해|후)|고르|선택|업로드|올리/]];
  function act(tx) { tx = String(tx || ""); for (var i = 0; i < ACTS.length; i++) if (ACTS[i][2].test(tx)) return { id: ACTS[i][0], label: ACTS[i][1] }; return null; }

  var api = { act: act, basis: basis, sugList: sugList, group: group, nowList: nowList, memoState: memoState, MEMO: MEMO, LABEL: LABEL };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.WTAB = api;
})(typeof window !== "undefined" ? window : globalThis);
