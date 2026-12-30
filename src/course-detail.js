/* ── 칸 화면(작업 모드) — 작업실(대화 · 할 일 · 진행·결과) · 교안 자세히(쉬운 설명 · 결과 · 원문 · 교안 오류 · 재료 · 열쇠) · 내 메모 (build.py 가 course.html 에 끼움) ──
   볼트 지도 카드의 칸 밑 줄(원문·요구·확인·결과·교안 오류)을 보여 준다. 항목 나누기·판정 메모 떼기·질문 끝말·체크 표시(☑ ⏭)는 맥 동기화(course_app.py)가 한 곳에서 정해 보낸다:
   req [{id, t, note, ok|skip}] · chk [{id, t, q, note, ok|skip}] (q 가 비면 원문 t 그대로, t 가 비면 안내 줄) · out·err [글].
   체크·끝 표시는 course-check.js — 누르면 볼트 지도 카드에 적힌다. 빠진 것 = 체크 안 된 요구·확인 항목 (missingOf 한 곳). */
function renderCell(c, x){
  const keys = nowKeys(c), memo = memoOf(c.id, x.key), listen = isListen(x);
  const sec = (title, body) => body ? `<div class="sec"><span class="lbl">${title}</span>${body}</div>` : "";
  const list = L => (L || []).length ? `<ul class="plain">${L.map(r => `<li>${inline(r)}</li>`).join("")}</ul>` : "";
  const back = { now: "지금", memo: "내 메모", notes: "배운 것", map: "지도", book: "교과서" }[S.from] || "지도";
  CR_SEEN[crDir(c, x)] = nowIso(); lsPut("cr.seen", CR_SEEN);   // 이 칸을 연 뒤 생긴 파일만 지금 탭 「새로 만든 것」(course-jobs.js)
  /* 작업 모드 (UI·UX 설계 §5 · 2026-12-05 「동욱이 정할 것」 2 ① — 아래 탭 줄 숨김): 맨 위 작업실(대화 · 오른쪽 할 일·진행·결과).
     요구·확인 체크와 끝 표시는 작업실 오른쪽 「할 일」(course-talk.js crTodo). 아래는 「교안 자세히」 접기와 내 메모만 */
  const wk = S.wk && S.wk.cid === c.id && S.wk.cell === x.key ? S.wk.id : null;   // 🧭 업무스킬 대화(course-skill.js) — 같은 자리에 다른 키 · cfg 의 대화
  return `<div class="cellbar"><button type="button" class="back" data-back>← ${back}${josaRo(back)} 돌아가기</button>${keys.has(x.key) ? `<span class="pill now">지금 태스크</span>` : ""}${listen ? "" : CRSK.bar(!!wk, wk, wk ? CRSK.others(c, x, Object.keys(TALKS), wk) : null)}</div>
  ${PracticeSkill.slot(wk || placeCell(c, x), wk ? crSkCfg(c, x, wk) : crCellCfg(c, x), { scope: "cr.talk/" + (wk || placeCell(c, x)), title: x.title, proj: c.name, room: wk && { home: placeCell(c, x), scope: "cr.talk/" + placeCell(c, x), back: () => { S.wk = null; render(); } } })}
  ${crCellBook(c, x)}
  <details class="card fold"><summary><h2>교안 자세히 — 만드는 것 · 재료 · 원문</h2></summary>
    ${(c.study || []).length ? "" : easyBox(c, x)}
    ${sec("지도 카드에 적힌 것", x.desc && x.desc.replace(x.remain || "", "").replace(/[🔁⏳✅·\s]|(빠진|남은) 것\s*[:：]/g, "") ? `<p>${inline(x.desc)}</p>` : "")}
    ${!listen && x.remain && !(x.req || []).length ? sec("남은 것 (지도 카드 글)", `<p>${remainHtml(x.remain)}</p>`) : ""}
    ${sec("이 실습이 만드는 것", list(x.out))}
    ${sec("📎 쓸 재료 — 동욱의 실제 파일·자료", x.mat ? `<p>${inline(x.mat)}</p>` : "")}
    ${sec("🔑 계정·열쇠 필요 — 로그인·열쇠는 동욱이 직접 넣어요", x.need ? `<p>${inline(x.need)}</p>` : "")}
    ${sec("교안이 틀린 곳 — 실제 도구와 달라 고쳐서 해요", list(x.err))}
    ${sec("원문 위치 — 볼트 교안의 줄 번호", x.src ? `<p class="small">${inline(x.src)}</p>` : "")}
    ${sec("그 밖에 적힌 것", x.extra ? `<ul class="plain">${x.extra.map(r => `<li>${inline(r)}</li>`).join("")}</ul>` : "")}
    <p class="small muted sec">정본: 볼트 「${esc(c.map.split("/").pop().replace(/\.md$/, ""))}」 ${x.line}번째 줄</p>
  </details>
  ${memoBox(c, x, memo)}`;
}

/* 📘 이 칸이 하는 챕터 — 작업실 아래 넓게. 칸은 참고서의 한 챕터를 직접 해 보는 것 (2026-12-07 동욱 「실습은 그중 어느 부분을 하는 거고 그걸 바로 펼쳐서 보고 공부하고 학습앱에 넘길 수 있게」) */
function crCellBook(c, x){
  const toc = c.study || [], p = partNo(c, x), i = toc.findIndex(t => t.part != null && t.part === p);
  if (i < 0) return "";
  return `<div class="card tb-cellwrap">${TB.chapterFor(tbId(c, toc[i]), tbInfo(c, toc[i]), x, { href: "#book/" + i, media: partMedia(c, toc[i]) })}</div>`;
}
