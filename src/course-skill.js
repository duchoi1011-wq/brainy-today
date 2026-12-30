/* ── 업무스킬 대화 — 강의 실습 (2026-12-29 · 광고 실습 「🧭 다음 대화」와 같은 원리)
   같은 실습에서 결과 검수와 기존 스킬 개선을 이어간다.
   · 칸 화면 「🧭 업무스킬 대화」 → 같은 자리(WT.slot)에 별도 대화 cr.talk/<강의>-wk-<칸>-job 을 그린다 — 원래 칸 대화(<강의>-c<칸>)와 키 · cfg 가 다르다.
   · 칸마다 업무 대화는 하나(2026-12-29 「한 대화에서 이어가기」). 「결과 검수 · 스킬 개선 · 설계」는 목적(aim)만 바꾼다 — 키 · 초안(WT DRAFT) · 목표는 그대로.
   · 예전 방 키(<강의>-wk-<칸>-skill|plan|check)는 지우지 않고 「다른 업무 대화」로 계속 열 수 있다. 새 키가 없고 예전 방이 단 하나면 그걸 기본으로 이어 간다.
   · 키는 강의 id · 칸 번호표를 자르거나 한글을 지우지 않는다 — 허용 문자만이면 그대로, 아니면 해시(WT.hid)를 붙여 다른 강의 · 칸과 겹치지 않게.
   · 같은 칸의 기존 업무 대화(TALKS)가 있으면 그걸 다시 연다. 여는 것만으로 문서 · AI 호출 · 발송 · 승인 · 체크 없음 — 첫 말을 보낼 때 WT 가 저장한다.
   · 「↩ 원래 실습」: 원래 칸 대화로 — WT 가 대화 id 마다 쓰던 글(DRAFT)을 들고 있어 그대로 돌아온다. 체크 · 결정은 원래 칸(오른쪽 「진행」)에서만.
   · 최근 사용자 발화(원래 칸 대화)를 반복 · 이번만 · 취소 · 부정 · 인용 · 명령으로 나눈다. 후보는 반복 근거로만 — 스킬은 안 바꾼다. */
const CRSK = (() => {
  const ROOMS = [["skill", "업무스킬"], ["plan", "설계"], ["check", "검수"]];   // 예전 방(읽기 · 이어가기용) — 새로 만들지 않는다
  const roomName = r => (ROOMS.find(o => o[0] === r) || [r, r])[1];
  /* 목적 — 같은 대화 안에서 바꾼다. 요청 규칙에 그대로 들어간다 */
  const AIMS = [["review", "결과 검수", "이번 결과물을 원래 칸의 검수 기준에 맞춰 보고 되는 것 · 비는 것을 말한다(판정은 후보로만)"],
    ["improve", "스킬 개선", "반복 근거로 기존 스킬(course-practice) 보완 후보를 다듬는다(바꾸지 않고 후보만)"],
    ["plan", "설계", "이 업무의 절차 설계 초안을 같이 짠다(저장 · 적용 없음)"]];
  const ROOM_AIM = { skill: "improve", plan: "plan", check: "review" };
  const hid = k => (typeof WT !== "undefined" && WT.hid) ? WT.hid(k) : String(k).length.toString(36);
  /* 키 조각 — 허용 문자(a-z0-9-, 40자 안)면 그대로. 아니면 읽히는 앞부분 + 해시: 잘림 · 한글 제거로 서로 같아지지 않게 */
  const WKSEG = /(^|-)wk(?=-|$)/;   // 조각 안에 「wk」 마디가 있으면 「-wk-」 구분이 흔들려 다른 강의 · 칸 키와 겹칠 수 있다 → 해시 길로
  function part(s){
    s = String(s == null ? "" : s); if (!s) return "";
    if (/^[a-z0-9][a-z0-9-]{0,39}$/.test(s) && !WKSEG.test(s)) return s;
    const a = s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 16).replace(/(^|-)wk(?=-|$)/g, "$1w");   // 자른 뒤에 wk 마디를 지운다
    return (a ? a + "-" : "") + "h" + hid(s);
  }
  const base = (c, x) => { const ci = part(c && c.id), xi = part(x && x.key); return ci && xi ? ci + "-wk-" + xi : null; };
  /* 칸 하나에 업무 키 하나 — 목적은 키에 안 들어간다. 끝 「-job」 은 예전 방 끝(skill · plan · check)과 겹치지 않게 */
  function key(c, x){ const b = base(c, x); return b ? b + "-job" : null; }
  function oldKey(c, x, room){ const b = base(c, x); return b && ROOMS.some(o => o[0] === room) ? b + "-" + room : null; }
  const olds = (c, x) => ROOMS.map(o => oldKey(c, x, o[0])).filter(Boolean);
  const ids = (c, x) => [key(c, x)].concat(olds(c, x)).filter(Boolean);
  const isWk = (id, c, x) => !!id && ids(c, x).includes(id);
  const isOld = id => !/-job$/.test(String(id || ""));
  const roomOf = id => (ROOMS.find(o => String(id || "").endsWith("-" + o[0])) || ROOMS[0])[0];
  const AIM = {};
  const aim0 = a => AIMS.some(o => o[0] === a) ? a : null;
  const aimOf = id => aim0(AIM[id]) || (id && isOld(id) ? ROOM_AIM[roomOf(id)] : "") || AIMS[0][0];
  const aimRow = id => AIMS.find(o => o[0] === aimOf(id));
  const aimName = id => aimRow(id)[1];
  /* 목적만 바꾼다 — 키 · 초안 · 목표는 그대로(같은 id). 모르는 목적은 무시 */
  const setAim = (id, a) => { if (id && aim0(a)) AIM[id] = a; return aimOf(id); };
  const label = id => isOld(id) ? "지난 「" + roomName(roomOf(id)) + "」 대화" : "기본 업무 대화";
  function where(c, x, part2, id){
    return [["프로젝트", c && c.name ? "강의 실습 · " + c.name : ""], ["강의", c && c.name], ["과", part2], ["칸", x && x.title], ["현재 담당", "강의 실습"], ["목적", aimName(id)]]
      .filter(o => o[1]).map(o => o[0] + " 「" + o[1] + "」").join(" · ");
  }
  /* 최근 본인 발화 → 인용 · 취소 · 이번만 · 부정 · 반복 · 명령 · 근거 부족 (앞의 것이 이긴다) */
  const QUOTE = /^\s*(["“'‘>「『]|인용[:：]|\(인용\))/, CANCEL = /(취소|없던 걸로|없던 일로|그거 빼|방금 (거|말) (빼|취소)|철회)/,
    ONCE = /(이번만|이번에만|오늘만|지금만|한 번만|이번 칸만)/, NEG = /(하지 ?마|안 ?해도|않아도|말고|아니야|아니요|필요 ?없|싫어)/,
    REP = /(새\s*(업무\s*)?스킬|기존\s*스킬\s*보완|매번|항상|늘 |다음에도|앞으로|반복|자동으로|기본으로|매일|맨날)/, CMD = /(줘|줄래|하자|해라|해요|만들어|정리해|넣어|바꿔)[.!?\s]*$/;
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
  /* 기본으로 열 대화 — known: 이미 있는 cr.talk id 목록. 새 키가 있으면 그것 · 없고 예전 방이 단 하나면 그 방을 이어 간다 · 그 밖엔 새 키(예전 방은 「다른 업무 대화」로) */
  function pick(c, x, known){
    const K = known || [], main = key(c, x), O = olds(c, x).filter(id => K.includes(id));
    return { id: K.includes(main) || O.length !== 1 ? main : O[0], exists: K.includes(main) || O.length > 0 };
  }
  /* 지금 대화 말고 이 칸에서 계속 볼 수 있는 업무 대화 — 기본 대화 + 이미 있는 예전 방. 다른 강의 · 칸 것은 키가 달라 안 들어온다 */
  function others(c, x, known, cur){
    const K = known || [], d = pick(c, x, K).id;
    return [d].concat(ids(c, x).filter(id => K.includes(id))).filter((id, i, A) => id && id !== cur && A.indexOf(id) === i);
  }
  const GOAL = {};
  const goalOf = id => GOAL[id] || "";
  const setGoal = (id, v) => (GOAL[id] = String(v || "").replace(/\s+/g, " ").trim().slice(0, 200));
  /* 맥락 — 화면 상자와 실제 요청 규칙이 같은 것을 쓴다. o: {c, x, part, id, turns, crit:[글], home} */
  function ctx(o){
    const sorted = sortTurns(o.turns), goal = goalOf(o.id), L = propose(sorted, goal), a = aimRow(o.id);
    if (o.picked && !["once", "neg", "cancel"].includes(sorted.latest)) {
      const t = o.picked;
      L.splice(0, L.length, { kind: t.fresh ? "new" : "fix", name: t.team.label + " · " + t.label,
        why: t.fresh ? "같은 일을 하는 스킬이 있는지 먼저 확인해요" : "이 대화에서 고른 스킬의 원본과 결과를 대조해요" });
    }
    return { where: where(o.c, o.x, o.part, o.id), aim: a[0], aimName: a[1], aimWhat: o.picked && a[0] === "improve" ? "선택한 부서 스킬을 바탕으로 초안을 검토한다" : a[2], goal, sorted, L, why: L.map(p => p.name + " — " + p.why).join(" / "), crit: (o.crit || []).filter(Boolean).slice(0, 8) };
  }
  function esc2(s){ return typeof esc === "function" ? esc(s) : String(s == null ? "" : s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch])); }
  function rule(o){
    const k = ctx(o), s = k.sorted;
    return ["[강의 실습 — 업무스킬 대화] " + k.where + ". 이 대화는 그 칸 실습 대화와 따로 둔 업무 대화다 — 하는 일(대화 · 스킬 자동화)은 같고 일하는 창구 · 역할만 다르다.",
      "- 목적: " + k.aimName + " — " + k.aimWhat + ". 목적이 바뀌어도 같은 업무 대화다 — 앞 대화 · 목표를 이어 쓴다.",
      "- 목표: " + (k.goal || "(아직 안 정함 — 먼저 한 줄로 묻는다)"),
      "- 왜 추천: " + k.why,
      "- 검수 기준(원래 칸의 교안 요구 · 확인): " + (k.crit.length ? k.crit.join(" / ") : "(없음)"),
      "- 최근 사용자 말 구분: " + sortLine(s) + (s.rep.length ? " · 반복 근거: " + s.rep.map(t => "「" + t.slice(0, 60) + "」").join(" ") : ""),
      "- 이번만 · 취소 · 부정 · 인용한 말은 스킬 근거로 치지 않는다. 스킬 · 문서는 후보로만 말하고 사용자가 확인하기 전엔 바꾸지 않는다(저장 · 승인 · 자동 공유 없음).",
      "- 원래 과 · 칸의 승인 · 요구 체크 · 칸 끝 · 결정은 원래 칸 화면에서만 한다 — 여기서 승인 · 체크했다고 말하지 않는다. 다른 강의 · 다른 칸 이야기는 섞지 않는다."].join("\n");
  }
  /* 화면 맥락 상자 — 대화 맨 위(before)에 늘 보인다. 폰 넘침 없게 줄바꿈(course-flow.css .crsk) */
  function box(o){
    const k = ctx(o);
    return `<div class="crsk" data-crsk-id="${esc2(o.id)}" data-aim="${k.aim}"><div class="crsk-where">${esc2(k.where)}</div>` +
      `<label class="crsk-goal">목표 <input type="text" data-crsk="goal" maxlength="200" value="${esc2(k.goal)}" placeholder="이 업무로 이루려는 것 — 보낼 때 같이 가요"></label>` +
      `<div class="crsk-sort">${esc2(sortLine(k.sorted))}</div>` +
      `<ul class="crsk-cand">${k.L.map(p => `<li data-kind="${p.kind}"><b>${esc2(p.name)}</b> — ${esc2(p.why)}</li>`).join("")}</ul>` +
      `<div class="crsk-crit"><b>검수 기준</b> ${k.crit.length ? k.crit.map(t => "• " + esc2(t)).join("<br>") : "원래 칸에 교안 요구가 아직 없어요"}</div>` +
      `<p class="small muted">체크 · 결정은 원래 칸에서만 해요. 여기서 여는 것만으로는 아무것도 저장되지 않아요.</p></div>`;
  }
  /* 칸 화면 띠 — 닫힘: 단추 하나 · 열림: 목적 고르기(키 그대로) + 돌아가기 · 예전 방이 있으면 접힌 「다른 업무 대화」 */
  function bar(open, id, other){
    if (!open) return `<button type="button" class="crsk-go" data-crsk="open" aria-label="업무스킬 대화 열기">🧭 업무스킬 대화</button>`;
    const a = aimOf(id), O = (other || []).filter(i => i && i !== id);
    return `<span class="crsk-btns" role="group" aria-label="이 업무 대화의 목적">${AIMS.map(o => `<button type="button" data-crsk="aim" data-aim="${o[0]}" aria-pressed="${o[0] === a}">${esc2(o[1])}</button>`).join("")}<button type="button" data-crsk="back">↩ 원래 실습</button></span>` +
      (O.length ? `<details class="crsk-old"><summary>다른 업무 대화 ${O.length}</summary>${O.map(i => `<button type="button" data-crsk="old" data-id="${esc2(i)}">${esc2(label(i))}</button>`).join("")}</details>` : "");
  }
  return { ROOMS, AIMS, part, key, oldKey, olds, ids, isWk, isOld, where, sortTurns, sortLine, propose, pick, others, ctx, rule, box, bar, setGoal, goalOf, setAim, aimOf, aimName, roomOf, label };
})();
if (typeof window !== "undefined") window.CRSK = CRSK;
