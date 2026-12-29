/* ── 업무스킬 대화 — 강의 실습 (2026-12-29 · 광고 실습 「🧭 다음 대화」와 같은 원리)
   같은 실습에서 결과 검수와 기존 스킬 개선을 이어간다.
   · 칸 화면 「🧭 업무스킬 대화」 → 같은 자리(WT.slot)에 별도 대화 cr.talk/<강의>-wk-<칸>-<방> 을 그린다 — 원래 칸 대화(<강의>-c<칸>)와 키 · cfg 가 다르다.
   · 키는 강의 id · 칸 번호표를 자르거나 한글을 지우지 않는다 — 허용 문자만이면 그대로, 아니면 해시(WT.hid)를 붙여 다른 강의 · 칸과 겹치지 않게.
   · 같은 칸의 기존 업무 대화(TALKS)가 있으면 그걸 다시 연다. 여는 것만으로 문서 · AI 호출 · 발송 · 승인 · 체크 없음 — 첫 말을 보낼 때 WT 가 저장한다.
   · 「↩ 원래 실습」: 원래 칸 대화로 — WT 가 대화 id 마다 쓰던 글(DRAFT)을 들고 있어 그대로 돌아온다. 체크 · 결정은 원래 칸(오른쪽 「진행」)에서만.
   · 최근 사용자 발화(원래 칸 대화)를 반복 · 이번만 · 취소 · 부정 · 인용 · 명령으로 나눈다. 후보는 반복 근거로만 — 스킬은 안 바꾼다. */
const CRSK = (() => {
  const ROOMS = [["skill", "업무스킬"], ["plan", "설계"], ["check", "검수"]];
  const roomName = r => (ROOMS.find(o => o[0] === r) || [r, r])[1];
  const hid = k => (typeof WT !== "undefined" && WT.hid) ? WT.hid(k) : String(k).length.toString(36);
  /* 키 조각 — 허용 문자(a-z0-9-, 40자 안)면 그대로. 아니면 읽히는 앞부분 + 해시: 잘림 · 한글 제거로 서로 같아지지 않게 */
  function part(s){
    s = String(s == null ? "" : s); if (!s) return "";
    if (/^[a-z0-9][a-z0-9-]{0,39}$/.test(s)) return s;
    const a = s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 16);
    return (a ? a + "-" : "") + "h" + hid(s);
  }
  const room0 = r => ROOMS.some(o => o[0] === r) ? r : "skill";
  function key(c, x, room){
    const ci = part(c && c.id), xi = part(x && x.key);
    return ci && xi ? ci + "-wk-" + xi + "-" + room0(room) : null;
  }
  const ids = (c, x) => ROOMS.map(o => key(c, x, o[0])).filter(Boolean);
  const isWk = (id, c, x) => !!id && ids(c, x).includes(id);
  function where(c, x, part2, room){
    return [["프로젝트", c && c.name ? "강의 실습 · " + c.name : ""], ["강의", c && c.name], ["과", part2], ["칸", x && x.title], ["현재 담당", roomName(room0(room))]]
      .filter(o => o[1]).map(o => o[0] + " 「" + o[1] + "」").join(" · ");
  }
  /* 최근 본인 발화 → 인용 · 취소 · 이번만 · 부정 · 반복 · 명령 · 근거 부족 (앞의 것이 이긴다) */
  const QUOTE = /^\s*(["“'‘>「『]|인용[:：]|\(인용\))/, CANCEL = /(취소|없던 걸로|없던 일로|그거 빼|방금 (거|말) (빼|취소)|철회)/,
    ONCE = /(이번만|이번에만|오늘만|지금만|한 번만|이번 칸만)/, NEG = /(하지 ?마|안 ?해도|않아도|말고|아니야|아니요|필요 ?없|싫어)/,
    REP = /(새\s*(업무\s*)?스킬|기존\s*스킬\s*보완|매번|항상|늘 |다음에도|앞으로|반복|계속|자동으로|기본으로|매일|맨날)/, CMD = /(줘|줄래|하자|해라|해요|만들어|정리해|넣어|바꿔)[.!?\s]*$/;
  function kindOf(s){ return QUOTE.test(s) ? "quote" : CANCEL.test(s) ? "cancel" : ONCE.test(s) ? "once" : NEG.test(s) ? "neg" : REP.test(s) ? "rep" : CMD.test(s) ? "cmd" : "weak"; }
  function sortTurns(turns, n){
    const mine = (turns || []).filter(t => t && t.role === "user" && !t.err && !t.sys && !t.auto && !t.wait && !t.draft && !t.gen && !/^\s*[\/\[]/.test(t.content) && String(t.content || "").trim()).slice(-(n || 8)).map(t => String(t.content).replace(/\s+/g, " ").trim().slice(0, 200));
    const out = { rep: [], once: [], cancel: [], neg: [], quote: [], cmd: [], weak: [] };
    mine.forEach(s => {
      const k = kindOf(s); out.latest = k;
      if (k === "cancel") { const L = out.rep.length ? out.rep : out.cmd; if (L.length) L.pop(); }   // 취소는 바로 앞 반복 · 명령 근거를 지운다
      out[k].push(s);
    });
    /* 같은 명령이 두 번 넘게 나오면 반복 근거로 올린다 */
    const cnt = {}; out.cmd.forEach(s => { const k = s; cnt[k] = (cnt[k] || 0) + 1; });
    out.cmd = out.cmd.filter(s => { if (cnt[s] > 1) { out.rep.push(s); return false; } return true; });
    return out;
  }
  const sortLine = s => `반복 ${s.rep.length} · 이번만 ${s.once.length} · 취소 ${s.cancel.length} · 부정 ${s.neg.length} · 인용 ${s.quote.length} · 명령 ${s.cmd.length} · 근거 부족 ${s.weak.length}`;
  /* 후보 — 단정하지 않는다. 반복은 기존 스킬 보완 · 별도 요청은 새 스킬 검토 · 0 후보 없음 */
  function propose(sorted, goal){
    const n = sorted.rep.length, L = [];
    if (sorted.latest === "once") return [{kind: "wait", name: "이번 결과만 검수", why: "최근 요청은 이번만 적용해요"}];
    if (sorted.latest === "cancel" || sorted.latest === "neg") return [{kind: "wait", name: "추천 보류", why: "최근 취소 또는 부정한 요청은 반영하지 않아요"}];
    if (n && /새\s*(업무\s*)?스킬/.test(sorted.rep[n - 1])) L.push({kind: "new", name: "새 업무스킬 설계 후보", why: "별도 절차 요청 · 기존 스킬로 충분한지 먼저 검토해요"});
    if (n >= 1) L.push({ kind: "fix", name: "기존 스킬 보완 후보 (course-practice)", why: n >= 2 ? "새로 만들기 전에 기존 진행 방식에 한 줄 더하는 것으로 충분한지 먼저 봐요" : "반복 근거 1개 — 새 스킬보다 기존 스킬 한 줄 보완이 맞아요" });
    if (!n) L.push({ kind: "wait", name: "아직 후보 없음", why: sorted.once.length ? "이번만인 말뿐이라 스킬로 만들지 않아요" : sorted.cancel.length || sorted.neg.length ? "취소 · 부정한 말은 근거로 치지 않아요" : "근거가 부족해요 — 같은 말이 다시 나오면 후보로 올려요" });
    return L;
  }
  /* 기존 같은 칸 대화 먼저 — known: 이미 있는 cr.talk id 목록. 고른 방이 없으면 그 칸의 다른 방 */
  function pick(c, x, known, room){
    const mine = (known || []).filter(id => isWk(id, c, x)), want = key(c, x, room);
    return { id: mine.includes(want) ? want : (mine[0] || want), exists: mine.length > 0 };
  }
  const GOAL = {};
  const goalOf = id => GOAL[id] || "";
  const setGoal = (id, v) => (GOAL[id] = String(v || "").replace(/\s+/g, " ").trim().slice(0, 200));
  const roomOf = id => (ROOMS.find(o => String(id || "").endsWith("-" + o[0])) || ROOMS[0])[0];
  /* 맥락 — 화면 상자와 실제 요청 규칙이 같은 것을 쓴다. o: {c, x, part, id, turns, crit:[글], home} */
  function ctx(o){
    const room = roomOf(o.id), sorted = sortTurns(o.turns), goal = goalOf(o.id), L = propose(sorted, goal);
    return { where: where(o.c, o.x, o.part, room), room, goal, sorted, L, why: L.map(p => p.name + " — " + p.why).join(" / "), crit: (o.crit || []).filter(Boolean).slice(0, 8) };
  }
  function esc2(s){ return typeof esc === "function" ? esc(s) : String(s == null ? "" : s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch])); }
  function rule(o){
    const k = ctx(o), s = k.sorted;
    return ["[강의 실습 — 업무스킬 대화] " + k.where + ". 이 대화는 그 칸 실습 대화와 따로 둔 업무 대화다 — 하는 일(대화 · 스킬 자동화)은 같고 일하는 창구 · 역할만 다르다.",
      "- 목표: " + (k.goal || "(아직 안 정함 — 먼저 한 줄로 묻는다)"),
      "- 왜 추천: " + k.why,
      "- 검수 기준(원래 칸의 교안 요구 · 확인): " + (k.crit.length ? k.crit.join(" / ") : "(없음)"),
      "- 최근 사용자 말 구분: " + sortLine(s) + (s.rep.length ? " · 반복 근거: " + s.rep.map(t => "「" + t.slice(0, 60) + "」").join(" ") : ""),
      "- 이번만 · 취소 · 부정 · 인용한 말은 스킬 근거로 치지 않는다. 스킬 · 문서는 후보로만 말하고 사용자가 확인하기 전엔 바꾸지 않는다(저장 · 승인 · 자동 공유 없음).",
      "- 요구 체크 · 칸 끝 · 결정은 원래 칸 화면에서만 한다 — 여기서 체크했다고 말하지 않는다. 다른 강의 · 다른 칸 이야기는 섞지 않는다."].join("\n");
  }
  /* 화면 맥락 상자 — 대화 맨 위(before)에 늘 보인다. 폰 넘침 없게 줄바꿈(course-flow.css .crsk) */
  function box(o){
    const k = ctx(o);
    return `<div class="crsk" data-crsk-id="${esc2(o.id)}"><div class="crsk-where">${esc2(k.where)}</div>` +
      `<label class="crsk-goal">목표 <input type="text" data-crsk="goal" maxlength="200" value="${esc2(k.goal)}" placeholder="이 업무로 이루려는 것 — 보낼 때 같이 가요"></label>` +
      `<div class="crsk-sort">${esc2(sortLine(k.sorted))}</div>` +
      `<ul class="crsk-cand">${k.L.map(p => `<li data-kind="${p.kind}"><b>${esc2(p.name)}</b> — ${esc2(p.why)}</li>`).join("")}</ul>` +
      `<div class="crsk-crit"><b>검수 기준</b> ${k.crit.length ? k.crit.map(t => "• " + esc2(t)).join("<br>") : "원래 칸에 교안 요구가 아직 없어요"}</div>` +
      `<p class="small muted">체크 · 결정은 원래 칸에서만 해요. 여기서 여는 것만으로는 아무것도 저장되지 않아요.</p></div>`;
  }
  /* 칸 화면 띠 — 닫힘: 단추 하나 · 열림: 방 고르기 + 돌아가기 */
  function bar(open, id){
    if (!open) return `<button type="button" class="crsk-go" data-crsk="open" aria-label="업무스킬 대화 열기">🧭 업무스킬 대화</button>`;
    const r = roomOf(id);
    return `<span class="crsk-btns">${ROOMS.map(o => `<button type="button" data-crsk="room" data-room="${o[0]}" aria-pressed="${o[0] === r}">${esc2(o[1])}</button>`).join("")}<button type="button" data-crsk="back">↩ 원래 실습</button></span>`;
  }
  return { ROOMS, part, key, ids, isWk, where, sortTurns, sortLine, propose, pick, ctx, rule, box, bar, setGoal, goalOf, roomOf };
})();
if (typeof window !== "undefined") window.CRSK = CRSK;
