/* 만든 자료 미리보기 — 일하는 앱 공통 (앱 규칙 「만들 때」 9 · 콘텐츠 관제에서 만들어 2026-12-05 강의·광고 실습과 같이 쓰려고 나눔).
   맥이 결과 폴더를 보고 올린 목록(<앱>.data/media — 볼트 .claude/scripts/cw_media.py · practice_media.py)의 한 줄
   i = {p 파일, n 이름, k 종류(img·vid·pdf·html·md), at 바뀐 때, size, url 줄인 그림, t 글 몇 줄, x 글 전부(실습 보고서)}.
   WM.thumb(i, lk, n) 미리보기 단추 · WM.strip(L, lk, max) 띠 · 누르면 크게(WM.show — ← → Esc) — 목록은 WM.lists[lk].
   앱은 WM.caption = i => "설명" 으로 크게 보기 아랫줄에 한 마디를 더한다 (예: 콘텐츠 관제의 단계 이름). esc 는 common.js. */
window.WM = (() => {
  const KW = { img: "그림", vid: "영상 첫 장면", pdf: "PDF 첫 쪽", html: "미리보기 첫 화면", md: "글" };
  const lists = {};
  let cur = null, from = null;
  const toDate = iso => { if (!iso) return null; const t = new Date(String(iso).replace(" ", "T")); return isNaN(t) || t.getFullYear() < 2020 ? null : t; };
  const at = iso => { const t = toDate(iso); if (!t) return iso && iso !== "—" ? String(iso) : "—"; const p = n => String(n).padStart(2, "0"); return `${p(t.getMonth() + 1)}/${p(t.getDate())} ${p(t.getHours())}:${p(t.getMinutes())}`; };
  const shortName = p => { const a = String(p || "").split("/"), n = a.pop().replace(/\.[^.]+$/, ""); return n.length <= 4 && a.length ? a.pop() + "/" + n : n; };
  const nameOf = i => i.n || shortName(i.p);   // 맥이 붙인 사람 말 — 없으면 파일 이름
  function thumb(i, lk, n){
    const pic = i.k === "md" ? `<div class="tx">${esc(i.t || "(빈 글)")}</div>` : `<img src="${esc(i.url)}" alt="${esc(nameOf(i))}" loading="lazy" decoding="async">${i.k !== "img" ? `<span class="bd">${i.k === "vid" ? "▶ " : ""}${esc(KW[i.k])}</span>` : ""}`;
    return `<button type="button" class="th" data-lb="${esc(lk)}|${n}" aria-label="${esc(nameOf(i))} 크게 보기"><div class="pic">${pic}</div><small>${esc(nameOf(i))}</small><small>${esc(at(i.at))}</small></button>`;
  }
  /* 파일 카드 한 줄 — 슬랙 첨부처럼 작은 그림(글은 📄) · 이름 · 시각. full 을 주면 크게 보기에서 그 목록 전체를 ← → 로 넘긴다 */
  const ICON = { md: "📄", pdf: "PDF", html: "◫", vid: "▶", img: "" };
  function cards(L, lk, max, full){
    const A = full || L; lists[lk] = A;
    return `<div class="fcs">${L.slice(0, max || L.length).map(i => `<button type="button" class="fcard" data-lb="${esc(lk)}|${A.indexOf(i)}" aria-label="${esc(nameOf(i))} 크게 보기"><span class="fi">${i.url ? `<img src="${esc(i.url)}" alt="" loading="lazy" decoding="async">${i.k === "vid" ? '<span class="fv">▶</span>' : ""}` : esc(ICON[i.k] || "📄")}</span><span class="fn">${esc(nameOf(i))}</span><span class="ft">${esc(at(i.at))}</span></button>`).join("")}</div>`;
  }
  /* 결과 폴더의 「진행.md」(단계 기록) · 「보고서.md」 — 실습 앱 규칙(Brainy 가 단계마다 맨 위에 한 줄: 시각 · 한 단계 · 만든 파일 · 다음 단계) */
  const isLog = i => i.k === "md" && /(^|\/)진행\.md$/.test(i.p || "");
  const report = L => L.filter(i => i.k === "md" && /보고서/.test(i.p || "")).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0] || null;
  function steps(L){
    const g = L.filter(isLog).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0]; if (!g) return [];
    return String(g.x || g.t || "").split(/\n| · (?=\d{1,2}[:/])/).map(l => l.replace(/^\s*([-*•]|\d+\.)\s*/, "").trim()).filter(l => l && !/^#/.test(l))
      .map(l => { const a = l.split(/\s*·\s*/); return a.length >= 2 ? { time: a[0], step: a[1], file: a[2] || "", next: a[3] || "" } : { time: "", step: l, file: "", next: "" }; }).reverse();   // 맨 위가 최신 → 시간 순
  }
  function strip(L, lk, max){ lists[lk] = L; return `<div class="strip" data-sx="${esc(lk)}">${L.slice(0, max || L.length).map((i, n) => thumb(i, lk, n)).join("")}</div>`; }
  function box(){
    let b = document.getElementById("lb");
    if (b) return b;
    document.body.insertAdjacentHTML("beforeend", `<div id="lb" hidden role="dialog" aria-modal="true" aria-label="크게 보기"><div class="in"></div><p class="cap"></p><div class="nav"><button type="button" data-lbn="-1" aria-label="앞 것">← 앞</button><button type="button" data-lbx>닫기</button><button type="button" data-lbn="1" aria-label="다음 것">다음 →</button></div></div>`);
    b = document.getElementById("lb");
    b.addEventListener("click", e => {
      if (e.target.closest("[data-lbx]") || e.target.id === "lb") return close();
      const n = e.target.closest("[data-lbn]"); if (n && cur) show(cur[0], cur[1] + +n.dataset.lbn);
    });
    return b;
  }
  function show(lk, n){
    const L = lists[lk]; if (!L || !L.length) return;
    n = (n + L.length) % L.length; cur = [lk, n];
    const i = L[n], b = box();
    b.querySelector(".in").innerHTML = i.k === "md" ? `<div class="md">${esc(i.x || i.t || "(빈 글)")}</div>` : `<img src="${esc(i.url)}" alt="${esc(nameOf(i))}">`;
    const extra = WM.caption ? WM.caption(i) : "";
    b.querySelector(".cap").textContent = [nameOf(i), KW[i.k] || "", extra, at(i.at), `${n + 1}/${L.length}`].filter(Boolean).join(" · ");
    if (b.hidden) { b.hidden = false; from = document.activeElement; b.querySelector("[data-lbx]").focus(); }
  }
  function close(){ const b = document.getElementById("lb"); if (!b || b.hidden) return; b.hidden = true; cur = null; if (from && from.focus) from.focus(); }
  document.addEventListener("click", e => { const t = e.target.closest("[data-lb]"); if (!t) return; const k = t.dataset.lb.lastIndexOf("|"); show(t.dataset.lb.slice(0, k), +t.dataset.lb.slice(k + 1)); });
  document.addEventListener("keydown", e => { if (!cur) return; if (e.key === "Escape") close(); else if (e.key === "ArrowRight") show(cur[0], cur[1] + 1); else if (e.key === "ArrowLeft") show(cur[0], cur[1] - 1); });
  return { KW, lists, toDate, at, shortName, nameOf, thumb, strip, cards, isLog, report, steps, show, close, caption: null };
})();
