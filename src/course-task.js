/* ── 지금 태스크 — 완료 기준 체크·상태 바꾸기 (build.py 가 course.html 에 끼움 · 2026-11-24 동욱 「볼트의 액션(3_Action 태스크)과 연동돼서 움직이도록」) ──
   볼트 태스크 노트가 정본이다. 앱은 누른 것을 문서 하나에 모아 보낸다 (광고 실습 앱과 같은 규약):
     taskwork/cr-<번호표> = { task: "T- 뺀 노트 이름", from: "강의 실습", status: "할일|진행|완료|보류"(안 바꿨으면 ""),
                             steps: { "<본문 체크칸 번호 = crit.box>": true|false }, log: [], synced: false, updatedAt }
   맥의 task_sync.py 가 노트 status·머리줄·로그·허브·실행 로그·데일리 노트에 적고 synced:true 로 바꾼다.
   그 뒤 노트가 바뀌어 cr.data/main 이 다시 오면 화면은 노트 그대로. 그 사이에는 누른 대로 먼저 보여 준다. */
let TW = {};   // 문서 id -> taskwork 문서 (강의 실습 것만)
const TW_UNSENT = lsGet("cr.tw.wait", {});   // 아직 저장소가 받았다고 답하지 않은 것: 문서 id -> 보낼 문서 (앱을 닫아도 남는다 — 지침 F25 · 11-25 재검증 중간 6)
const twId = t => "cr-" + memoId("t", t.name);
const twName = t => t.name.replace(/^T-/, "");
function twOf(t){ const d = TW[twId(t)]; return d && d.synced === false ? d : null; }   // 아직 노트에 안 들어간 것만
function critOn(t, k){ const d = twOf(t); return d && d.steps && d.steps[k.box] !== undefined ? !!d.steps[k.box] : k.done; }
function crWait(t){
  if (!t.followUp || ["완료","보류"].includes(crBase(t))) return "";
  const reason = TaskWait.reason(t.followUp);
  if (!reason) return "";
  const c = DATA.courses.find(c => c.tasks.includes(t));
  if (c && t.crit.some(k => {
    if (!k.cell || critOn(t,k)) return false;
    const id = placeCell(c,{key:k.cell});
    if (WT.cur() === id && WT.busy()) return true;
    const talk = TALKS[id];
    if (!talk) return false;
    const items = crWaitMe(id), chat = WT.state(talk, text => APV.test(text));
    if (items.some(it => !["볼 것","대조"].includes(it.k))) chat.k = "mine";
    return TaskWait.active(t, chat, DATA.updatedAt);
  })) return "";
  return reason;
}
function crCellWait(c, x){
  if (isListen(x) || cellOn(c, x) || ["merged","skip"].includes(x.st)) return "";
  const linked = c.tasks.filter(t => crBase(t) !== "완료" && t.crit.some(k => k.cell === x.key && !critOn(t,k)));
  const reasons = linked.map(crWait);
  return reasons.length && reasons.every(Boolean) ? [...new Set(reasons)].join(" / ") : "";
}
function taskStatus(t){ return crWait(t) ? "기다림" : crBase(t); }
function crBase(t){ const d = twOf(t); return (d && d.status) || t.status; }
function twListen(){
  if (!db) return;
  db.collection("taskwork").onSnapshot(snap => {
    const m = {};
    snap.docs.forEach(d => { if (d.exists && d.id.indexOf("cr-") === 0) m[d.id] = d.data(); });
    Object.entries(TW_UNSENT).forEach(([id, w]) => { if (m[id] && m[id].updatedAt > w.updatedAt) { delete TW_UNSENT[id]; lsPut("cr.tw.wait", TW_UNSENT); } else m[id] = w; });   // 못 보낸 것은 이 기기 것을 지킨다 — 다른 기기가 더 나중이면 그쪽
    TW = m;
    if (!snap.metadata.fromCache) Object.keys(TW_UNSENT).forEach(id => twPush(id));
    if (["now","map","book"].includes(view())) render();
  }, () => {});
}
function twChange(t, mutate){
  if (!db) { toast("아직 연결이 안 됐어요. 잠시 뒤 다시 눌러 주세요."); return; }
  const id = twId(t);
  const cur = JSON.parse(JSON.stringify(TW[id] || {}));
  if (cur.synced !== false) { cur.steps = {}; cur.status = ""; }   // 지난번 것은 이미 노트에 들어감 — 새로 시작
  cur.task = twName(t); cur.from = "강의 실습"; cur.steps = cur.steps || {}; cur.log = cur.log || [];
  mutate(cur);
  // 노트와 같아 보여도 빼지 않고 보낸다 — 노트 사본(cr.data)이 늦게 와서, 바꿨다 바로 되돌린 값이 「같음」으로 빠지면 노트가 앞 값으로 남는다 (광고 실습 11-28 검증 F2와 같은 문제). 같은 값이면 task_sync 가 그냥 넘어간다
  cur.synced = false; cur.updatedAt = nowIso();
  TW[id] = cur; TW_UNSENT[id] = cur; lsPut("cr.tw.wait", TW_UNSENT); render();
  twPush(id, true);
}
/* 못 보낸 것은 연결이 돌아올 때·30초마다 다시 (받침이 이 기기 사본을 먼저 바꾸므로 「보냈나」는 저장소 답으로만 안다 — 지침 F25) */
function twPush(id, say){
  const body = TW_UNSENT[id];
  if (!body || !db || twPush.busy[id]) return;
  twPush.busy[id] = 1;
  db.doc("taskwork/" + id).set(body).then(() => { twPush.busy[id] = 0; if (TW_UNSENT[id] === body) { delete TW_UNSENT[id]; lsPut("cr.tw.wait", TW_UNSENT); } else twPush(id); render(); if (say) toast("볼트 태스크 노트에 적는 중이에요 (몇 초)"); },
    () => { twPush.busy[id] = 0; if (say) toast("아직 못 보냈어요. 연결되면 다시 보내요."); });
}
twPush.busy = {};
window.addEventListener("online", () => setTimeout(() => Object.keys(TW_UNSENT).forEach(id => twPush(id)), 15500));   // 서버 소식을 먼저 받고
setInterval(() => Object.keys(TW_UNSENT).forEach(id => twPush(id)), 30000);
const TASK_ST = ["할일", "진행", "완료", "보류"];
function statusBtns(t){
  const now = crBase(t);
  return `<div class="chips" role="group" aria-label="태스크 상태" style="margin-top:8px;align-items:center"><span class="small muted" style="margin-right:2px">태스크 상태</span>${TASK_ST.map(s => `<button type="button" class="chip ${s === now ? "on" : ""}" data-tstatus="${s}" aria-pressed="${s === now}">${s}</button>`).join("")}</div>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-tbox],[data-tstatus]");
  if (!b) return;
  const c = course(), t = taskOf(c); if (!t) return;
  if (b.dataset.tbox !== undefined) {
    const k = t.crit.find(x => String(x.box) === b.dataset.tbox); if (!k) return;
    const on = critOn(t, k);
    return twChange(t, cur => { cur.steps[k.box] = !on; });
  }
  const s = b.dataset.tstatus;
  if (s === crBase(t)) return;
  if (s === "완료") {
    const left = t.crit.filter(k => !critOn(t, k)).length;
    if (!confirm(left ? `완료 기준 ${left}줄이 아직 체크 안 됐어요.\n그래도 이 태스크를 완료로 바꿀까요? (볼트 태스크 노트에 적혀요)` : "이 태스크를 완료로 바꿀까요? (볼트 태스크 노트에 적혀요)")) return;
  }
  twChange(t, cur => { cur.status = s; });
});
