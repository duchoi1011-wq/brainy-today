/* ── 「지금」 탭 — 이어서 할 칸 · 내 차례 · 지금 하는 것 · 맡긴 것(course-jobs.js) + 지금 태스크의 완료 기준 (build.py 가 course.html 에 끼움) ──
   지금 태스크 = 볼트 32_태스크 중 이 강의 지도를 잇는 것 (동기화가 진행 → 할일 순으로 보냄). 기준 줄마다 맞는 지도 칸(crit.cell)이 붙어 온다.
   기준 줄 체크(☑)와 상태 버튼은 course-task.js — 누르면 taskwork/cr-… 로 가서 맥이 볼트 태스크 노트에 적는다. 화면은 노트 그대로(그 사이엔 누른 대로). */
/* 직접 지정한 태스크는 유지한다. 평소에는 광고 실습처럼 실제 대화가 있는 칸부터. */
function crTodayCell(c, jobs, sel){
  if (sel?.how === "focus") return nextCell(c);
  let running = null, review = null;
  const seen = new Set();
  for (const j of jobs) {
    const x = j.w.x;
    if (!x || seen.has(j.id) || isListen(x) || ["skip", "merged"].includes(x.st)) continue;
    seen.add(j.id);
    const local = WT.busy() && WT.cur() === j.id;
    if (local || WT.state(TALKS[j.id], null).k === "run") { running ||= x; continue; }
    if (c.tasks?.length && crCellWait(c,x)) continue;
    const items = crWaitMe(j.id);
    if (items.some(it => !["볼 것", "대조"].includes(it.k))) return x;
    if (items.length) review ||= x;
  }
  return running || review || nextCell(c);
}
function renderNow(c){
  NX.marks();   // 홈에서 바꾼 A~D — 2분에 한 번까지 다시 읽음
  const sel = taskSel(c), t = sel && sel.t, jobs = crJobs(c), x = crTodayCell(c, jobs, sel), keys = nowKeys(c);
  /* 광고 실습처럼 한 칸의 위치 · 실제 결과 · 다음 행동이 다른 칸의 자료보다 먼저 보인다. */
  let h = "";
  if (x) {
    const F = crFlow(c, x), resume = !!TALKS[F.place]?.turns?.length, n = crCount(c, x);
    const m = missingOf(c, x), action = crAction(F), path = [c.name, partOf(c, x)].filter(Boolean).join(" › ");
    const open = (tab, label, primary) => `<button type="button" class="btn${primary ? " primary" : ""}" data-cell="${esc(x.key)}" data-cr-tab="${tab}"${primary && action.compare ? " data-cr-compare" : ""}>${label}</button>`;
    const start = !resume && ["idle", "empty"].includes(F.mode) && !F.report && !F.ev.real && F.focus?.kind !== "chk";
    const bar = (label, v, max) => max ? `<span>${label} ${v}/${max}</span><progress aria-label="${label}" value="${v}" max="${max}"></progress>` : "";
    h += `<section class="card nowcell"><h2>${F.mode === "me" ? "내 차례" : F.mode === "run" ? "지금 하는 실습" : resume ? "이어서 할 칸" : "지금 할 칸"}</h2>
      <div class="meta">${esc(path)}${keys.has(x.key) ? ' <span class="pill now">지금 태스크</span>' : ""} ${crHeadPill(c, x, cellOn(c, x) ? "done" : x.st, F)}</div>
      <div class="practice-now"><h3>${esc(x.title)}</h3>${crCellT3(c, x, F)}</div>
      <div class="cf-count">${bar("교안 요구", n.r, n.R)}${bar("확인 질문", n.q, n.Q)}</div>
      ${m.n ? `<p class="small muted">확인 전 · ${missWord(m)}</p>` : ""}
      ${crActionHtml(F, action)}
      <div class="btns">${start ? doBtn(x) : open(action.tab, action.label, true)}
        ${action.tab === "side" || (start && !F.steps.length) ? open("chat", "대화 열기") : F.steps.length ? open("side", "전체 흐름 보기") : ""}
        ${start && c.study?.some(t => t.part != null && t.part === partNo(c, x)) ? open("book", "먼저 읽기") : ""}</div>
      ${crActionFiles(F)}
      ${crPartPath(c, x)}
      ${crPeek(c, x)}
    </section>`;
  } else if (t && crWait(t)) {
    h += `<section class="card"><h2>기다림</h2><p class="wait-note">${esc(crWait(t))}</p></section>`;
  } else if (t) {
    /* 지금 태스크(A · B · 직접 연 것)에 이어진 유효한 빈 칸이 없음 — 다른 칸을 묶지 않고 이 태스크의 다음 행동 + 작업실 (2026-12-18 검수 ③) */
    const k = t.crit.find(q => !critOn(t, q)), head = k ? k.text.split(" — ")[0] : "";
    const pw = ((window.BRAINY_APP && window.BRAINY_APP.apps) || []).find(a => a.key === "pw"), pwHref = (pw ? pw.url : "../pw/") + "#t/" + encodeURIComponent(twName(t));
    h += `<section class="card nowcell nowtask"><h2>지금 할 일</h2>
      <div class="meta"><span class="pill now">지금 태스크</span> ${esc(twName(t))}</div>
      <h3>${k ? inline(head) : "완료 기준을 다 체크했어요"}</h3>
      <p class="small muted">${k ? "이 기준 줄에 이어진 지도 칸이 없거나 이미 끝난 칸이에요 — 아래 「지금 태스크」에서 체크하거나 작업실에서 이어서 해요." : "아래 「지금 태스크」에서 상태를 완료로 바꾸면 다음 태스크로 넘어가요."}</p>
      <div class="btns"><a class="btn primary" href="${esc(pwHref)}">작업실에서 이어서 →</a></div>
    </section>`;
  } else if (c.tasks.length && c.tasks.some(o => crSt(o) !== "done")) {
    h += `<section class="card"><h2>지금 할 칸</h2><p class="empty">지금 올릴 칸이 없어요 — 남은 칸은 기다림 · C · D 또는 보류 · 오늘 체크한 태스크에 묶여 있어요. 아래 목록이나 지도에서 직접 열 수 있어요.</p></section>`;
  } else {
    h += `<section class="card"><h2>지금 할 칸</h2><p class="empty">남은 실습 칸이 없어요. 이 강의는 실습을 다 끝냈어요.</p></section>`;
  }
  h += '<div id="course-story"></div>';
  h += crMineCard(c, jobs) + crRunCard(c, jobs) + crJobsCard(c, jobs);
  if (t) {
    const done = t.crit.filter(k => critOn(t, k)).length;
    const tag = sel.how === "focus" ? `<span class="pill">직접 연 태스크</span> <button type="button" class="btn" data-unfocus style="min-height:32px;padding:0 10px">추천 순서로</button>` : sel.how === "ab" ? `<span class="pill">홈에서 ${esc(sel.prio)} 로 정한 일</span>` : "";
    h += `<section class="card"><h2>${crWait(t) ? "기다리는 태스크" : "지금 태스크"} · ${done}/${t.crit.length} 끝</h2>
      ${tag ? `<p class="small" style="margin-bottom:4px">${tag}</p>` : ""}
      <p style="font-weight:700;margin-bottom:2px">${esc(t.name.replace(/^T-/, ""))}</p>
      <p class="small muted">${t.estimate ? "예상 " + esc(t.estimate) : ""}${t.due ? " · 기한 " + esc(t.due) : ""}${t.estimate || t.due ? " · " : ""}기준 줄을 다 체크하면 끝이에요 · 누르면 볼트 태스크 노트에 적혀요${twOf(t) ? ` <span class="muted">· 볼트에 적는 중</span>` : ""}</p>
      ${statusBtns(t)}
      <div style="margin-top:6px">${t.crit.map(k => critRow(c, t, k)).join("") || `<p class="empty">이 태스크에 완료 기준 줄이 없어요.</p>`}</div>
    </section>`;
  } else if (c.tasks.some(o => crSt(o) !== "done")) {
    h += `<section class="card"><h2>지금 태스크</h2>
      <p>지금 올릴 태스크가 없어요 — 남은 태스크는 기다림 · C · D 또는 보류 · 오늘 계획에서 체크한 일이에요.</p>
      <p class="small muted" style="margin:4px 0 0">아래 「이 강의를 쓰는 다른 태스크」에서 눌러 직접 열 수 있어요.</p></section>`;
  } else {
    h += `<section class="card"><h2>지금 태스크</h2>
      <p>이 강의를 잇는 태스크가 아직 없어요.</p>
      <p class="small muted" style="margin:4px 0 12px">Brainy가 지도에서 아직 안 끝난 첫 Part로 1~3시간짜리 태스크 하나를 만들어요.</p>
      <div class="btns"><button type="button" class="btn primary" data-newtask>✦ Brainy와 다음 태스크 만들기</button></div></section>`;
  }
  const others = c.tasks.filter(o => o !== t);
  /* 다른 태스크도 눌러 직접 열 수 있게(#task/<이름> → 그 태스크가 「지금 태스크」) — 추천에서 뺀 C · D · 보류도 손으로는 연다 */
  if (others.length) h += `<section class="card"><h2>이 강의를 쓰는 다른 태스크</h2><ul class="plain">${others.map(o => { const p = crPrio(o); return `<li><a href="#task/${encodeURIComponent(twName(o))}">${esc(twName(o))}</a> <span class="muted small">· ${esc(taskStatus(o))}${crWait(o) ? " · " + esc(crWait(o)) : ""}${p ? " · " + esc(p) : ""}</span></li>`; }).join("")}</ul></section>`;
  h += crToolsCard(c, jobs);
  /* 이 강의 전체 묻기 · 다음 태스크 만들기 — 한 줄로 접음 (UI·UX 설계 §8-3 ①). 「다음 태스크 만들기」를 누르면 펼쳐서 보낸다 */
  h += `<details class="fold nowtalk"${S.nowOpen ? " open" : ""}><summary><span class="ask1">이 강의에 대해 묻기 · 다음 태스크 만들기 …</span><span class="ask1-go" aria-hidden="true">↑</span></summary>${PracticeSkill.slot(placeNow(c), crNowCfg(c), { scope: "cr.talk/" + placeNow(c), title: c.name, proj: c.name })}</details>`;
  return h;
}
/* Part 길 — 이 칸이 든 Part 의 실습 칸을 한 줄로 (✓ 끝 · 🔁 빠진 것 · ⏳ 하는 중 · ▶ 지금 · ○ 아직). 누르면 그 칸 (UI·UX 설계 2차 · Duolingo 학습 길) */
function crPartPath(c, x){
  const p = c.parts.find(q => q.cells.includes(x)); if (!p) return "";
  const L = p.cells.filter(y => !["merged", "skip"].includes(y.st) && !isListen(y)); if (L.length < 2) return "";
  const at = L.indexOf(x), from = Math.max(0, Math.min(at - 3, L.length - 7)), V = L.slice(from, from + 7);
  const ic = y => y === x ? "▶" : cellOn(c, y) ? "✓" : y.st === "similar" ? "🔁" : y.st === "doing" ? "⏳" : "○";
  const code = y => { const m = String(y.title).match(/^[A-Za-z]*\d+[-–.]\d+|^\S+/); return m ? m[0] : y.title; };
  return `<nav class="ppath" aria-label="${esc(p.name || "Part")} 길 — 칸 ${L.length}개 중 ${at + 1}번째">
    <span class="pp-k">이 Part 길</span><span class="pp-n">끝 ${L.filter(y => cellOn(c, y)).length}/${L.length}</span>
    <ol>${from > 0 ? `<li class="more">…</li>` : ""}${V.map(y => `<li><button type="button" class="pp${y === x ? " on" : ""}${cellOn(c, y) ? " done" : " " + y.st}" data-cell="${esc(y.key)}" title="${esc(y.title)}"${y === x ? ' aria-current="step"' : ""}><i aria-hidden="true">${ic(y)}</i>${esc(code(y))}</button></li>`).join("")}${from + 7 < L.length ? `<li class="more">…</li>` : ""}</ol></nav>`;
}
function critRow(c, t, k){
  const x = k.cell && cellBy(c, k.cell), on = critOn(t, k);
  const [head, ...rest] = k.text.split(" — ");
  return `<div class="crit ${on ? "on" : ""}"><button type="button" class="box" data-tbox="${k.box}" aria-pressed="${on}" aria-label="${esc(head)} — ${on ? "체크됨, 누르면 풀기" : "누르면 체크"}">${on ? "✓" : ""}</button><div class="cb">
    <b>${inline(head)}</b>${rest.length ? `<p>${inline(rest.join(" — "))}</p>` : ""}
    ${x ? `<div class="meta">${pill(x.st)}${x.remain && !on ? ` <span>지도 카드의 남은 것: ${remainHtml(x.remain)}</span>` : ""}</div>
    ${on ? "" : `<div class="btns">${doBtn(x)}${crCellT3(c, x)}<button type="button" class="btn" data-cell="${esc(x.key)}">요구사항 보기</button></div>`}` : `<p class="small muted">지도에서 맞는 칸을 못 찾았어요 — 태스크 줄 그대로예요.</p>`}
  </div></div>`;
}

/* 기록을 읽는 동안 체크를 보내지 않는다. 맥이 확인하기 전의 체크는 별도 표시. */
function crStory(c){
  const rows = practice(c).filter(x => !["skip","merged"].includes(x.st)).map(x => {
    const checks = ["req","chk"].flatMap(kind => (x[kind] || []).filter(crRequired).map(it => ({
      it, done:crSaved(x,it), wait:!!TOG_WAIT[togId(c.id,x.key,kind,it.id)]
    })));
    const first = checks.find(k => !k.done)?.it;
    return {
      id:x.key, title:x.title, category:partOf(c,x), href:cellHref(c,x),
      done:checks.filter(k => k.done).length, total:checks.length,
      wait:checks.some(k => k.wait) || !!TOG_WAIT[togId(c.id,x.key,"cell")],
      records:WM.steps(crMedia(c,x)).map(r => WorkStory.entry([r.time,r.step,r.file].filter(Boolean).join(" "))),
      fact:crCellWait(c,x) ? "기다림" : ST[x.st]?.name, next:crCellWait(c,x) || first?.q || first?.t
    };
  });
  return WorkStory.mount(document.getElementById("course-story"), c.name, rows, true);
}
