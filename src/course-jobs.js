/* ── 맡긴 것 · 지금 하는 것 · 내 차례 · 쓰는 스킬·도구 — 강의 실습 (build.py 가 course.html 에 끼움)
   2026-12-05 동욱 「광고 실습 앱이나 이제 학습실 실외도 이 방향 똑같이 따라 가서 만들어 최대한 내가 뭘 하고 있는지 직접 진행 중을 확인하고
   컨펌 할 내용들을 너와 대화하면서 진행 하는 이 모든 방식이 다 다른 너가 실습 하면서 진행 되는 거에서 보여줘야돼」 · 검증 지침 §0.
   근거는 둘 — 같이 하기 대화 cr.talk/<자리> 전부(앱이 colls 로 이미 받는다) + 결과 폴더 미리보기 cr.data/media(진행.md 단계 · 보고서 · 만든 것).
   · 맡긴 것 = 동욱이 보낸 말 하나하나. 상태는 그 바로 다음 답으로 정한다(jobSt):
       답을 기다림(wait, 95분 안) = ● 하는 중 · 오류·「멈췄어요」·기다림이 95분 넘음 = ■ 멈춤 · 그 자리 마지막 답이 묻거나 고르게 함 = ✋ 내 결정 기다림 · 그 밖 = ✓ 끝남.
   · 내 차례 = 마지막 답의 ```ask 블록(확인 · 정할 것 · 대조 · 볼 것) · ```approve 블록 · 블록이 없으면 물음표로 끝난 마지막 줄
              + 끝 표시 안 한 칸의 보고서 + 그 칸을 연 뒤 새로 생긴 파일(cr.seen — 이 기기).
   · 지금 하는 것 = 하는 중인 일마다 자리 · 몇 분째 · 진행.md 단계(✓) + ● 지금(맥이 보낸 지금 동작이 있으면 그것, 없으면 진행.md 의 다음 단계) + ○ 끝나면 나오는 것.
   블록 모양은 Brainy 에게 보내는 규칙(course-talk.js crAskRule)과 여기 crMine 두 곳이 같이 안다. */
let TALKS = {}, CRM_AT = "";
let CR_SEEN = lsGet("cr.seen", {});   // 결과 폴더마다 이 기기에서 그 칸을 마지막으로 연 시각 — 그 뒤 생긴 파일 = 「새로 만든 것」
function talkListen(){
  if (!db) return;
  db.collection("cr.talk").onSnapshot(snap => {
    const o = {}; snap.docs.forEach(d => { if (d.exists) o[d.id] = d.data(); });
    TALKS = o;
    if (["now", "cell"].includes(view())) render();
  }, () => {});
}
const RUN_MAX = 24 * 3600000;   // 긴 일도 한도 없음(2026-12-09) — 맥이 답을 하루 둔다, 그보다 오래 기다림이면 멈춘 것
const ASK = /```ask\s*\n([\s\S]*?)\n?```/, APV = /```approve\s*\n([\s\S]*?)\n?```/;
const noBlocks = s => String(s || "").replace(/```(ask|approve|report|actions|choices)[\s\S]*?(```|$)/g, "").trim();
const firstLine = s => (noBlocks(s).split("\n").map(l => l.trim()).find(l => l && !/^[•\-]$/.test(l)) || "").replace(/^[•\-]\s*/, "");
const cut = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
const ago = iso => { const t = WM.toDate(iso); if (!t) return ""; const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? "방금" : m < 60 ? m + "분 전" : m < 1440 ? Math.floor(m / 60) + "시간 전" : Math.floor(m / 1440) + "일 전"; };
const hhmm = iso => { const t = WM.toDate(iso); return t ? `${t.getMonth() + 1}/${t.getDate()} ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}` : ""; };
const mins = iso => { const t = WM.toDate(iso); return t ? Math.max(0, Math.floor((Date.now() - t) / 60000)) : 0; };

/* 답 안의 「내 차례」 — ```ask 줄마다 하나(「확인: …」 「정할 것: 질문 · 후보 · 후보」 「대조: 요구 · 충족|미충족|확인 불가 · 근거」 「볼 것: 파일 이름 · 무엇을 보면 되나」),
   ```approve 는 승인 하나. 블록이 없으면 물음표로 끝난 마지막 줄을 확인 질문으로 본다 — Brainy 가 블록을 빠뜨려도 동욱 차례가 사라지지 않게 */
function crMine(text){
  text = String(text || ""); const L = [];
  const m = ASK.exec(text);
  if (m) m[1].split("\n").forEach(ln => {
    ln = ln.trim().replace(/^[•\-]\s*/, ""); if (!ln) return;
    const k = /^(확인|정할 것|대조|볼 것)\s*[:：]\s*(.+)$/.exec(ln);
    if (!k) { L.push({ k: "확인", t: ln }); return; }
    const p = k[2].split(/\s+·\s+/);
    L.push(k[1] === "정할 것" ? { k: "정할 것", t: p[0], opts: p.slice(1) } : k[1] === "대조" ? { k: "대조", t: p[0], st: p[1] || "", why: p.slice(2).join(" · ") } : k[1] === "볼 것" ? { k: "볼 것", t: p[0], why: p.slice(1).join(" · ") } : { k: "확인", t: k[2] });
  });
  const r = window.WT && WT.report ? WT.report(text).r : null;   // 공용 보고 블록(```report)의 정할 것 · 검토할 것도 내 차례로 (work-talk.js)
  const fx = r && WT.fixOf ? WT.fixOf(r) : null; if (fx && fx.you) L.unshift({ k: "할 것", t: fx.you });   // 막힘을 풀 내가 할 것 (보고 블록 fix · 2026-12-29)
  if (r) { (Array.isArray(r.decide) ? r.decide : []).forEach(d => d && d.q && L.push({ k: "정할 것", t: d.q, opts: Array.isArray(d.pick) ? d.pick : [] }));
    (Array.isArray(r.review) ? r.review : []).forEach(v => v && v.file && L.push({ k: "볼 것", t: String(v.file).split("/").pop(), why: v.look || "" })); }
  const a = APV.exec(text);
  if (a) { const tm = /제목\s*[:：]\s*(.+)/.exec(a[1]); L.push({ k: "승인", t: tm ? tm[1].trim() : "바꾸기 전에 승인이 필요해요" }); }
  if (!L.length && !r) {
    const last = noBlocks(text).split("\n").map(l => l.trim()).filter(Boolean).pop() || "";
    if (/[?？]\s*\)?\s*$/.test(last) || /(골라|정해|알려|답해|확인해) 주세요/.test(last)) L.push({ k: "확인", t: last.replace(/^[•\-]\s*/, "") });
  }
  return L;
}
/* 대조 결과 한 줄의 표시 — 색만으로 말하지 않게 글자 기호도 같이 */
const crCmp = s => /미충족/.test(s) ? ["miss", "✗ 미충족"] : /충족/.test(s) ? ["ok", "✓ 충족"] : ["unk", "? 확인 불가"];

/* 자리 — 칸 · 교과서 장 · 지금. 자리마다 그 자리로 가는 주소 */
function crPlaces(c){
  const M = {}; cellsOf(c).forEach(x => { M[placeCell(c, x)] = { kind: "cell", x, label: x.title, href: cellHref(c, x) }; });
  M[placeNow(c)] = { kind: "now", label: "이 강의 전체 (지금 탭)", href: "#now" };
  return id => M[id] || ((m => m ? { kind: "book", label: `교과서 ${+m[1] + 1}장`, href: "#book/" + m[1] } : null)(new RegExp("^" + c.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "-b(\\d+)$").exec(id)));
}
/* 내 말 짧게 — 앱이 붙인 앞말(/course-practice 강의 — · (교과서 …))은 뺀다 */
const crShort = (c, s) => cut(String(s || "").replace(new RegExp("^/course-practice\\s+" + c.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*—\\s*"), "").replace(/^\((교과서|[A-Z]?\d)[^)]*\)\s*/, ""), 70);
function jobSt(a, last){
  if (!a) return "stop";
  if (a.wait) return Date.now() - (WM.toDate(a.at) || 0) < RUN_MAX ? "run" : "stop";
  if (a.err) return "stop";
  return last && crMine(a.content).length ? "me" : "done";
}
const JOB = { run: ["doing", "● 하는 중"], me: ["me", "✋ 내 결정 기다림"], stop: ["stop", "■ 멈춤"], done: ["done", "✓ 끝남"] };
const jobPill = st => `<span class="pill job ${JOB[st][0]}">${JOB[st][1]}</span>`;
function crJobs(c){
  const where = crPlaces(c), out = [];
  Object.entries(TALKS).forEach(([id, v]) => {
    const w = where(id); if (!w) return;
    const T = Array.isArray(v.turns) ? v.turns : [];
    T.forEach((u, i) => {
      if (u.role !== "user") return;
      const a = T[i + 1] && T[i + 1].role === "assistant" ? T[i + 1] : null, last = !T.slice(i + 2).some(z => z.role === "assistant");
      out.push({ id, i, at: u.at, text: crShort(c, u.content), w, a, st: jobSt(a, last) });
    });
  });
  return out.sort((p, q) => String(q.at).localeCompare(String(p.at)));
}
const cellHref = (c, x) => `#cell/${encodeURIComponent(c.id)}/${encodeURIComponent(x.key)}`;
/* 이 자리 지금 내 차례인가 — 칸 작업실 위 줄 · 오른쪽 칸이 같이 쓴다 */
function crWaitMe(id){
  const T = ((TALKS[id] || {}).turns) || [], a = T[T.length - 1];
  return a && a.role === "assistant" && !a.wait && !a.err ? crMine(a.content) : [];
}
/* 지금 동작 — 맥이 보내는 지금 하는 일(공용 WT.live 가 생기면) · 대화 문서의 live · 없으면 빈 글 */
function crLive(j){
  const L = window.WT && WT.live ? (WT.live() || {})[j.id] : null;
  return (L && L.doing) || (j.a && j.a.live && j.a.live.doing) || "";
}

/* ── 맨 위 「내 차례」 — Brainy 가 나를 기다리는 것 전부 ── */
function crMineRows(c, jobs){
  const rows = [];
  jobs.filter(j => j.st === "me").forEach(j => {
    crMine(j.a.content).forEach(it => rows.push({ at: j.a.at, html: `<div class="mi"><span class="mk">${esc(it.k === "정할 것" ? "업무 선택" : it.k)}</span><div class="mb"><b>${esc(cut(it.t, 140))}</b>${it.opts && it.opts.length ? `<span class="small muted">고를 것: ${esc(it.opts.join(" · "))}</span>` : ""}${it.k === "대조" ? `<span class="small cmp ${crCmp(it.st)[0]}">${crCmp(it.st)[1]}${it.why ? " · " + esc(it.why) : ""}</span>` : it.why ? `<span class="small muted">${esc(it.why)}</span>` : ""}<span class="small muted">${esc(j.w.label)} · ${esc(ago(j.a.at))}</span></div><a class="btn mini primary" href="${esc(j.w.href)}">${it.k === "승인" ? "승인하러" : it.k === "볼 것" ? "보러" : it.k === "대조" ? "대조 보기" : "답하러"} →</a></div>` }));
  });
  practice(c).forEach(x => {
    const L = crMedia(c, x).filter(i => !WM.isLog(i)), rep = WM.report(L), dir = crDir(c, x), seen = CR_SEEN[dir] || "";
    if (rep && !cellOn(c, x)) rows.push({ at: rep.at, html: `<div class="mi"><span class="mk">검토</span><div class="mb"><b>「${esc(x.title)}」 보고서를 읽고, 맞으면 끝 표시를 해요</b><span class="small muted">요구 대조와 확인 질문 답이 들어 있어요 · ${esc(ago(rep.at))}</span>${WM.cards([rep], "crme|" + x.key, 1)}</div><a class="btn mini" href="${esc(cellHref(c, x))}">칸 열기 →</a></div>` });
    const wk = Date.now() - 7 * 864e5, fresh = L.filter(i => i !== rep && WM.toDate(i.at) > wk && String(i.at) > seen);
    if (fresh.length) rows.push({ at: fresh[0].at, html: `<div class="mi"><span class="mk">볼 것</span><div class="mb"><b>「${esc(x.title)}」에서 새로 만든 것 ${fresh.length}개</b><span class="small muted">Brainy가 결과 폴더에 둔 파일 — 눌러서 크게 봐요</span>${WM.cards(fresh.slice().sort((a, b) => String(b.at).localeCompare(String(a.at))), "crnew|" + x.key, 3)}</div><a class="btn mini" href="${esc(cellHref(c, x))}">칸 열기 →</a></div>` });
  });
  return rows.sort((a, b) => String(b.at).localeCompare(String(a.at)));
}
function crMineCard(c, jobs){
  const rows = crMineRows(c, jobs), run = jobs.some(j => j.st === "run");
  return `<section class="card mine${rows.length ? "" : " empty"}" aria-labelledby="mine-h"><h2 id="mine-h">✋ 내 차례${rows.length ? " · " + rows.length : ""}</h2>${rows.length ? rows.map(r => r.html).join("")
    : `<p class="small muted">지금 내가 답하거나 정할 것이 없어요.${run ? " Brainy가 하는 중이에요 — 아래 「지금 하는 것」." : " 다음 칸을 시작해요 — 아래 「지금 할 칸」."}</p>`}</section>`;
}

/* ── 「지금 하는 것」 — 하는 중인 일마다 사람 말로 ── */
function crRunCard(c, jobs){
  const run = jobs.filter(j => j.st === "run"), lastA = jobs.find(j => j.a && !j.a.wait);
  if (!run.length) return `<section class="card run idle"><h2>지금 하는 것</h2><p class="small muted">Brainy가 지금 하는 일은 없어요.${lastA ? ` 마지막 답 ${esc(hhmm(lastA.a.done || lastA.a.at))} · ${esc(lastA.w.label)}` : ""}</p></section>`;
  return `<section class="card run"><h2>지금 하는 것 · ${run.length}</h2>${run.map(j => {
    const x = j.w.kind === "cell" ? j.w.x : null, st = x ? WM.steps(crMedia(c, x)) : [], last = st[st.length - 1], live = crLive(j);
    const row = (cls, a, b) => `<li class="${cls}"><span class="sd" aria-hidden="true">${cls === "ok" ? "✓" : ""}</span><div><span class="sa">${esc(a)}</span>${b ? `<span class="sb">${esc(b)}</span>` : ""}</div></li>`;
    let li = st.slice(-3).map(s => row("ok", s.step, s.time)).join("");
    if (st.length > 3) li = `<li class="more">앞 단계 ${st.length - 3}개 끝</li>` + li;
    const na = (j.a && (j.a.nsteps || (j.a.steps || []).length)) || 0;   // 맥이 보낸 동작 수 (공용 work-talk 가 5초마다 문서에 남김)
    li += row("now", live || (last && last.next) || (x ? "이 칸의 다음 단계를 하는 중" : "질문에 답하는 중"), "● 지금 · " + (live ? "맥에서 하는 동작" : last && last.next ? "진행 기록에 적힌 다음 단계" : "맥에서 일하는 중") + (na ? ` · 동작 ${na}개째` : ""));
    const out = x ? ((x.out || []).length ? x.out.map(o => cut(o, 40)).join(" · ") + " → 끝나면 보고서" : "단계마다 만든 파일 → 끝나면 보고서") : "이 자리 답 한 번";
    li += row("todo", "끝나면 나오는 것: " + out, "");
    return `<div class="rj"><div class="rh"><b>${esc(j.w.label)}</b><span class="pill job doing" data-since="${esc(j.at)}">● ${mins(j.at)}분째</span></div><p class="small muted">맡긴 말: ${esc(j.text)}</p><ol class="ws-steps">${li}</ol><a class="btn mini" href="${esc(j.w.href)}">작업실에서 보기 →</a></div>`;
  }).join("")}</section>`;
}

/* ── 「맡긴 것」 — 최근 7일, 최근 것부터 ── */
function crJobsCard(c, jobs){
  const wk = Date.now() - 7 * 864e5, L = jobs.filter(j => (WM.toDate(j.at) || 0) > wk);
  if (!L.length) return `<section class="card jobs"><h2>맡긴 것</h2><p class="small muted">최근 7일 동안 Brainy에게 맡긴 일이 없어요. 칸에서 ▶ 진행을 누르면 여기 쌓여요.</p></section>`;
  const n = k => L.filter(j => j.st === k).length;
  const row = j => {
    const x = j.w.kind === "cell" ? j.w.x : null, rep = x && j.st === "done" ? WM.report(crMedia(c, x)) : null;
    const made = x && j.st !== "run" ? crMedia(c, x).filter(i => !WM.isLog(i) && WM.toDate(i.at) >= (WM.toDate(j.at) || 0) - 5000 && (!j.a || !j.a.done || WM.toDate(i.at) <= WM.toDate(j.a.done) + 60000)).length : 0;
    const res = j.st === "done" ? (rep ? `보고서 · 만든 것 ${made}` : made ? `만든 것 ${made}` : "답 보기") : j.st === "me" ? "답하러" : j.st === "stop" ? "다시 맡기기" : "보기";
    return `<a class="jr" href="${esc(j.w.href)}">${jobPill(j.st)}<span class="jt"><b>${esc(j.text)}</b><span class="small muted">${esc(hhmm(j.at))} · ${esc(j.w.label)}${j.st === "stop" && j.a && j.a.err ? " · " + esc(cut(firstLine(j.a.content), 40)) : ""}</span></span><span class="jgo">${esc(res)} →</span></a>`;
  };
  return `<section class="card jobs"><h2>맡긴 것 · 7일 ${L.length}</h2><p class="small muted jsum">● 하는 중 ${n("run")} · ✋ 내 결정 ${n("me")} · ■ 멈춤 ${n("stop")} · ✓ 끝남 ${n("done")}</p>
    <div class="jl">${L.slice(0, 6).map(row).join("")}</div>${L.length > 6 ? `<details class="fold jmore"><summary><span class="small">더 보기 · ${L.length - 6}개</span></summary><div class="jl">${L.slice(6).map(row).join("")}</div></details>` : ""}</section>`;
}

/* ── 「쓰는 스킬·도구」 — 이 실습을 무엇이 진행하나 · 마지막에 무엇을 했나 (접혀도 요약 한 줄) ── */
function crToolsCard(c, jobs){
  const lj = jobs[0], la = jobs.find(j => j.a && !j.a.wait && !j.a.err);
  const files = crAll(c).filter(i => !WM.isLog(i)).sort((a, b) => String(b.at).localeCompare(String(a.at))), lf = files[0];
  const logs = practice(c).map(x => ({ x, s: WM.steps(crMedia(c, x)).pop() })).filter(o => o.s), ll = logs.sort((a, b) => String((crMedia(c, b.x).find(WM.isLog) || {}).at).localeCompare(String((crMedia(c, a.x).find(WM.isLog) || {}).at)))[0];
  const R = [
    ["스킬 course-practice", "칸을 교안 순서대로 한 단계씩 진행하고, 요구를 대조하고, 원할 때만 복습 문제를 내요", lj ? `${hhmm(lj.at)} 「${lj.w.label}」 — ${lj.text}` : "아직 맡긴 일 없음"],
    ["맥 Brainy (본계정 Claude Code)", "같이 하기 칸의 말을 받아 맥에서 실제로 실습해요 — 클라우드로 넘기지 않아요", la ? `마지막 답 ${hhmm(la.a.done || la.a.at)} · ${cut(firstLine(la.a.content), 60)}` : "아직 답한 적 없음"],
    ["진행 기록", "Brainy가 단계를 끝낼 때마다 결과 폴더 진행 기록에 한 줄 적어요", ll ? `「${ll.x.title}」 ${ll.s.time} ${ll.s.step}` : "아직 기록 없음"],
    ["결과 미리보기 (맥 practice_media)", "결과 폴더에 생긴 파일을 몇 초 안에 이 앱에 올려요", (CRM_AT ? `${hhmm(CRM_AT)} 확인` : "아직 못 받음") + (lf ? ` · 마지막 파일 「${WM.nameOf(lf)}」` : "")],
    ["지도 카드 동기화 (맥 course_app)", "볼트 강의 지도·체크·태스크를 이 앱과 맞춰요", DATA.updatedAt ? `${hhmm(DATA.updatedAt)} 맞춤` : "아직 못 받음"]
  ];
  const last = [lj && lj.at, la && (la.a.done || la.a.at), lf && lf.at].filter(Boolean).sort().pop();
  return `<details class="card fold tools"><summary><h2>쓰는 스킬·도구 · ${R.length}</h2><span class="small muted tsum">마지막 움직임 ${last ? esc(ago(last)) : "없음"}</span></summary>
    <div class="tl">${R.map(([a, b, d]) => `<div class="tr"><b>${esc(a)}</b><span class="small">${esc(b)}</span><span class="small muted">마지막: ${esc(d)}</span></div>`).join("")}</div></details>`;
}
/* 「n분째」 숫자만 1분마다 — 화면 전체를 다시 그리지 않는다 */
setInterval(() => document.querySelectorAll("[data-since]").forEach(e => { e.textContent = "● " + mins(e.dataset.since) + "분째"; }), 30000);
