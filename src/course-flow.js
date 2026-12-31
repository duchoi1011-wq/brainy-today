/* ── 실습 진행 지도 — 강의 실습 칸마다 「지금 어느 과정에 와 있나」 (build.py 가 course.html 에 끼움)
   2026-12-27 동욱 「결과만 있지 어느과정에 진행되는지 안보여 광고실습처럼 최적화해서 진행해」 — 광고 실습의 단계별 진행 지도
   (ad-visual.js adMapButton · adFlowRows)와 같은 생각을 강의 실습 모든 칸에. 오른쪽 칸 이름은 광고처럼 「진행」(course-talk.js sideName).
   · 맨 위 근거 — 결과 폴더의 실제 자료만: 「확인한 결과」(진행.md 최신 줄, 없으면 「## 확인 결과」가 있는 글) · 「기록된 다음 단계」(진행.md 다음, 없으면 「## 다음 단계」)
     · 「AI 초안 — 확인 전」(자동 진행 기록.md 의 ### 자료마다 상태 · 요약) · 열 수 있는 근거 파일(WM.cards). 진행.md 가 있으면 그 최신 줄이 먼저.
     자료를 앱이 짐작해 어느 단계에 붙이거나 완료로 바꾸지 않는다 — 단계에 붙는 기록은 진행.md 의 [요구ID] 줄뿐.
   · 단계 = 교안 요구 줄(x.req) 하나씩 + 끝에 확인 질문(x.chk) 묶음 하나. 완료 판정은 볼트 지도 카드 체크(itemOn · cellOn) 하나뿐.
   · 두 가지를 섞지 않는다 (12-27 검수 ②):
     - 교안 순서상 위치 = 「이번 단계」(진행.md 최신 줄의 다음이 [요구ID] 로 가리키는 열린 단계, 없으면 열린 첫 단계) · 그 뒤 열린 단계 = 「그다음」.
     - 실제 실행 = 위 상태 줄 하나만 — ● Brainy 실행 중(이 칸 대화가 실제로 답을 기다릴 때: WT.busy · WT.state run) · ✋ 내 차례 · ■ 멈춤 · 실행 안 함.
       실행 중이어도 단계 줄에는 「실행 중」을 붙이지 않는다 — 무엇을 하는지는 맥이 보낸 지금 동작(crLive)으로만 말한다.
     - 끝 · 넘긴 칸 · 합친 칸에는 이번 단계를 두지 않는다(강조 없음). 숫자는 머리의 「요구 r/R · 확인 q/Q」 하나 — 「단계 n/m」을 따로 세지 않는다.
   · 점 줄은 단계마다 누르는 단추 — 누르면 아래 목록의 그 단계를 펼쳐 보인다(data-cf-go). 넘치면 줄을 바꿔 전부 보인다.
   쓰는 곳: 칸 작업실 오른쪽 「진행」 맨 위(crFlowHtml) · 대화가 빈 시작 카드와 지금 탭 「지금 할 칸」의 한 줄(crFlowMini) · 작업실 머리(crFlowHead). */

const CF_CMD = /^(claude|npx|npm|pnpm|yarn|bunx?|pip3?|pipx|uvx?|brew|git|gh|curl|wget|python3?|node|deno|gws|gcloud|supabase|docker|ssh|export)\s+\S/;
const CF_SEP = /\s*(?:,|，| — | – | - |;)\s*/;
const cfPlainText = s => String(s || "").replace(/`([^`]*)`/g, "$1").replace(/\*\*/g, "");
/* 긴 교안 요구 줄 → { name 짧은 이름, checks 확인할 것(→ 고리), cmds 명령 [{c, note}], full 원문 } */
function crStepParts(text){
  const full = String(text || "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
  const code = [];
  let s = full.replace(/`([^`]*)`/g, (m, k) => "\u0001" + (code.push(k.trim()) - 1) + "\u0002").replace(/^\s*(?:[⓪①-⑳]|\d{1,2}[.)])\s*/, "");
  const back = p => p.replace(/\u0001(\d+)\u0002/g, (m, i) => "`" + code[+i] + "`");   // 줄 안 코드는 `…` 그대로 (inline 이 <code> 로)
  const plain = p => p.replace(/\u0001(\d+)\u0002/g, (m, i) => code[+i]);
  let name = "", rest = s;
  const m = /^([^:：\u0001]{1,30}?)\s*[:：]\s*(\S.*)$/.exec(s);
  if (m && !/https?$/i.test(m[1]) && !CF_CMD.test(m[1] + " x")) { name = m[1].trim(); rest = m[2]; }
  const cmds = [], checks = [];
  rest.split(/\s*(?:→|->|⇒|➜)\s*/).map(p => p.trim()).filter(Boolean).forEach(p => {
    const whole = /^\u0001(\d+)\u0002$/.exec(p), raw = plain(p).trim();
    const isCmd = whole ? CF_CMD.test(raw) || /\s--?[a-z]/i.test(raw) : CF_CMD.test(raw);
    if (!isCmd) { checks.push(back(p)); return; }
    const n = /^(.*?)\s*\(([^()]*[가-힣][^()]*)\)\s*$/.exec(raw);   // 「@0.0.41(버전 고정)」 — 괄호 속 한국어는 명령 밖 메모로
    cmds.push(n ? { c: n[1], note: n[2] } : { c: raw, note: "" });
  });
  if (!name) {
    if (checks.length) {
      const sp = CF_SEP.exec(checks[0]);
      if (sp && sp.index > 0) { name = cfPlainText(checks[0].slice(0, sp.index)); checks[0] = checks[0].slice(sp.index + sp[0].length); }
      else name = cfPlainText(checks.shift());
    } else name = cmds.length ? cmds[0].c : cfPlainText(full);
  }
  name = name.replace(/[「」]/g, "").trim() || cfPlainText(full);
  return { name: cut(name, 34), long: name.length > 34 || cmds.length > 0 || checks.length > 0, checks: checks.filter(Boolean), cmds, full };
}
/* 누가 하는 단계인가 — 로그인 · 인증 · 결제는 동욱이 직접(앱 규칙), 나머지는 Brainy */
const crStepWho = t => /OAuth|로그인|인증|가입|결제|비밀번호|키 넣|토큰|승인/i.test(cfPlainText(t)) ? "together" : "brainy";


/* ── 근거 — 결과 폴더의 실제 자료 읽기 (맥 practice_media.py 가 글 전부를 x 로 올린다) */
const CF_DRAFTLOG = /(^|\/)자동 진행 기록\.md$/;
const cfBase = p => String(p || "").split("/").pop().normalize("NFC").trim();
/* 「## 제목」 아래 글(다음 제목 전까지)을 한 단락으로 */
function cfSec(txt, re){
  const out = []; let on = false;
  for (const l of String(txt || "").split("\n")) {
    if (/^#{1,6}\s/.test(l)) { if (on) break; on = re.test(l.replace(/^#+\s*/, "").trim()); continue; }
    if (on) out.push(l.replace(/^\s*>\s?/, ""));
  }
  return out.join(" ").replace(/\s+/g, " ").trim();
}
/* 자동 진행 기록.md → [{ title, state, sum, file }] — 「### 1. 제목」 밑의 「- 상태: …」「- 요약: …」「- 파일: …」 */
function cfDrafts(txt){
  const out = [], K = { "상태": "state", "요약": "sum", "파일": "file" }; let cur = null;
  String(txt || "").split("\n").forEach(l => {
    const h = /^###\s+(?:\d{1,3}[.)]\s*)?(.+)$/.exec(l);
    if (h) { cur = { title: h[1].trim(), state: "", sum: "", file: "" }; out.push(cur); return; }
    if (/^#{1,2}\s/.test(l)) { cur = null; return; }
    const m = cur && /^\s*[-*]\s*(상태|요약|파일)\s*[:：]\s*(.+)$/.exec(l);
    if (m) cur[K[m[1]]] = m[2].trim();
  });
  return out;
}
const cfNoId = s => String(s || "").replace(/^\[[^\]]+\]\s*/, "").trim();
function crEvidence(media, logs){
  const files = media.filter(f => !WM.isLog(f)), logF = media.find(f => WM.isLog(f)) || null;
  const byName = n => { n = cfBase(n); return n ? files.find(f => cfBase(f.p) === n || cfBase(WM.nameOf(f)) === n) || null : null; };
  const namesOf = s => String(s || "").split(/\s*[,，]\s*/).map(byName).filter(Boolean);
  const checks = files.filter(f => f.k === "md" && !CF_DRAFTLOG.test(f.p || "")).map(f => {
    const t = f.x || f.t || "", got = cfSec(t, /^확인(한)?\s*결과/), nx = cfSec(t, /^다음\s*단계/);
    return got || nx ? { f, got, nx } : null;
  }).filter(Boolean).sort((a, b) => String(b.f.at).localeCompare(String(a.f.at)));   // 최신 먼저
  const drafts = [];
  files.filter(f => CF_DRAFTLOG.test(f.p || "")).forEach(g => cfDrafts(g.x || g.t).forEach(d => drafts.push(Object.assign(d, { f: byName(d.file), log: g }))));
  const top = logs[logs.length - 1] || null, ck = checks.find(k => k.got), cn = checks.find(k => k.nx);
  const nxTop = top && cfNoId(top.next).replace(/^다음$/, "");
  const got = top ? { src: "진행.md", when: top.time, text: cfNoId(top.step), files: namesOf(top.file) }
    : ck ? { src: WM.nameOf(ck.f), when: WM.at(ck.f.at), text: ck.got, files: [ck.f] } : null;
  const next = nxTop ? { src: "진행.md", when: top.time, text: nxTop, files: [] }
    : cn ? { src: WM.nameOf(cn.f), when: WM.at(cn.f.at), text: cn.nx, files: [cn.f] } : null;
  const ev = [];
  const add = f => { if (f && !ev.includes(f)) ev.push(f); };
  (got ? got.files : []).forEach(add); (next ? next.files : []).forEach(add);
  checks.forEach(k => add(k.f)); drafts.forEach(d => { add(d.f); add(d.log); });
  if (logF) add(logF);
  return { got, next, checks, drafts, files: ev, real: !!(top || ck) };
}

/* 칸 하나의 진행 모양 — 화면 셋(진행 · 시작 카드 · 지금 탭)이 같이 쓴다 */
function crFlow(c, x){
  const place = placeCell(c, x), media = crMedia(c, x) || [], logs = WM.steps(media).map(r => ({
    ...r, file: String(r.file || "").replace(/^만든 파일[:：]\s*/, ""), next: String(r.next || "").replace(/^다음[:：]\s*/, "")
  })), listen = isListen(x);
  const same = (a, b) => { a = String(a || "").normalize("NFC").trim(); b = String(b || "").normalize("NFC").trim(); return !!a && !!b && (a === b || b.endsWith("/" + a) || a.endsWith("/" + b)); };
  const fileOf = n => media.find(f => !WM.isLog(f) && same(n, f.p));
  const recsOf = ids => logs.map(s => { const m = /^\[([^\]]+)\]\s*/.exec(s.step); return m && ids.includes(m[1]) ? { id: m[1], time: s.time, fact: s.step.slice(m[0].length).trim(), file: s.file, next: s.next } : null; }).filter(Boolean);
  const filesOf = recs => { const out = []; recs.forEach(r => String(r.file || "").split(/\s*[,，]\s*/).forEach(n => { const f = fileOf(n); if (f && !out.includes(f)) out.push(f); })); return out; };
  const R = (x.req || []).filter(it => it.id && it.t), Q = (x.chk || []).filter(it => it.id && it.t);
  const steps = R.map((it, i) => {
    const off = it.skip ? "skip" : naItem(it) ? "na" : "", recs = recsOf([it.id]), parts = crStepParts(it.t);
    return { key: "req:" + it.id, kind: "req", id: it.id, n: i + 1, it, parts, name: parts.name, off, done: !off && itemOn(c, x, "req", it),
      recs, last: recs[recs.length - 1] || null, files: filesOf(recs), who: crStepWho(it.t), tog: !!TOG_WAIT[togId(c.id, x.key, "req", it.id)] };
  });
  if (Q.length) {
    const live = Q.filter(crRequired), left = live.filter(q => !itemOn(c, x, "chk", q)), recs = recsOf(Q.map(q => q.id));
    steps.push({ key: "chk", kind: "chk", id: "", n: steps.length + 1, it: null, parts: { name: "확인 질문 답하기", checks: live.map(q => q.q || q.t), cmds: [], full: "", long: true },
      name: "확인 질문 답하기", off: live.length ? "" : "skip", done: live.length > 0 && !left.length, qn: live.length - left.length, qN: live.length,
      recs, last: recs[recs.length - 1] || null, files: filesOf(recs), who: "me", tog: false });
  }
  const known = new Set(R.map(it => it.id).concat(Q.map(q => q.id)));
  const loose = logs.filter(s => { const m = /^\[([^\]]+)\]/.exec(s.step); return !m || !known.has(m[1]); });   // 단계에 안 붙은 기록 (광고 실습 「기타 작업 기록」)
  const open = steps.filter(s => !s.off && !s.done), top = logs[logs.length - 1];   // WM.steps 는 시간 순 — 끝이 최신
  /* 실제 실행 상태 — 대화 문서 그대로. 「실행 중」은 이 화면이 답을 기다리거나 대화 문서의 마지막 답이 기다림(WT.state run)일 때만 */
  const v = TALKS[place], local = !!(WT.busy() && WT.cur() === place), s = WT.state(v || { turns: [] }, null);
  const run = local || s.k === "run", me = run ? [] : crWaitMe(place);
  me.sort((a, b) => Number(["볼 것", "대조"].includes(a.k)) - Number(["볼 것", "대조"].includes(b.k)));
  const doing = run ? crLive({ id: place, a: s.ai }) : "";   // 맥이 보낸 지금 동작 — 없으면 말하지 않는다
  const all = steps.filter(z => !z.off), doneN = all.filter(z => z.done).length, cellDone = cellOn(c, x);
  const replied = !!(v && Array.isArray(v.turns) && v.turns.some(t => t.role === "assistant" && !t.wait && !t.err && String(t.content || "").trim()));
  let mode;
  if (x.st === "skip" && !cellDone) mode = "skipcell";
  else if (x.st === "merged" && !cellDone) mode = "merged";
  else if (run) mode = "run";
  else if (me.length) mode = "me";
  else if (cellDone) mode = "done";
  else if (listen) mode = "listen";
  else if (all.length && !open.length) mode = "met";
  else if (s.k === "stop") mode = "stop";
  else mode = all.length ? "idle" : "empty";
  /* 교안 순서상 위치 — 끝 · 넘긴 칸 · 합친 칸에는 두지 않는다 */
  const placed = !["done", "skipcell", "merged", "listen"].includes(mode);
  const hint = top && /\[([^\]]+)\]/.exec(top.next || "");
  const focus = placed ? (hint && open.find(z => z.kind === "req" && z.id === hint[1])) || open[0] || null : null;
  const next = focus ? open.find(z => z !== focus && z.n > focus.n) || open.find(z => z !== focus) || null : null;
  return { c, x, place, listen, steps, all, doneN, open, focus, next, loose, logs, mode, me, doing, why: s.why || "", ev: crEvidence(media, logs),
    report: WM.report(media.filter(f => !WM.isLog(f))), recN: all.filter(z => z.recs.length).length, replied };
}
/* 단계 한 줄의 상태 — [class, 글자표, 말]. 「이번 단계」는 교안 순서상 위치일 뿐 — 실행 여부는 위 상태 줄이 말한다 */
function crStepState(F, z){
  if (z.off === "skip") return ["skip", "⏭", "넘김"];
  if (z.off === "na") return ["na", "–", "해당 없음"];
  if (z.done) return ["done", "✓", "완료"];
  const rec = z.recs.length ? " · 기록 있음" : "";
  if (z === F.focus) return F.mode === "me" ? ["now me", "✋", "이번 단계 · 내 답 기다림" + rec] : ["now", String(z.n), "이번 단계" + rec];
  if (z === F.next) return ["next", String(z.n), "그다음" + rec];
  return z.recs.length ? ["rec", String(z.n), "기록 있음 · 확인 전"] : ["todo", String(z.n), "남음"];
}
/* 지금 탭과 진행 지도가 같은 근거를 쓴다. 미체크는 미실행이 아니다. */
function crAction(F){
  const f = F.focus, me = F.me[0], question = (F.x.chk || []).find(q => crRequired(q) && !itemOn(F.c, F.x, "chk", q));
  const chat = (who, text, label) => ({ tab: "chat", where: F.x.title + " → 대화", who, text, label });
  const side = text => ({ tab: "side", where: F.x.title + " → 진행 → 할 일", who: "내가 할 일", text, label: "전체 흐름 보기" });
  if (F.mode === "run") return chat("Brainy 실행 중", F.doing || "작업 중이에요. 세부 동작은 아직 도착하지 않았어요.", "작업 보러 가기");
  if (F.mode === "me" && me) {
    if (me.k === "승인") return chat("승인 전 확인", me.t, "승인 내용 보기");
    if (me.k === "할 것") return chat("내가 할 일", me.t, "대화에서 확인하기");
    const review = ["볼 것", "대조"].includes(me.k);
    return chat(review ? "내가 볼 것" : me.k === "정할 것" ? "내가 정할 것" : "내 차례", [me.t, me.why].filter(Boolean).join(" · "), review ? "대화에서 확인하기" : "대화에서 답하기");
  }
  if (F.mode === "stop") return chat("멈춤", (F.why ? F.why + " · " : "") + "마지막 요청을 확인하고 이어서 진행해요.", "대화에서 확인하기");
  if (F.mode === "met") return F.report ? side("보고서와 체크한 항목을 대조하고 맞으면 끝 표시를 해요.") : chat("내가 할 일", "체크한 결과를 정리하려면 ‘보고서 써 줘’를 눌러요.", "대화 열기");
  if (f?.kind === "chk" && question) return chat("내가 답할 질문", question.q || question.t, "대화에서 답하기");
  if (f && (f.last || F.report)) return { ...chat("Brainy에 맡길 일", "만든 결과가 교안 요구와 맞는지 대조해 달라고 해요.", "대조 요청 초안 열기"), compare: true };
  if (!f) return chat("내가 할 일", F.x.remain || F.x.desc || "이 칸에서 만들 결과를 Brainy와 정해요.", "대화 열기");
  return chat(f.who === "together" ? "함께 할 일" : "Brainy에 맡길 일", cfPlainText(f.parts.full), "대화에서 이어서 하기");
}
/* 기록에 있는 작업 위치·입력만 읽는다. 교안에 적힌 도구와 실제 실행 근거를 섞지 않는다. */
function crStepSource(z){
  const fact = z?.last?.fact || "";
  const where = /^작업 위치[:：]\s*(.+?)\s*→/.exec(fact)?.[1];
  if (where) return ["작업 위치", where];
  const instructions = (z?.files || []).filter(f => f.k === "md")
    .map(f => /^지시[:：][ \t]*(.+)$/m.exec(f.x || f.t || "")?.[1]).filter(Boolean);
  const refs = [...new Set(instructions.flatMap(t => t.match(/(?:^|\s)@[^\s,]+/g) || []).map(s => s.trim()))];
  if (refs.length) return ["사용한 자료", refs.join(" · ")];
  if (instructions.length) return ["실제 지시", instructions[0]];
  if (z?.files.length) return ["결과 파일", z.files.map(f => WM.nameOf(f)).join(" · ")];
  return [];
}
function crFact(z){
  return z?.last?.fact.replace(/^작업 위치[:：]\s*.+?\s*→\s*/, "") || "";
}
function crReportNotes(F){
  const text = F.report?.x || F.report?.t || "";
  const section = text.split(/^## +교안과 다르게 한 것[ \t]*\r?$/m)[1]?.split(/^#{1,6} /m)[0].trim();
  return section ? '<details class="cf-loose"><summary>교안과 다르게 한 것 · 보고서</summary><ul>' +
    section.split(/\r?\n(?=\s*[-*] )/).map(s => '<li>' + esc(cfPlainText(s.replace(/^\s*[-*] /,""))) + '</li>').join("") + '</ul></details>' : "";
}
function crWorkAt(F, z){
  const [label, value] = crStepSource(z);
  if (value) return [label, cut(value, 140)];
  if (z?.parts.cmds.length) return ["교안 명령", cut(z.parts.cmds[0].c, 120)];
  if (F.x.mat) return ["교안 재료", cut(F.x.mat, 120)];
  return ["교안 위치", cut(F.x.src || F.x.title, 120)];
}
function crStepPlan(F, z){
  if (!F.focus || z.done || z.off || z.tog || cellOn(F.c,F.x)) return null;
  if (z.kind === "chk") {
    const q = (F.x.chk || []).find(q => crRequired(q) && !itemOn(F.c,F.x,"chk",q));
    return q && { gap: "내 답 확인 전", who: "내가 답할 질문", todo: q.q || q.t, draft: "확인 질문 「" + (q.q || q.t) + "」에 대한 내 답은 " };
  }
  const criterion = cfPlainText(z.parts.full);
  const compare = !!(z.last || F.report);
  return {
    gap: z.it.note ? "지도 메모 · " + z.it.note : (z.last ? "작업 기록은 있어요. 교안 기준에 맞는지 확인이 남았어요." :
      F.report ? "보고서와 이 기준을 대조해야 해요." : "이 기준에 연결된 작업 기록이 없어요."),
    who: compare ? "Brainy가 대조할 기준" : z.who === "together" ? "함께 할 일" : "Brainy가 할 일",
    todo: criterion,
    draft: "「" + F.x.title + "」 " + z.n + "번 기준 「" + criterion + "」에서 " +
      (compare ? "기존 결과와 교안을 대조하고, 충족한 부분과 아직 모자란 점을 근거와 함께 알려 줘." :
        "기존 작업부터 확인하고 남은 부분만 진행해 줘. 어디서 무엇을 했는지와 결과를 보여 줘.") +
      " 내 답이나 승인이 필요한 곳에서는 기다려 줘."
  };
}
function crStepHelp(F,z){
  const plan = crStepPlan(F,z);
  if (!plan) return "";
  const blocked = ["me","run","stop"].includes(F.mode);
  const personal = z.who === "together" ? "<p>로그인·인증이나 결제 승인이 필요하면 내가 직접 해요.</p>" : "";
  const btn = blocked ? (z === F.focus ? '<button type="button" class="btn" data-wt-tab="chat" data-wt-end>' + esc(crAction(F).label) + '</button>' : "") :
    '<button type="button" class="btn primary" data-cf-draft="' + esc(z.key) + '" data-cf-place="' + esc(F.place) + '">' +
      (z.kind === "chk" ? "내 답 쓰기" : z.last || F.report ? "대조 요청 초안 열기" : "이 단계 진행 초안 열기") + '</button>';
  return '<div class="cf-help"><p><b>남은 확인</b> ' + esc(plan.gap) + '</p><p><b>' + plan.who + '</b> ' + esc(plan.todo) + '</p>' + personal + btn + '</div>';
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-cf-draft]");
  if (!b || view() !== "cell" || S.wk) return;
  const c = course(), x = c && cellBy(c,S.cell);
  if (!x || placeCell(c,x) !== b.dataset.cfPlace || WT.cur() !== b.dataset.cfPlace) return;
  const F = crFlow(c,x), z = F.steps.find(z => z.key === b.dataset.cfDraft);
  const plan = z && crStepPlan(F,z);
  if (!plan || ["me","run","stop"].includes(F.mode)) return;
  WT.fill(F.place, plan.draft, {append:true, send:false});
});
function crActionFiles(F){
  const f = F.focus;
  return (f?.files.length ? '<div class="cf-proofs"><b>이번 단계 근거</b>' +
    WM.cards(f.files,"cfnow|" + F.place + "|" + f.key,3) + '</div>' : "") + crReportNotes(F);
}
function crActionHtml(F, a){
  const f = F.focus, opts = F.me[0]?.opts, fact = crFact(f) || F.ev.got?.text;
  const row = (name, value) => value ? `<p><b>${name}</b> ${esc(cfPlainText(value))}</p>` : "";
  return `<div class="cf-action">
    ${row("이어서 할 곳", a.where)}
    ${row(a.who, a.text)}
    ${opts?.length ? row("선택지", opts.join(" / ")) : ""}
    ${row(...crWorkAt(F, f))}
    ${f ? row("실습 내용", f.n + ". " + f.name) : ""}
    ${row(f?.last ? "이 단계에서 한 일" : "최근 결과", cut(fact || "", 160))}
    ${f?.last && F.ev.got?.text !== f.last.fact ? row("최근 결과", cut(F.ev.got?.text || "",140)) : ""}
    ${!fact && F.mode === "idle" ? row("만들 결과", cut((F.x.out || [])[0] || "", 100)) : ""}
  </div>`;
}
/* 위 상태 줄 하나 — 실제로 지금 돌고 있나 · 누구를 기다리나 */
function crFlowBanner(F){
  const f = F.focus, at = f ? `교안 순서상 이번 단계는 ${f.n}. ${f.name}` : "";
  const a = crAction(F);
  const B = {
    run: ["run", "● Brainy 실행 중", F.doing ? "지금: " + F.doing : "어느 단계를 했는지는 끝나면 진행.md 기록으로 붙어요"],
    me: ["me", `✋ 내 차례 ${F.me.length}`, [a.where + " · " + a.text, ...(F.me[0]?.opts || [])].join(" / ")],
    stop: ["stop", "■ 멈춤", (F.why ? F.why + " — " : "") + "▶ 진행으로 이어서 해요"],
    done: ["done", F.listen ? "✓ 들었어요" : "✅ 이 칸 끝", F.report ? "보고서는 아래 「보고서」에 있어요" : ""],
    met: ["met", "교안 요구 다 맞춤 · 끝 표시 전", F.report ? "보고서를 읽고 맞으면 「내가 끝냈어요」를 눌러요" : "「보고서 써 줘」로 대조표를 받고 끝 표시해요"],
    listen: ["idle", "🎧 듣기 칸", F.replied ? "요약을 받았어요 — 들었으면 「들었어요」를 눌러요" : "3줄 요약을 듣고 「들었어요」를 눌러요"],
    idle: ["idle", F.logs.length || F.report ? "기록 있음 · 지금은 대기" : "실행 안 함", f ? (f.who === "me" ? at + " — 확인 질문은 내가 답해요 · " + a.text : at + " — " + a.where + " · " + a.text) : "▶ 진행을 누르면 Brainy가 시작해요"],
    empty: ["idle", "실행 안 함 · 교안 요구 줄이 아직 없어요", "지도 카드에 요구가 생기면 단계로 보여요"],
    skipcell: ["skip", "⏭ 넘긴 칸", "쓰지 않는 도구라 넘겼어요"],
    merged: ["skip", "↪ 다른 칸과 합친 칸", "같은 실습을 다른 칸에서 함께 해요"]
  }[F.mode];
  const why = B[2];
  const btn = F.mode === "me" ? `<button type="button" class="btn sm" data-wt-tab="chat" data-wt-end>${esc(a.label)} →</button>` : "";
  return `<div class="cf-st ${B[0]}" role="status"><p><b>${esc(B[1])}</b></p>${why ? `<p class="cf-why">${esc(why)}</p>` : ""}${btn}</div>`;
}
/* 맨 위 근거 — 확인한 결과 · 기록된 다음 단계 · AI 초안(확인 전) · 열 수 있는 근거 파일. 어느 단계에도 붙이지 않는다 */
function crEvidenceHtml(F){
  const E = F.ev, src = o => `<span class="cf-src2">${esc([o.src, o.when].filter(Boolean).join(" · "))}</span>`;
  const dr = E.drafts.length ? `<ul class="cf-drl">${E.drafts.map(d => { const st = d.state.split(/\s*·\s*/).filter(p => p && !/^기준판/.test(p));
    return `<li><span class="cf-tag">${esc(st[0] || "확인 전")}</span> <b>${esc(cut(d.title, 80))}</b>${st.length > 1 ? `<span class="cf-sub">${esc(st.slice(1).join(" · "))}</span>` : ""}${d.sum ? `<span class="cf-sum">${esc(d.sum)}</span>` : ""}</li>`; }).join("")}</ul>` : "";
  let h = "";
  if (E.got) h += `<div class="cf-evr got"><p class="cf-lb">확인한 결과 ${src(E.got)}</p><p>${esc(cut(E.got.text, 320))}</p></div>`;
  if (E.next) h += `<div class="cf-evr nx"><p class="cf-lb">기록된 다음 단계 ${src(E.next)}</p><p>${esc(cut(E.next.text, 320))}</p></div>`;
  if (!E.real && !E.next) h += `<p class="cf-none">아직 확인한 결과 기록이 없어요${E.drafts.length ? " — 아래는 AI 초안이라 확인 전이에요." : " — Brainy가 단계를 끝내면 결과 폴더 「진행.md」에 붙어요."}</p>`;
  if (dr) h += E.real ? `<details class="cf-loose"><summary>AI 초안 ${E.drafts.length} · 확인 전</summary>${dr}</details>` : `<div class="cf-evr dr"><p class="cf-lb">AI 초안 · 확인 전 ${E.drafts.length}</p>${dr}</div>`;
  if (E.files.length) h += `<p class="cf-lb">근거 파일 ${E.files.length} · 눌러서 열기</p>` + WM.cards(E.files, "cfe|" + F.place, 6) + (E.files.length > 6 ? `<p class="cf-meta">+${E.files.length - 6}개 더 — 아래 「만든 것」</p>` : "");
  return `<div class="cf-ev" aria-label="근거">${h}</div>`;
}
/* 한눈에 — 단계 단추 줄 (광고 실습 ad-track 과 같은 생각). 누르면 그 단계를 펼친다. 넘치면 줄을 바꾼다 */
function crFlowTrack(F){
  if (!F.steps.length) return "";
  return `<ol class="cf-track" aria-label="교안 단계 — 누르면 그 단계 자세히">${F.steps.map(z => {
    const [cls, mk, word] = crStepState(F, z);
    return `<li class="${cls}"><button type="button" class="cf-go" data-cf-go="${esc(F.place + "|" + z.key)}" aria-label="${esc(z.n + ". " + z.name + " — " + word)}" title="${esc(z.n + ". " + z.name + " — " + word)}"><span class="cf-o" aria-hidden="true">${esc(mk)}</span><span class="cf-l" aria-hidden="true">${esc(z.name)}</span><span class="cf-state" aria-hidden="true">${esc(word.split(" · ")[0])}</span></button></li>`;
  }).join("")}</ol>`;
}
const CF_OPEN = {};   // 펼친 단계 — 진행 칸은 자료가 올 때마다 다시 그려지므로 동욱이 펼치고 접은 것을 기억해 둔다
document.addEventListener("toggle", e => { const d = e.target; if (d && d.dataset && d.dataset.cfk) CF_OPEN[d.dataset.cfk] = d.open; }, true);
/* 점 줄 · 머리 단추 → 그 단계 펼쳐 보이기 (머리 단추는 폰에서 진행 탭으로 먼저 넘긴다 — WT 가 다시 그린 뒤에 찾는다) */
document.addEventListener("click", e => {
  if (e.target.closest("[data-cf-top]")) {
    document.getElementById("wt-side")?.scrollTo(0,0);
    document.querySelector("#wt-side .cf-return")?.focus({preventScroll:true});
    return;
  }
  const b = e.target && e.target.closest && e.target.closest("[data-cf-go]"); if (!b) return;
  const k = b.dataset.cfGo; CF_OPEN[k] = true;
  const go = () => {
    const d = Array.from(document.querySelectorAll("details[data-cfk]")).find(n => n.dataset.cfk === k && n.offsetParent !== null) ||
      Array.from(document.querySelectorAll("details[data-cfk]")).find(n => n.dataset.cfk === k);
    if (!d) return;
    d.open = true;
    d.querySelector("summary")?.scrollIntoView({ block: "start" });
    const s = d.querySelector("summary"); if (s) s.focus({ preventScroll: true });
  };
  requestAnimationFrame(() => requestAnimationFrame(go));
});
function crFlowRow(F, z){
  const [cls, mk, word] = crStepState(F, z), k = F.place + "|" + z.key, open = k in CF_OPEN ? CF_OPEN[k] : z === F.focus;
  const p = z.parts, last = z.last;
  const sub = last ? `<span class="cf-sub"><time>${esc(last.time)}</time> ${esc(cut(crFact(z), 90))}</span>`
    : z.kind === "chk" ? `<span class="cf-sub">${z.qn}/${z.qN} 답함</span>`
    : !z.done && !z.off && p.checks.length ? `<span class="cf-sub">확인: ${esc(cut(p.checks.map(cfPlainText).join(" → "), 80))}</span>` : "";
  const recs = z.recs.length ? `<details class="cf-loose"><summary>진행 기록 ${z.recs.length}</summary><ul class="cf-rec">${z.recs.slice().reverse().map(r => `<li><time>${esc(r.time)}</time> ${esc(r.fact)}${r.file ? ` <span class="cf-file">· ${esc(r.file)}</span>` : ""}</li>`).join("")}</ul></details>`
    : z.done ? `<p class="cf-none">볼트 지도 카드에 체크된 단계예요 — 진행.md 기록은 없어요.</p>` : "";   // 기록 없음은 위 근거 칸에서 한 번만 말한다
  const [label, source] = crStepSource(z);
  const body = (source ? `<p><b>${esc(label)}</b> ${esc(source)}</p>` : "") + crStepHelp(F,z) +
    (p.checks.length && (z.kind === "chk" || !F.focus || z.done || z.off || z.tog) ? `<p class="cf-lb">${z.kind === "chk" ? "확인 질문" : "확인할 것"}</p><ol class="cf-chain">${p.checks.map(q => `<li>${inline(q)}</li>`).join("")}</ol>` : "") +
    (p.cmds.length ? `<p class="cf-lb">명령</p>${p.cmds.map(q => `<pre class="cf-cmd"><code>${esc(q.c)}</code></pre>${q.note ? `<p class="cf-note">${esc(q.note)}</p>` : ""}`).join("")}` : "") +
    (z.tog ? '<p class="cf-who">볼트에 적는 중</p>' : "") + recs +
    (z.files.length ? WM.cards(z.files, "cf|" + F.place + "|" + z.key, 6) : "") +
    (z.kind === "req" && p.full && (p.long || p.name !== p.full) ? `<details class="cf-src"><summary>교안 원문</summary><p>${inline(z.it.t)}</p></details>` : "");
  return `<li class="cf-s ${cls}"><details data-cfk="${esc(k)}"${open ? " open" : ""}><summary><span class="cf-o" aria-hidden="true">${esc(mk)}</span><span class="cf-m"><span class="cf-top"><b class="cf-t">${esc(z.n + ". " + z.name)}</b><span class="cf-b">${esc(word)}</span></span>${sub}</span></summary><div class="cf-d">${body}</div></details></li>`;
}
/* 칸 작업실 오른쪽 「진행」 맨 위 — 상태 줄 · 근거 · 단계 단추 줄 · 단계 목록(펼치면 근거) */
function crFlowHtml(c, x, F){
  F = F || crFlow(c, x);

  if (F.listen || !F.steps.length) return `<section class="cf" aria-label="진행 지도"><h3 class="cf-h">진행 지도</h3>${crFlowBanner(F)}${crEvidenceHtml(F)}</section>`;
  const rec = F.recN ? `<p class="cf-meta">진행.md 기록이 붙은 단계 ${F.recN}개</p>` : "";
  const loose = F.loose.length ? `<details class="cf-loose"><summary>단계에 안 붙은 기록 ${F.loose.length}</summary><ul class="cf-rec">${F.loose.slice().reverse().map(r => `<li><time>${esc(r.time)}</time> ${esc(r.step)}</li>`).join("")}</ul></details>` : "";
  const f = F.focus, [label, source] = crWorkAt(F, f);
  const summary = f ? `<div class="cf-work"><strong>${esc(f.n + ". " + f.name)}</strong>
    <p><b>${esc(label)}</b> ${esc(source)}</p>
    ${f.last ? `<p><b>한 일</b> ${esc(cut(crFact(f),160))}</p>` : ""}
    ${F.ev.got?.text && F.ev.got.text !== f.last?.fact ? `<p><b>최근 결과</b> ${esc(cut(F.ev.got.text,140))}</p>` : ""}
    ${F.ev.next?.text ? `<p><b>기록된 다음 할 일</b> ${esc(cut(F.ev.next.text,140))}</p>` : F.next ? `<p><b>교안 다음 단계</b> ${esc(F.next.name)}</p>` : ""}
    ${crReportNotes(F)}</div>` : "";
  return `<section class="cf cf-board" aria-label="진행 지도">
    <div class="cf-overview"><div class="cf-toolbar"><h3 class="cf-h">진행 지도</h3>
      <button type="button" class="btn cf-expand" data-wt-tab="side" data-cf-top>전체 흐름 보기 ↗</button>
      <button type="button" class="btn cf-return" data-wt-tab="chat">대화로 돌아가기</button></div>
      ${crFlowBanner(F)}${summary}${crFlowTrack(F)}
    </div>
    <div class="cf-steps"><h3 class="cf-h">단계별 결과와 남은 일</h3><ol class="cf-list">${F.steps.map(z => crFlowRow(F, z)).join("")}</ol></div>
    <div class="cf-records">${rec}${crEvidenceHtml(F)}${loose}<p class="cf-meta">✓ 완료는 볼트 체크로만 바뀌어요 — 체크는 아래 「할 일」에서.</p></div>
  </section>`;
}
/* 작게 한 줄 — 대화가 빈 시작 카드 · 지금 탭 「지금 할 칸」. 상태 줄 · 점 줄은 진행 칸에만(데스크톱에서 두 번 보이지 않게 · 폰 첫 화면을 적게).
   more: 폰에서 진행 탭으로 넘기는 단추(넓은 화면은 숨김) */
function crFlowMini(c, x, o){
  o = o || {};
  const F = crFlow(c, x);
  if (F.listen || !F.focus) return "";
  const nx = `<span><b>이번 단계</b> ${esc(F.focus.n + ". " + F.focus.name)}</span>` + (F.next ? `<span><b>그다음</b> ${esc(F.next.n + ". " + F.next.name)}</span>` : "");
  return `<div class="cf cf-mini"><p class="cf-nx">${nx}</p>${o.more ? `<button type="button" class="btn sm cf-more" data-wt-tab="side" data-cf-go="${esc(F.place + "|" + F.focus.key)}">진행 단계 보기 →</button>` : ""}</div>`;
}
/* 칸을 바로 연 경우에도 첫 카드와 같은 전체 흐름으로 간다. */
function crFlowHead(c, x){
  const F = crFlow(c, x);
  if (F.listen || !F.steps.length) return "";
  const [label,value] = crStepSource(F.focus);
  const where = value ? `<span class="cf-at">${esc(label)} · ${esc(cut(value,42))}</span>` : "";
  return `<button type="button" class="cf-hn" data-wt-tab="side" data-cf-top>전체 흐름 보기${F.focus ? " · " + esc(cut(F.focus.name, 16)) : ""} ›${where}</button>`;
}
/* 머리의 칸 상태 알약 — 지도 상태 「하는 중」은 시작한 칸이라는 뜻일 뿐이라, 지금 실제로 돌지 않으면 「시작한 칸」으로 (12-27 검수 ②) */
function crHeadPill(c, x, st, flow){
  const wait = c.tasks?.length && crCellWait(c,x);
  if (wait && (flow || crFlow(c,x)).mode !== "run") return pill("wait") + '<span class="wait-note">' + esc(wait) + '</span>';
  if (st !== "doing" && st !== "todo") return pill(st);
  const F = flow || crFlow(c, x);
  if (F.mode === "run") return pill("doing");
  if (st === "todo" && !F.logs.length && !F.report) return F.mode === "me" ? "" : pill(st);
  if (st === "todo") return '<span class="pill doing">작업 기록 있음</span>';
  return `<span class="pill doing" title="지도 상태: 시작했고 아직 남은 칸 — 지금 실행 중은 아님">⏳ 시작한 칸</span>`;
}
