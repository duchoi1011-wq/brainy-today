/* 낯선 사람 스몰토크 10일 실전과 상황별 가이드. 교재는 맥에서 br.data/st10으로 올린 자료를 읽는다.
   교재가 안 왔으면(불러오는 중 · 서버에 없음 · 모양 틀림) 안내만 보이고 기록 · 쓰던 체크는 그대로 둔다. 한 번 받은 교재는 이 기기(br.cache.st10)에 두어 다음엔 바로 연다.
   주소(A · B 같은 틀, v = a | b):
     #<v>/st10                 10일 실전 — 날마다 해 볼 만한 것 · 내 기록 다시 보기
     #<v>/st10/day/<n>         그 날을 펼쳐 그 자리로        #<v>/st10/log   기록 자리로
     #<v>/st10/new[/<날>[/<상황>]]  해 본 단계 체크(날 0 = 안 정함)      #<v>/st10/rec/<id>  그 기록 다시 보기 · 고치기
     #<v>/st10/guide[/<상황>]  상황별 대화 가이드(그 상황을 펼쳐 그 자리로)
   저장: br.st10/<id> = { id, day:"YYYY-MM-DD", n:0~10, sit, place, steps:[단계 키], back, reply, memo, createdAt, updatedAt, ver } — 앱의 put()(기기 줄 → 서버) 그대로.
   지우기(앱 규칙 35): 고치기 칸 「이 기록 지우기」 → 확인 → del()(같은 기기 줄 · 실패하면 남아 다시) — 서버 문서째 지워 메모 · 직접 쓴 상황 글이 남지 않는다. 바로 「되돌리기」(직전 하나 · 같은 id).
   저장은 단계를 하나 이상 체크했을 때만(신호 보고 멈춤도 체크) — 해 본 시도만 남는다.
   점수 · 횟수 · 시간 · 성공 판정 · 하루 목표는 만들지 않는다. 체크 안 한 단계는 「못 한 것」으로 보이지 않게 기록엔 한 것만 적는다.
   쓰던 체크는 이 기기(br.st10d)에 두었다가 저장하면 지운다 — 다시 그려도 · 서버 글이 와도 안 사라지게. */
let ST10 = {}, ST10DS = null, ST10DS_ST = "", ST10_JUMP = "", ST10_UNDO = null;
const ST10_DRAFT = "br.st10d", ST10_CACHE = "br.cache.st10";
const st10Ok = v => !!(v && Array.isArray(v.steps) && v.steps.length && v.back && v.back.k && Array.isArray(v.replies) && Array.isArray(v.days) && v.days.length && Array.isArray(v.sits) && v.sits.length
  && v.sits.every(s => s && s.id && s.title) && v.days.every(d => d && Number.isInteger(d.n) && d.n >= 1 && d.n <= 10));
try { const c = JSON.parse(localStorage.getItem(ST10_CACHE) || "null"); if (st10Ok(c)) ST10DS = c; } catch (e) {}
/* 서버 br.data/st10 이 올 때(bigrock.html init) — 맞는 모양만 받는다. 없거나 틀리면 상태만 적고 이 기기에 있던 교재는 그대로 쓴다 */
function st10Data(v, fromCache){
  if (st10Ok(v)) { ST10DS = v; ST10DS_ST = "ok"; try { localStorage.setItem(ST10_CACHE, JSON.stringify(v)); } catch (e) {} return; }
  if (!v && fromCache) return;   /* 아직 서버 답 전 — 기다림 그대로 */
  ST10DS_ST = v ? "bad" : "none";
}
const st10D = () => ST10DS;
const st10Sit = id => (ST10DS && id && ST10DS.sits.find(s => s.id === id)) || null;
const st10Step = k => !ST10DS ? null : k === "back" ? ST10DS.back : ST10DS.steps.find(s => s.k === k) || null;
/* 교재가 아직 없을 때 — 무엇을 기다리는지 한 줄 · 기록은 그대로라는 말 */
function st10Wait(){
  const m = ST10DS_ST === "none" ? "스몰토크 교재가 아직 서버에 없어요 — 맥이 볼트 교재를 올리면 저절로 열려요."
    : ST10DS_ST === "bad" ? "받은 교재 모양이 맞지 않아 열지 않았어요 — 맥에서 교재 파일을 확인해 주세요."
    : "스몰토크 교재를 불러오는 중이에요 — 연결되면 저절로 열려요.";
  return `<section class="card stack tight st10-wait" role="status"><p><b>📘 ${esc(m)}</b></p><p class="tiny muted">교재를 기다리는 동안에도 기록과 쓰던 체크는 지워지지 않아요.</p></section>`;
}
const st10List = () => Object.values(ST10).filter(x => x && x.id).sort((a, b) => String(b.day || "").localeCompare(String(a.day || "")) || String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
const st10Where = x => { const s = x && st10Sit(x.sit); return s ? s.title : x && x.place ? x.place : x && x.sit ? (ST10DS ? "교재에 없는 상황" : "상황 이름은 교재가 오면 보여요") : "상황 안 적음"; };
const st10Md = d => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || ""); return m ? (+m[2]) + "/" + (+m[3]) : ""; };
/* 오늘의 제안 — 마지막으로 날을 정해 적은 기록의 다음 날(10 다음은 10). 오늘 날짜로 이미 적었으면 그 날 그대로 —
   같은 날 여러 상황을 체크해도 기본 일차가 넘어가지 않게. 제안일 뿐 막지 않는다 */
function st10Next(){
  const L = st10List().filter(x => +x.n >= 1).sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || ""))), last = ST10DS ? ST10DS.days.length : 10;
  if (!L.length) return 1;
  const t = L.find(x => x.day === dayKey());
  return Math.min(last, t ? +t.n : +L[0].n + 1);
}

/* 머리말 「← 」(br-v3-view.js v3Head) — 들어온 화면이 체크 칸(new · rec)이면 저장 · 취소로 이미 떠난 곳이라 쓰지 않고, 스몰토크 화면이면 이름을 붙인다 */
function st10Nav(nb){
  if (!nb) return null;
  const m = /^#[ab]\/st10(?:\/([^/]*))?/.exec(nb[0]); if (!m) return nb;
  if (m[1] === "new" || m[1] === "rec") return null;
  return [nb[0], m[1] === "guide" ? "가이드" : "스몰토크"];
}
/* ── 첫 화면(A · B) 바로가기 칸 ── */
function st10Entry(v){
  const ic = typeof vaSvg === "function" ? vaSvg("stranger") : "🧭";
  return `<section class="card st10-entry" aria-labelledby="st10-e-${v}"><div class="st10-erow"><span class="st10-ic" aria-hidden="true">${ic}</span><div class="st10-etx"><b id="st10-e-${v}">낯선 사람 스몰토크 · 10일 실전</b><span>상황별로 첫마디를 보고, 직접 해 본 단계만 체크해요.</span></div></div>
    <div class="btns"><a class="btn pri" href="#${v}/st10">10일 실전 체크</a><a class="btn" href="#${v}/st10/guide">상황별 가이드</a></div></section>`;
}

/* ── 그리기 — v3View 가 부른다(3판 자료 V3D 없어도 열린다) ── */
function st10View(v, r){
  const st = r.st || "";
  if (!ST10DS) {   /* 교재 대기 — 안내만. 쓰던 체크(br.st10d)는 지우지 않는다 */
    if (st === "guide" || st === "new" || st === "rec") return `<div class="stack st10">${st10Wait()}<div class="btns"><a class="btn pri" href="#${v}/st10">10일 실전 · 내 기록</a></div></div>`;
    st10Jump(st === "log" ? "st10-log" : ""); return st10Home(v, 0);
  }
  if (st === "guide") { st10Jump(r.sa ? "st10g-" + r.sa : ""); return st10Guide(v, r.sa); }
  if (st === "new" || st === "rec") return st10Form(v, r);
  st10Jump(st === "day" && r.sa ? "st10d-" + r.sa : st === "log" ? "st10-log" : "");
  return st10Home(v, st === "day" ? +r.sa : 0);
}
/* 깊은 주소로 처음 열 때만 그 자리로(다시 그릴 때마다 끌어당기지 않게) */
function st10Jump(id){
  if (!id || ST10_JUMP === location.hash) return;
  ST10_JUMP = location.hash;
  setTimeout(() => { const el = document.getElementById(id); if (!el) return; if (el.tagName === "DETAILS") el.open = true;
    const hd = document.getElementById("hd"), top = el.getBoundingClientRect().top + window.scrollY - ((hd ? hd.getBoundingClientRect().height : 56) + 12);
    window.scrollTo(0, Math.max(0, top)); }, 40);
}
const st10Pills = x => {
  if (!ST10DS) return `<span class="tiny muted">체크한 단계 이름은 교재가 오면 보여요</span>`;
  const P = (x.steps || []).map(st10Step).filter(Boolean).map(s => `<span class="pill ok">✓ ${esc(s.name)}</span>`);
  if (x.back) P.push(`<span class="pill st10-back">✋ ${esc(st10D().back.name)}</span>`);
  const rp = st10D().replies.find(q => q.k === x.reply); if (rp) P.push(`<span class="pill dash">상대: ${esc(rp.name)}</span>`);
  return P.length ? P.join(" ") : `<span class="tiny muted">체크한 단계 없음</span>`;
};
function st10Rec(v, x){
  return `<article class="st10-rec"><div class="st10-rh"><b>${esc(st10Md(x.day))} · ${esc(st10Where(x))}</b>${+x.n ? `<span class="tiny muted">${+x.n}일차</span>` : ""}<span class="sp"></span><a class="btn sm" href="#${v}/st10/rec/${encodeURIComponent(x.id)}" aria-label="${esc(st10Md(x.day) + " " + st10Where(x))} 기록 다시 보기 · 고치기">고치기</a></div>
    <div class="st10-pills">${st10Pills(x)}</div>${x.memo ? `<p class="st10-memo">${esc(x.memo)}</p>` : ""}</article>`;
}
function st10Home(v, openN){
  const G = st10D(), L = st10List(), nx = st10Next(), on = openN || nx;
  const days = !G ? "" : G.days.map(d => { const R = L.filter(x => +x.n === d.n);
    return `<details class="card st10-day" id="st10d-${d.n}" data-keep="st10d:${d.n}"${d.n === on ? " open" : ""}><summary><span class="st10-dn">${d.n}일차</span><b>${esc(d.title)}</b>${R.length ? `<span class="pill ok st10-has">기록 있음</span>` : ""}${d.n === nx && !openN ? `<span class="pill me">오늘의 제안</span>` : ""}</summary>
      <div class="stack tight"><p>${esc(d.tip)}</p>
      <p class="tiny muted">오늘 연습할 단계 · ${(d.focus || []).map(st10Step).filter(Boolean).map(s => esc(s.name)).join(" · ")}</p>
      <div class="st10-links" role="group" aria-label="${d.n}일 상황 가이드">${(d.sits || []).map(st10Sit).filter(Boolean).map(s => `<a class="chip" href="#${v}/st10/guide/${encodeURIComponent(s.id)}">📖 ${esc(s.title)}</a>`).join("")}</div>
      <div class="btns"><a class="btn pri" href="#${v}/st10/new/${d.n}">${d.n}일차 체크하기</a></div>
      ${R.length ? `<div class="stack tight">${R.map(x => st10Rec(v, x)).join("")}</div>` : ""}</div></details>`; }).join("");
  const loading = db && !LIVE.st10;
  return `<div class="stack st10">
    <section class="card stack tight st10-hero"><h2 class="lead">🧭 낯선 사람 스몰토크 · 10일 실전</h2>
      <p>상황을 고르고 내가 해 본 단계만 체크해요. 하루에 여러 상황을 남길 수 있어요.</p>
      <p class="st10-note">상대가 짧게 답하거나 대답이 없으면 거기서 멈추는 것도 잘한 거예요. </p>
      ${G ? `<div class="btns"><a class="btn pri" href="#${v}/st10/new/${nx}">＋ 해 본 것 체크하기</a><a class="btn" href="#${v}/st10/guide">📖 상황별 대화 가이드</a></div>` : ""}</section>
    ${G ? `<details class="card st10-steps"><summary><b>체크하는 단계</b><span class="tiny muted">순서대로 안 해도 돼요</span></summary><ol class="st10-ol">${G.steps.map(s => `<li><b>${esc(s.name)}</b> — ${esc(s.one)}</li>`).join("")}</ol><p class="st10-note">✋ ${esc(G.back.name)} — ${esc(G.back.one)}</p></details>
    <section class="stack tight"><h2 class="sec-t">10일 — 날마다 해 볼 만한 것 <span class="tiny muted">목표 아님 · 순서 자유</span></h2>${days}</section>` : st10Wait()}
    <section class="stack tight" id="st10-log"><h2 class="sec-t">내 기록 다시 보기</h2>
      ${ST10_UNDO ? `<div class="st10-undo" role="status"><span>「${esc(st10Md(ST10_UNDO.day))} · ${esc(st10Where(ST10_UNDO))}」 기록을 지웠어요</span><button type="button" class="btn sm" data-st10undo>되돌리기</button></div>` : ""}
      ${L.length ? L.map(x => st10Rec(v, x)).join("") : `<div class="card"><p class="sub">${loading ? "기록을 불러오는 중이에요…" : "아직 기록이 없어요. 해 본 게 있으면 「해 본 것 체크하기」로 남겨요."}</p></div>`}</section>
  </div>`;
}

/* ── 체크 · 고치기 ── */
function st10Blank(r){
  const n = Math.max(0, Math.min(10, Math.round(+r.sa || 0))), sit = r.sb && st10Sit(r.sb) ? r.sb : "";
  return { id: "", day: dayKey(), n, sit, place: "", steps: [], back: false, reply: "", memo: "" };
}
function st10Draft(key, base){ const d = lsGet(ST10_DRAFT, null); return d && d.key === key && d.rec ? Object.assign({}, base, d.rec) : base; }
function st10Form(v, r){
  const G = st10D(), isRec = r.st === "rec", x0 = isRec ? ST10[r.sa] : null;
  if (isRec && !x0) return `<div class="center card stack tight st10"><p class="lead">${db && !LIVE.st10 ? "기록을 불러오는 중이에요…" : "이 기록을 못 찾았어요"}</p><div class="btns"><a class="btn pri" href="#${v}/st10">10일 실전</a></div></div>`;
  const key = isRec ? "rec:" + x0.id : "new:" + (r.sa || "") + ":" + (r.sb || ""), x = st10Draft(key, isRec ? Object.assign({ steps: [] }, x0) : st10Blank(r));
  const own = !!x.own || (!x.sit && !!x.place), soft = x.reply === "short" || x.reply === "none" || x.reply === "watch";
  const chk = (k, name, one, on) => `<label class="st10-chk"><input type="checkbox" name="st10s" value="${esc(k)}"${on ? " checked" : ""}><span><b>${esc(name)}</b><small>${esc(one)}</small></span></label>`;
  return `<div class="stack st10"><form id="st10f" class="card stack st10-form" data-key="${esc(key)}" data-v="${v}" novalidate>
    <h2 class="lead">${isRec ? "기록 다시 보기 · 고치기" : "해 본 것 체크하기"}</h2>
    <p class="sub">직접 시도한 단계에만 표시해요.</p>
    <div class="st10-two"><label class="st10-fld"><span>날짜</span><input type="date" name="day" value="${esc(x.day || dayKey())}" max="${dayKey()}"></label>
      <label class="st10-fld"><span>훈련 일차</span><select name="n"><option value="0"${+x.n ? "" : " selected"}>일차 미지정</option>${G.days.map(d => `<option value="${+d.n}"${+x.n === d.n ? " selected" : ""}>${d.n}일차 · ${esc(d.title)}</option>`).join("")}</select></label></div>
    <label class="st10-fld"><span>어떤 상황이었나요</span><select name="sit"><option value=""${!x.sit && !own ? " selected" : ""}>고르지 않음</option>${x.sit && !st10Sit(x.sit) ? `<option value="${esc(x.sit)}" selected>교재에 없는 상황 · 그대로 둠</option>` : ""}${G.sits.map(s => `<option value="${esc(s.id)}"${x.sit === s.id ? " selected" : ""}>${esc(s.title)}</option>`).join("")}<option value="_own"${own ? " selected" : ""}>직접 쓰기</option></select></label>
    <label class="st10-fld" id="st10-own"${own ? "" : " hidden"}><span>직접 쓰기</span><input type="text" name="place" maxlength="60" value="${esc(x.place || "")}" placeholder="예: 동네 빵집 줄" autocomplete="off"></label>
    <fieldset class="st10-set"><legend>어디까지 해 봤나요 <span class="tiny muted">하나 이상 · 순서대로 안 해도 돼요</span></legend>
      <p class="tiny muted">말을 못 걸고 멈췄어도 「${esc(G.back.name)}」으로 남길 수 있어요.</p>
      ${G.steps.map(s => chk(s.k, s.name, s.one, (x.steps || []).includes(s.k))).join("")}
      ${chk("back", G.back.name, G.back.one, !!x.back)}</fieldset>
    <fieldset class="st10-set"><legend>상대 반응 <span class="tiny muted">선택</span></legend><div class="st10-opts">
      ${[{ k: "", name: "고르지 않음" }].concat(G.replies).map(q => `<label class="st10-opt"><input type="radio" name="reply" value="${esc(q.k)}"${(x.reply || "") === q.k ? " checked" : ""}><span>${esc(q.name)}</span></label>`).join("")}</div>
      <p class="st10-note" id="st10-soft"${soft ? "" : " hidden"}>상대의 반응을 보고 멈췄다면 그 행동도 체크해요.</p></fieldset>
    <label class="st10-fld"><span>한 줄 메모 <span class="tiny muted">느낀 점 · 다음에 해 볼 말 (선택)</span></span><textarea name="memo" rows="3" maxlength="400" placeholder="상대 이름 · 연락처 · 생김새는 적지 않아요">${esc(x.memo || "")}</textarea></label>
    <div class="btns"><button type="button" class="btn pri" data-st10save>${isRec ? "고친 것 저장" : "저장"}</button><button type="button" class="btn" data-st10cancel>${isRec ? "그대로 두기" : "취소"}</button><a class="btn" id="st10-glink" href="#${v}/st10/guide/${encodeURIComponent(st10Sit(x.sit) && !own ? x.sit : "")}"${st10Sit(x.sit) && !own ? "" : " hidden"}>📖 이 상황 가이드</a></div>
    ${isRec ? `<div class="btns st10-delrow"><button type="button" class="btn st10-del" data-st10del>이 기록 지우기</button></div>` : ""}
    ${isRec ? `<p class="tiny muted">처음 적은 때 ${esc(st10Md((x0.createdAt || "").slice(0, 10)) || "—")}${x0.updatedAt && x0.updatedAt !== x0.createdAt ? ` · 마지막으로 고친 때 ${esc(md(x0.updatedAt))} ${esc(hm(x0.updatedAt))}` : ""}</p>` : ""}
  </form></div>`;
}
function st10Read(f){
  const g = n => f.elements[n], sit = g("sit").value;
  return { day: /^\d{4}-\d\d-\d\d$/.test(g("day").value) ? g("day").value : dayKey(), n: Math.max(0, Math.min(10, +g("n").value || 0)),
    sit: sit === "_own" ? "" : sit, place: sit === "_own" ? String(g("place").value || "").trim().slice(0, 60) : "",
    steps: [...f.querySelectorAll('input[name="st10s"]:checked')].map(i => i.value).filter(k => k !== "back"),
    back: !!f.querySelector('input[name="st10s"][value="back"]:checked'),
    reply: (f.querySelector('input[name="reply"]:checked') || {}).value || "", memo: String(g("memo").value || "").trim().slice(0, 400) };
}
function st10Keep(f){
  const rec = st10Read(f), own = f.elements.sit.value === "_own";
  if (own) rec.place = String(f.elements.place.value || "").slice(0, 60);
  lsPut(ST10_DRAFT, { key: f.dataset.key, rec: Object.assign(rec, { own }) });
  const o = document.getElementById("st10-own"); if (o) o.hidden = !own;
  const s = document.getElementById("st10-soft"); if (s) s.hidden = !(rec.reply === "short" || rec.reply === "none" || rec.reply === "watch");
  const gl = document.getElementById("st10-glink"), gs = !own && st10Sit(f.elements.sit.value);   /* 상황을 고르면 그 상황 가이드로 */
  if (gl) { gl.hidden = !gs; gl.setAttribute("href", "#" + (f.dataset.v || "a") + "/st10/guide/" + (gs ? encodeURIComponent(gs.id) : "")); }
}
document.addEventListener("submit", e => { if (e.target && e.target.id === "st10f") e.preventDefault(); });   /* 칸에서 Enter — 화면을 다시 불러오지 않게 */
window.addEventListener("hashchange", () => { if (location.hash !== ST10_JUMP) ST10_JUMP = ""; });   /* 다른 화면에 갔다 같은 주소로 다시 오면 또 그 자리로 */
["change", "input"].forEach(t => document.addEventListener(t, e => { const f = e.target && e.target.closest && e.target.closest("#st10f"); if (f) st10Keep(f); }));
function st10Save(f){
  const v = f.dataset.v || "a", key = f.dataset.key, rec = st10Read(f), old = key.indexOf("rec:") === 0 ? ST10[key.slice(4)] : null;
  if (!st10D()) { toast("교재가 아직 안 와서 저장을 미뤘어요 — 쓰던 체크는 이 기기에 그대로 있어요"); return; }
  if (old) { const known = new Set(st10D().steps.map(s => s.k)); rec.steps = rec.steps.concat((old.steps || []).filter(k => !known.has(k) && k !== "back" && !rec.steps.includes(k))); }   /* 교재에 없는 예전 단계는 그대로 */
  if (f.elements.sit.value === "_own" && !rec.place) { toast("직접 쓰기 칸에 상황을 한 줄 적어 주세요"); return; }
  if (!rec.steps.length && !rec.back) { toast("해 본 단계를 하나 이상 체크해 주세요 — 말을 못 걸고 멈췄다면 「" + st10D().back.name + "」도 돼요"); return; }
  const now = nowIso(), x = Object.assign({}, old || {}, rec, { id: old ? old.id : "st" + uid(), createdAt: old ? old.createdAt || now : now, updatedAt: now, ver: st10D().ver || "" });
  delete x.own; ST10[x.id] = x; ST10_JUMP = ""; ST10_UNDO = null; try { localStorage.removeItem(ST10_DRAFT); } catch (e) {}
  put("br.st10/" + x.id, x);   /* 기기 줄에 먼저 · 서버가 받으면 줄에서 뺀다 — 실패해도 이 기기에 남아 다시 올린다 */
  toast(old ? "고쳤어요" : "기록했어요 — 아래 「내 기록」에서 다시 보거나 고칠 수 있어요");
  go("#" + v + "/st10" + (+x.n ? "/day/" + x.n : "/log"));
}
/* 지우기 — 확인(취소하면 그대로) → 화면 · 기기 줄에서 먼저 빼고 서버 문서째 지움. 실패하면 줄에 남아 연결되면 다시 지운다 */
function st10Del(f){
  const v = f.dataset.v || "a", key = f.dataset.key || "", id = key.indexOf("rec:") === 0 ? key.slice(4) : "", x = id && ST10[id];
  if (!x) return;
  if (!confirm(`「${st10Md(x.day)} · ${st10Where(x)}」 기록을 지울까요? 체크 · 메모 · 직접 쓴 상황이 서버에서도 지워져요. 바로 「되돌리기」로 되살릴 수 있어요.`)) return;
  ST10_UNDO = Object.assign({}, x); delete ST10[id]; ST10_JUMP = ""; try { localStorage.removeItem(ST10_DRAFT); } catch (e) {}
  del("br.st10/" + id);
  toast("지웠어요 — 「되돌리기」로 되살릴 수 있어요");
  go("#" + v + "/st10/log");
}
/* 직전에 지운 것 하나를 같은 id · 처음 적은 때 그대로 다시 저장 */
function st10Undo(){
  const x = ST10_UNDO; if (!x) return;
  ST10_UNDO = null; ST10[x.id] = x; put("br.st10/" + x.id, x);
  toast("되살렸어요"); render();
}
document.addEventListener("click", e => {
  const t = e.target; if (!t || !t.closest) return;
  if (t.closest("[data-st10undo]")) { e.preventDefault(); st10Undo(); return; }
  const s = t.closest("[data-st10save]"), c = t.closest("[data-st10cancel]"), dl = t.closest("[data-st10del]"); if (!s && !c && !dl) return;
  const f = t.closest("#st10f"); if (!f) return; e.preventDefault();
  if (dl) { st10Del(f); return; }
  if (s) { st10Save(f); return; }
  try { localStorage.removeItem(ST10_DRAFT); } catch (e2) {}
  go("#" + (f.dataset.v || "a") + "/st10");
});

/* ── 상황별 가이드 ── */
function st10Guide(v, gid){
  const G = st10D(), li = (a, cls) => `<ul class="st10-ul${cls ? " " + cls : ""}">${(a || []).map(t => `<li>${esc(t)}</li>`).join("")}</ul>`;
  const sit = s => { const w = s.warm || {}, sh = s.short || {}, no = s.none || {};
    return `<details class="card st10-gs" id="st10g-${esc(s.id)}" data-keep="st10g:${esc(s.id)}"${gid === s.id ? " open" : ""}><summary><b>${esc(s.title)}</b><span class="tiny muted">${esc(s.place || "")}</span></summary>
      <div class="stack tight st10-g">
        <h4>⏱ 말 걸기 좋은 때</h4>${li(s.when, "ok")}<h4>⏸ 지금은 말고</h4>${li(s.notNow, "no")}
        <h4>💬 첫마디</h4>${li(s.open, "say")}
        <div class="st10-ans st10-warm"><h4>상대가 잘 받아 주면</h4><p class="st10-k">① 반응</p>${li(w.react, "say")}<p class="st10-k">② 내 얘기 한 조각</p>${li(w.me, "say")}<p class="st10-k">③ 한 걸음 더</p>${li(w.more, "say")}</div>
        <div class="st10-ans st10-short"><h4>짧게 답하면</h4>${li(sh.react, "say")}<p class="st10-k">그다음</p><p>${esc(sh.back || "")}</p><p class="tiny muted">추가 질문은 여기서 멈춰요.</p></div>
        <div class="st10-ans st10-none"><h4>대답이 없거나 바빠 보이면</h4><p>${esc(no.back || "")}</p></div>
        <h4>👋 마무리</h4>${li(s.close, "say")}
        <h4>🚫 피할 말 · 행동</h4>${li(s.avoid, "no")}
        <div class="btns"><a class="btn pri sm" href="#${v}/st10/new/0/${encodeURIComponent(s.id)}">이 상황으로 체크하기</a></div></div></details>`; };
  return `<div class="stack st10 st10gd">
    <section class="card stack tight st10-hero"><h2 class="lead">📖 낯선 사람 스몰토크 가이드</h2>
      <p>상황마다 첫마디 → 상대 대답별 다음 말 → 마무리 · 피할 말이에요. 그대로 외우기보다 내 말투로 바꿔 써요.</p>
      <div class="btns"><a class="btn pri" href="#${v}/st10/new">＋ 해 본 것 체크하기</a><a class="btn" href="#${v}/st10">10일 실전</a></div></section>
    <nav class="card stack tight st10-jump" aria-label="상황 바로가기"><h3 class="sec-t">상황 바로가기 <span class="tiny muted">${G.sits.length}가지 · 누르면 그 상황이 펼쳐져요</span></h3>
      <div class="st10-links">${G.sits.map(s => `<a class="chip" href="#${v}/st10/guide/${encodeURIComponent(s.id)}"${gid === s.id ? ' aria-current="true"' : ""}>${esc(s.title)}</a>`).join("")}</div></nav>
    <section class="card stack tight"><h3 class="sec-t">기본 리듬</h3><ol class="st10-ol">${(G.rules || []).map(t => `<li>${esc(t)}</li>`).join("")}</ol></section>
    <section class="card stack tight"><h3 class="sec-t">상대 신호 읽기</h3><div class="st10-cols"><div><h4>이어가도 돼요</h4>${li(G.go, "ok")}</div><div><h4>여기서 멈춰요</h4>${li(G.stop, "no")}</div></div></section>
    <section class="card stack tight"><h3 class="sec-t">타이밍</h3><div class="st10-cols"><div><h4>말 걸기 좋은 때</h4>${li(G.timingGood, "ok")}</div><div><h4>피할 때</h4>${li(G.timingBad, "no")}</div></div></section>
    <section class="card stack tight"><h3 class="sec-t">어디서든 피할 말 · 행동</h3>${li(G.avoid, "no")}</section>
    <section class="stack tight"><h2 class="sec-t">상황별 <span class="tiny muted">누르면 펼쳐요</span></h2>
      ${G.sits.map(sit).join("")}</section>
  </div>`;
}

/* ── 모양 — 이 화면만(.st10) · 폰 글자 크게 · 누를 곳 44px ── */
(() => { if (document.getElementById("st10-css")) return; const s = document.createElement("style"); s.id = "st10-css"; s.textContent = `
.st10{font-size:16px;line-height:1.6}
.st10 .lead{margin:0}
.st10 p{margin:0}
.st10 .btns{display:flex;flex-wrap:wrap;gap:8px}
.st10 .btn{min-height:44px}
.v3 .st10 .btn.sm{min-height:44px}
.v3 .st10 .chip{min-height:44px;text-decoration:none}
.st10-note{background:var(--accent-weak,#eef4ff);color:var(--accent-ink,inherit);border-radius:10px;padding:10px 12px;font-size:15px}
.st10-entry{display:flex;flex-direction:column;gap:10px}
.st10-erow{display:flex;gap:10px;align-items:center}
.st10-ic{flex:none;display:inline-flex;width:40px;height:40px;align-items:center;justify-content:center;border-radius:12px;background:var(--fill,#f2f2f2)}
.st10-ic .ico{width:24px;height:24px}
.st10-etx{display:flex;flex-direction:column;min-width:0}
.st10-etx span{font-size:14px;color:var(--muted,#666)}
.st10-entry .btns{display:flex;flex-wrap:wrap;gap:8px}
.st10-entry .btn{min-height:44px;flex:1 1 140px;justify-content:center;text-align:center}
.st10 details>summary{min-height:44px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;cursor:pointer;list-style:none}
.st10 details>summary::-webkit-details-marker{display:none}
.st10 details>summary::after{content:"";width:8px;height:8px;flex:none;margin-left:auto;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);opacity:.55}
.st10 details[open]>summary::after{transform:rotate(-135deg)}
.st10 details[open]>summary{margin-bottom:10px}
.st10-dn{font-weight:700;color:var(--accent,inherit);min-width:2.6em}
.st10-links{display:flex;flex-wrap:wrap;gap:8px}
.st10-rec{border:1px solid var(--line,#ddd);border-radius:12px;padding:10px 12px;background:var(--surface,#fff);display:flex;flex-direction:column;gap:6px}
.st10-rh{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.st10-rh .sp{flex:1}
.st10-pills{display:flex;flex-wrap:wrap;gap:6px}
.st10-memo{white-space:pre-wrap;overflow-wrap:anywhere;color:var(--ink-2,inherit)}
.st10-ol,.st10-ul{margin:0;padding-left:1.3em;display:flex;flex-direction:column;gap:4px}
.st10-ul.say li{list-style:none;margin-left:-1.3em;padding:6px 10px;border-radius:10px;background:var(--fill,#f4f4f4)}
.st10-ul.no li::marker{content:"✕  ";color:var(--muted,#888)}
.st10-ul.ok li::marker{content:"✓  "}
.st10-g h4,.st10gd h4{margin:6px 0 2px;font-size:15px}
.st10-k{font-size:14px;font-weight:700;color:var(--muted,#666)}
.st10-ans{border-left:3px solid var(--line,#ddd);padding-left:10px;display:flex;flex-direction:column;gap:4px}
.st10-warm{border-color:var(--accent,#4a7)}
.st10-cols{display:grid;grid-template-columns:1fr;gap:10px}
@media (min-width:560px){.st10-cols{grid-template-columns:1fr 1fr}}
.st10-two{display:grid;grid-template-columns:1fr;gap:10px}
@media (min-width:480px){.st10-two{grid-template-columns:1fr 1fr}}
.st10-fld{display:flex;flex-direction:column;gap:4px;min-width:0}
.st10-fld>span{font-weight:700;font-size:15px}
.st10-fld input,.st10-fld select,.st10-fld textarea{font:inherit;font-size:16px;min-height:44px;width:100%;box-sizing:border-box;border:1px solid var(--line,#ccc);border-radius:10px;padding:8px 10px;background:var(--surface,#fff);color:var(--ink,inherit)}
.st10-set{border:0;padding:0;margin:0;display:flex;flex-direction:column;gap:8px;min-width:0}
.st10-set legend{font-weight:700;font-size:15px;margin-bottom:6px;padding:0}
.st10-chk{display:flex;gap:10px;align-items:flex-start;min-height:44px;padding:10px 12px;border:1px solid var(--line,#ddd);border-radius:12px;background:var(--surface,#fff);cursor:pointer}
.st10-chk input{width:22px;height:22px;flex:none;margin:2px 0 0}
.st10-chk span{display:flex;flex-direction:column;min-width:0}
.st10-chk small{font-size:14px;color:var(--muted,#666);line-height:1.45}
.st10-chk:has(input:checked){border-color:var(--accent,#4a7);background:var(--accent-weak,#eef7f0)}
.st10-opts{display:flex;flex-wrap:wrap;gap:8px}
.st10-opt{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px;border:1px solid var(--line,#ddd);border-radius:999px;background:var(--surface,#fff);cursor:pointer}
.st10-opt input{width:18px;height:18px;margin:0}
.st10-opt:has(input:checked){border-color:var(--ink,#222);font-weight:700}
.st10-back{background:var(--accent-weak,#eef4ff)}
.st10 [hidden]{display:none!important}
.st10-undo{display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:space-between;border:1px solid var(--line,#ddd);border-radius:12px;padding:8px 12px;background:var(--accent-weak,#eef4ff)}
.st10-delrow{justify-content:flex-end}
.st10 .btn.st10-del{color:var(--bad,#b3261e);border-color:currentColor;background:transparent}
.st10-jump .chip[aria-current]{font-weight:700;border-color:var(--ink,#222)}
`; document.head.appendChild(s); })();
