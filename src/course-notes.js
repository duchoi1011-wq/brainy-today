/* ── 「배운 것」 탭 — 볼트 「C-<강의> 실습 학습 노트」의 단원 목록과 단원 본문 (build.py 가 course.html 에 끼움) ──
   본문은 노트의 마크다운 그대로 온다 (c.note.units[].body). 아래 mdHtml(= ER.block, explain-rich.js)이 그린다.
   노트가 없는 강의는 빈 안내 — 칸 하나를 끝낼 때마다 Brainy가 노트에 단원을 하나씩 더한다. */
function mdHtml(src){ return ER.block(src); }   // 그리기는 explain-rich.js 한 곳 — 얇은 가로선 표 · 흐름 · 목록 · 숫자 · 막대 · 출처 · 코드 · 인용 (2026-12-17)
function renderNotes(c){
  const n = c.note, name = `C-${c.name} 실습 학습 노트`;
  if (!n || !(n.units || []).length) {
    return `<section class="card"><h2>배운 것</h2>
      <p>${esc(c.name)} 강의는 아직 배운 것 노트가 없어요.</p>
      <p class="small muted" style="margin-top:6px">실습 칸 하나를 끝낼 때마다 Brainy가 볼트 「${esc(name)}」에 단원 하나를 더해요. 더해지면 여기에 저절로 보여요.</p></section>`;
  }
  const units = n.units.slice().sort((a, b) => a.n - b.n);
  const have = new Set(units.map(u => u.n));
  let h = `<section class="card"><h2>단원 목록 · ${(n.list.length || units.length)}개</h2><p class="small muted" style="margin-bottom:6px">실습 칸마다 무엇을 배웠는지 모은 볼트 노트예요. 누르면 그 단원으로 가요.</p><div class="ulist">` +
    (n.list.length ? n.list : units.map(u => ({ n: u.n, what: u.title, state: "" }))).map(r => {
      const ok = have.has(r.n);
      return `<button type="button" class="cell ${ok ? "done" : "todo"}"${ok ? ` data-unit="${r.n}"` : " disabled"}><span class="ct"><b>단원 ${esc(r.n)} · ${inline(r.what)}</b>${r.state ? `<span>${esc(r.state.replace(/`/g, ""))}</span>` : ""}</span><span class="tags">${ok ? `<span class="pill">읽기</span>` : `<span class="pill">아직 본문 없음</span>`}</span></button>`;
    }).join("") + `</div></section>`;
  units.forEach((u, k) => {
    h += `<section class="card"><details class="fold unit" id="unit-${u.n}"${k === 0 ? " open" : ""}><summary><b>단원 ${u.n}. ${inline(u.title)}</b></summary>
      ${u.src ? `<p class="src">${inline(u.src)}</p>` : ""}<div class="md">${mdHtml(u.body)}</div></details></section>`;
  });
  return h;
}
