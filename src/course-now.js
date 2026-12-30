/* ── 「지금」 탭 — 내 차례 · 지금 하는 것 · 이어서 할 칸 · 맡긴 것(course-jobs.js) + 지금 태스크의 완료 기준 (build.py 가 course.html 에 끼움) ──
   지금 태스크 = 볼트 32_태스크 중 이 강의 지도를 잇는 것 (동기화가 진행 → 할일 순으로 보냄). 기준 줄마다 맞는 지도 칸(crit.cell)이 붙어 온다.
   기준 줄 체크(☑)와 상태 버튼은 course-task.js — 누르면 taskwork/cr-… 로 가서 맥이 볼트 태스크 노트에 적는다. 화면은 노트 그대로(그 사이엔 누른 대로). */
function renderNow(c){
  NX.marks();   // 홈에서 바꾼 A~D — 2분에 한 번까지 다시 읽음
  const sel = taskSel(c), t = sel && sel.t, x = nextCell(c), keys = nowKeys(c), jobs = crJobs(c);
  /* 순서 (검증 지침 §0 · UI·UX 기준 §3 「현황 앱 첫 화면」·「첫 카드 하나」): 내 차례 → 지금 하는 것 → 이어서 하기 → 맡긴 것 → 지금 태스크 → 쓰는 스킬·도구 → 묻기(접힘) */
  let h = crMineCard(c, jobs) + crRunCard(c, jobs);
  if (x) {
    const place = placeCell(c, x), T = ((TALKS[place] || {}).turns) || [], la = T.slice().reverse().find(z => z.role === "assistant" && !z.wait);
    const resume = T.length > 0, seen = CR_SEEN[crDir(c, x)] || "", nNew = crMedia(c, x).filter(i => !WM.isLog(i) && String(i.at) > seen).length, nMe = crWaitMe(place).length;
    const m = missingOf(c, x);
    h += `<section class="card nowcell"><h2>${resume ? "이어서 할 칸" : "지금 할 칸"}</h2>
      <div class="meta">${esc(partOf(c, x))}${keys.has(x.key) ? ` · <span class="pill now">지금 태스크</span>` : ""} ${pill(x.st)}${m.has && (resume || !m.n) ? ` <span>${m.n ? "빠진 것 " + missWord(m) : "빠진 것 없음"}</span>` : ""}</div>
      <h3>${esc(x.title)}</h3>
      ${crFlowMini(c, x, { banner: false })}
      ${resume ? `<p class="small chg">${la ? `<b>Brainy ${esc(hhmm(la.done || la.at))}</b> — ${esc(cut(firstLine(la.content), 90))}` : "Brainy가 답하는 중이에요"}${nNew ? ` · <b>새 파일 ${nNew}</b>` : ""}${nMe ? ` · <b>내 차례 ${nMe}</b>` : ""}</p>`
        : m.has && m.n ? `<div class="remain"><span class="lbl">빠진 것 — ${missWord(m)}</span>${m.req.concat(m.chk).slice(0, 3).map(it => esc(crStepParts(it.q || it.t).name)).join("<br>")}${m.n > 3 ? `<br><span class="muted">… 외 ${m.n - 3}개 — 칸을 열면 전부</span>` : ""}</div>`
        : x.remain ? `<div class="remain"><span class="lbl">남은 것</span>${remainHtml(x.remain)}</div>` : x.desc ? `<p class="small muted">${inline(x.desc)}</p>` : ""}
      <div class="btns">${resume ? `<a class="btn primary" href="${esc(cellHref(c, x))}">▶ 이어서 하기</a>` : doBtn(x) + `<a class="btn" href="${esc(cellHref(c, x))}">칸 열기</a>`}</div>
      ${crPartPath(c, x)}
      ${crPeek(c, x)}
    </section>`;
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
    h += `<section class="card"><h2>지금 할 칸</h2><p class="empty">지금 올릴 칸이 없어요 — 남은 칸은 홈에서 C · D 로 뒤로 뒀거나 보류 · 오늘 체크한 태스크에 묶여 있어요. 아래 목록이나 지도에서 직접 열 수 있어요.</p></section>`;
  } else {
    h += `<section class="card"><h2>지금 할 칸</h2><p class="empty">남은 실습 칸이 없어요. 이 강의는 실습을 다 끝냈어요.</p></section>`;
  }
  h += crJobsCard(c, jobs);
  if (t) {
    const done = t.crit.filter(k => critOn(t, k)).length;
    const tag = sel.how === "focus" ? `<span class="pill">직접 연 태스크</span> <button type="button" class="btn" data-unfocus style="min-height:32px;padding:0 10px">추천 순서로</button>` : sel.how === "ab" ? `<span class="pill">홈에서 ${esc(sel.prio)} 로 정한 일</span>` : "";
    h += `<section class="card"><h2>지금 태스크 · ${done}/${t.crit.length} 끝</h2>
      ${tag ? `<p class="small" style="margin-bottom:4px">${tag}</p>` : ""}
      <p style="font-weight:700;margin-bottom:2px">${esc(t.name.replace(/^T-/, ""))}</p>
      <p class="small muted">${t.estimate ? "예상 " + esc(t.estimate) : ""}${t.due ? " · 기한 " + esc(t.due) : ""}${t.estimate || t.due ? " · " : ""}기준 줄을 다 체크하면 끝이에요 · 누르면 볼트 태스크 노트에 적혀요${twOf(t) ? ` <span class="muted">· 볼트에 적는 중</span>` : ""}</p>
      ${statusBtns(t)}
      <div style="margin-top:6px">${t.crit.map(k => critRow(c, t, k)).join("") || `<p class="empty">이 태스크에 완료 기준 줄이 없어요.</p>`}</div>
    </section>`;
  } else if (c.tasks.some(o => crSt(o) !== "done")) {
    h += `<section class="card"><h2>지금 태스크</h2>
      <p>지금 올릴 태스크가 없어요 — 남은 태스크는 모두 홈에서 C · D 로 뒤로 뒀거나 보류 · 오늘 계획에서 체크한 일이에요.</p>
      <p class="small muted" style="margin:4px 0 0">아래 「이 강의를 쓰는 다른 태스크」에서 눌러 직접 열 수 있어요.</p></section>`;
  } else {
    h += `<section class="card"><h2>지금 태스크</h2>
      <p>이 강의를 잇는 태스크가 아직 없어요.</p>
      <p class="small muted" style="margin:4px 0 12px">Brainy가 지도에서 아직 안 끝난 첫 Part로 1~3시간짜리 태스크 하나를 만들어요.</p>
      <div class="btns"><button type="button" class="btn primary" data-newtask>✦ Brainy와 다음 태스크 만들기</button></div></section>`;
  }
  const others = c.tasks.filter(o => o !== t);
  /* 다른 태스크도 눌러 직접 열 수 있게(#task/<이름> → 그 태스크가 「지금 태스크」) — 추천에서 뺀 C · D · 보류도 손으로는 연다 */
  if (others.length) h += `<section class="card"><h2>이 강의를 쓰는 다른 태스크</h2><ul class="plain">${others.map(o => { const p = crPrio(o); return `<li><a href="#task/${encodeURIComponent(twName(o))}">${esc(twName(o))}</a> <span class="muted small">· ${esc(taskStatus(o))}${p ? " · " + esc(p) : ""}</span></li>`; }).join("")}</ul></section>`;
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
    ${on ? "" : `<div class="btns">${doBtn(x)}<button type="button" class="btn" data-cell="${esc(x.key)}">요구사항 보기</button></div>`}` : `<p class="small muted">지도에서 맞는 칸을 못 찾았어요 — 태스크 줄 그대로예요.</p>`}
  </div></div>`;
}
