/* ── 「역할」 탭 — 스킬마다 무슨 일을 하고, 언제 돌고, 결과가 어디에 쌓이나 (build.py 가 hub.html 에 끼움) ──
   2026-12-04 동욱 「지도로 정리했다 하는 거 직관적으로 이해가 안 가, 어떤 스킬인지 스킬이 어떤 역할하는지도 이해 안 가」
   → 선이 엉킨 네 칸 지도를 버리고, 흐름별로 스킬을 한 줄씩: 「⏰ 언제/💬 어떻게 부르나 → 하는 일 → 📊 결과 보는 곳」.
   쉬운 말(does·in·out·say)은 정본 JSON skills.roles → 맥 hub_app.py 가 skill.role 로 싣는다. 없으면 SKILL.md 첫 문장.
   마디를 누르면 그 자리에서 펼쳐 자세히(받는 것·만드는 것·흐름 앞뒤·같이 부르는 스킬)를 보여 준다(#map/<이름표>). 다시 누르면 접힌다. */
const schedOf = skillId => scheds().filter(x => x.skill === skillId);
/* 흐름 하나에 나오는 스킬 — 단계의 스킬 + 예약 단계가 돌리는 스킬, 나온 순서대로 */
function flowSkills(w){
  const out = [];
  (w.steps || []).forEach(st => {
    let k = st.ref.startsWith("skill:") ? st.ref : "";
    if (st.ref.startsWith("sched:")) { const x = scheds().find(s => "sched:" + s.id === st.ref); if (x && x.skill) k = "skill:" + x.skill; }
    if (k && skills().some(s => "skill:" + s.id === k) && !out.includes(k)) out.push(k);
  });
  return out;
}
/* 흐름에서 이 마디 바로 앞·뒤 단계 (동욱 칸도 그대로 보여 준다 — 어디서 내가 고르는지 보이게) */
function flowNeighbors(key){
  const out = [];
  flows().forEach(w => {
    const st = w.steps || [];
    st.forEach((x, i) => { if (x.ref !== key && !(x.ref.startsWith("sched:") && (scheds().find(s => "sched:" + s.id === x.ref) || {}).skill === key.slice(6))) return;
      out.push({ w, i, prev: st[i - 1], cur: x, next: st[i + 1] }); });
  });
  return out;
}
const stepChip = st => { if (!st) return ""; const n = node(st.ref); return `<button type="button" class="chipn" ${n.kind === "me" ? "disabled" : `data-node="${esc(st.ref)}"`}>${kdTag(n.kind)}${esc(st.t)}</button>`; };
const appNames = ids => ids.map(id => (apps().find(a => a.id === id) || { name: id }).name);

/* 스킬 한 줄 — 「언제 → 하는 일 → 결과」 */
function skillRow(key){
  const n = node(key), s = n.obj || {}, r = s.role || {}, open = S.sel === key;
  const sc = schedOf(n.id), ap = s.apps || [];
  const when = sc.length ? sc.map(x => `<span class="ch sched">⏰ ${esc(x.when)} 자동</span>`).join("") : r.say ? `<span class="ch say">💬 「${esc(r.say)}」</span>` : `<span class="ch say">💬 말로 부름</span>`;
  const to = ap.length ? appNames(ap).map(nm => `<span class="ch app">📊 ${esc(nm)}</span>`).join("") : `<span class="ch none">볼트 노트에 남음</span>`;
  let more = "";
  if (open) {
    const nb = flowNeighbors(key), uses = (s.uses || []).map(u => "skill:" + u).filter(k => skills().some(x => "skill:" + x.id === k));
    const kv = (k, v) => v ? `<div class="kv"><span>${k}</span><p>${v}</p></div>` : "";
    const lf = [r.does && "하는 일: " + r.does, r.in && "받는 것: " + r.in, r.out && "만드는 것: " + r.out, r.say && "부르는 법: 「" + r.say + "」라고 말한다", sc.length && "예약: " + sc[0].when + "에 알아서 돈다"].filter(Boolean);
    more = `<div class="more" data-learnpick data-learntitle="${esc(n.name)}">
      ${kv("받는 것", esc(r.in || ""))}${kv("만드는 것", esc(r.out || ""))}
      ${kv("부르는 법", (r.say ? `「${esc(r.say)}」라고 말하면 돌아요` : "") + (sc.length ? `${r.say ? " · " : ""}예약 「${esc(sc[0].name)}」이 ${esc(sc[0].when)}에 알아서 돌려요` : ""))}
      ${nb.map(x => kv(`${esc(x.w.name)}<br>${x.i + 1}단계`, `<span class="seq">${x.prev ? stepChip(x.prev) + `<i aria-hidden="true">›</i>` : `<em>처음</em><i aria-hidden="true">›</i>`}<b class="here">${esc(x.cur.t)}</b>${x.next ? `<i aria-hidden="true">›</i>` + stepChip(x.next) : `<i aria-hidden="true">›</i><em>끝</em>`}</span>`)).join("")}
      ${uses.length ? kv("같이 부르는 스킬", `<span class="links2">${uses.map(k => `<button type="button" class="chipn" data-node="${esc(k)}">${kdTag("skill")}${esc(node(k).name)}</button>`).join("")}</span>`) : ""}
      ${kv("원래 설명", `<span class="muted">${esc(s.desc || "")}</span> <code>${esc(n.id)}</code>`)}
      <div class="btns">${lf.length ? LN.btn({ t: n.name + " — 스킬이 하는 일", flow: lf, src: "역할 지도 · " + n.name, why: "일을 맡길 때 어느 스킬이 무엇을 하는지 바로 떠오르게", ask: "「" + n.name + "」 스킬은 무엇을 받아 무엇을 만드는지 설명해 봐" }) : ""}${askBtn(`스킬 ${n.id}(${n.name})가 최근에 언제 돌았는지, 무엇을 만들었는지 짧게 알려 줘.`, "✦ Brainy에게 최근 결과 묻기")}${r.say ? askBtn(r.say, `💬 「${r.say}」 보내기`, "primary") : ""}</div></div>`;
  }
  return `<div class="sk ${open ? "open" : ""}" data-key="${esc(key)}"><button type="button" class="skh" data-node="${esc(key)}" aria-expanded="${open}">
      <span class="kd skill" aria-hidden="true">S</span><span class="tx"><b>${esc(n.name)}</b><span>${esc(r.does || s.desc || "")}</span></span><span class="tg" aria-hidden="true">${open ? "−" : "+"}</span></button>
    <div class="chain">${when}<i aria-hidden="true">→</i><span class="ch skill">S 스킬이 일함</span><i aria-hidden="true">→</i>${to}</div>${more}</div>`;
}
/* 흐름 카드 — 위에 단계 순서 한 줄, 아래에 그 흐름의 스킬들 */
function roleFlow(w, shown){
  const ks = flowSkills(w).filter(k => !shown.has(k)); ks.forEach(k => shown.add(k));
  const strip = (w.steps || []).map((st, i) => `${i ? `<i aria-hidden="true">›</i>` : ""}<span class="st ${node(st.ref).kind}">${esc(st.t)}</span>`).join("");
  const again = flowSkills(w).filter(k => !ks.includes(k));
  return `<section class="card" id="rf-${esc(w.id)}"><div class="fhead"><div><h3>${esc(w.name)}</h3><p>${esc(w.goal || "")}</p></div></div>
    <div class="strip">${strip}</div>
    ${ks.map(skillRow).join("")}
    ${again.length ? `<p class="small muted again">위에서 본 스킬도 써요: ${again.map(k => `<button type="button" class="lnk" data-node="${esc(k)}">${esc(node(k).name)}</button>`).join(" · ")}</p>` : ""}</section>`;
}
function renderMap(){
  if (S.sel.startsWith("sched:")) { const x = node(S.sel).obj; S.sel = x && x.skill ? "skill:" + x.skill : ""; }   // 예약 줄은 따로 없다 — 그 예약이 돌리는 스킬 줄을 편다 (12-04 검증 중간 1)
  if (S.sel && !node(S.sel).obj) S.sel = "";
  const shown = new Set();
  const intro = `<section class="card"><h2>스킬은 Claude에게 맡기는 일 한 가지예요</h2>
    <div class="how"><span class="ch sched">⏰ 예약 · 정해진 시각에 알아서</span><span class="or">또는</span><span class="ch say">💬 내가 말로 부름</span><i aria-hidden="true">→</i><span class="ch skill">S 스킬이 일함</span><i aria-hidden="true">→</i><span class="ch app">📊 결과는 앱 화면에</span></div>
    <p class="small muted" style="margin-top:8px">아래는 흐름마다 쓰는 스킬이에요. 한 줄을 누르면 받는 것·만드는 것·앞뒤 단계가 펼쳐져요.</p></section>`;
  let h = intro;
  (D.groups || []).forEach(g => flows().filter(w => w.group === g.id).forEach(w => { h += roleFlow(w, shown); }));
  flows().filter(w => !(D.groups || []).some(g => g.id === w.group)).forEach(w => { h += roleFlow(w, shown); });
  const rest = skills().map(s => "skill:" + s.id).filter(k => !shown.has(k)).sort((a, b) => node(a).name.localeCompare(node(b).name, "ko"));
  if (rest.length) h += `<section class="card"><div class="fhead"><div><h3>그 밖의 스킬</h3><p>흐름에는 없지만 앱과 이어진 스킬 — 필요할 때 말로 불러요</p></div></div>${rest.map(skillRow).join("")}</section>`;
  // 결과를 보는 앱 · 에이전트 팀 — 누가 채우는지 한 줄씩
  h += `<section class="card"><h3 style="margin:0">결과를 보는 앱</h3>${apps().map(a => { const key = "app:" + a.id, by = skills().filter(s => (s.apps || []).includes(a.id)), open = S.sel === key;
    return `<div class="sk ${open ? "open" : ""}" data-key="${esc(key)}"><button type="button" class="skh" data-node="${esc(key)}" aria-expanded="${open}"><span class="kd app" aria-hidden="true">A</span><span class="tx"><b>${esc(a.name)} <span class="dot ${esc(a.state)}" aria-hidden="true"></span></b><span>${esc(a.what || a.line || "")}</span></span><span class="tg" aria-hidden="true">${open ? "−" : "+"}</span></button>
      <div class="chain">${by.length ? by.map(s => `<button type="button" class="lnk" data-node="skill:${esc(s.id)}">${esc(s.name || s.id)}</button>`).join(" · ") + " 이(가) 채워요" : `<span class="muted">스킬 없이 맥 동기화가 채워요</span>`}</div>
      ${open ? `<div class="more"><p class="small">${esc(a.line || "")}${a.state && a.state !== "ok" ? " · " + ST[a.state] : ""}</p><div class="btns">${openBtn(a)}${askBtn(`${a.name} 현황 정리해 줘 — 지금 숫자와 볼 것, 다음 한 걸음만.`, "✦ Brainy에게 묻기")}</div></div>` : ""}</div>`; }).join("")}</section>`;
  h += `<section class="card"><h3 style="margin:0">에이전트 팀</h3><p class="small muted">스킬을 묶어 한 사업·채널 일을 맡는 팀이에요</p>${agents().map(a => { const key = "agent:" + a.id, open = S.sel === key;
    return `<div class="sk ${open ? "open" : ""}" data-key="${esc(key)}"><button type="button" class="skh" data-node="${esc(key)}" aria-expanded="${open}"><span class="kd agent" aria-hidden="true">✦</span><span class="tx"><b>${esc(a.name)}</b><span>${esc([a.dept, a.state].filter(Boolean).join(" · ") || (a.id === "brainy" ? "볼트 전체를 아는 비서" : ""))}</span></span><span class="tg" aria-hidden="true">${open ? "−" : "+"}</span></button>
      ${open ? `<div class="more">${a.line ? `<p class="small">${esc(a.line)}</p>` : ""}<div class="btns"><button type="button" class="btn primary" data-who="${esc(a.id)}">✦ ${esc(a.id === "brainy" ? "Brainy와" : a.name + "과")} 이야기</button></div></div>` : ""}</div>`; }).join("")}</section>`;
  return h + foot();
}
/* 고른 줄로 스크롤 — 다른 탭·칩에서 넘어왔을 때만 (S.jump) */
function focusMap(){
  if (!S.jump || !S.sel) return;
  const el = document.querySelector(`.sk[data-key="${CSS.escape(S.sel)}"]`);
  if (!el) return;
  const head = document.querySelector("header"), hb = head && getComputedStyle(head).position !== "static" ? head.getBoundingClientRect().bottom : 0;
  const top = el.getBoundingClientRect().top + scrollY, room = innerHeight - hb - 90;   // 90 = 아래 탭 막대
  window.scrollTo(0, Math.max(0, el.offsetHeight < room ? top - hb - (room - el.offsetHeight) / 3 : top - hb - 8));   // 고정 머리 밑에 제목이 오게 (12-04 검증 중간 2)
}
