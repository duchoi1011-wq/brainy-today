/* 큰바위 3판 — 훈련 방향 → 장면 고르기 · 교과서 (A · B 같이 씀 · bigrock.html 이 끼움)
   2026-12-14 정한 것: 네 영역 → 훈련 방향(골라서 · 순서 · 기간 없음) → 원하는 장면. 날짜 순서 과정이나 스탠드업 따로 메뉴는 없다 —
     코미디 연습법 · 분석 영상은 그 유머 기술 아래 「응용」으로 접힌다(개수는 자료대로).
   교과서 br.data/book(볼트 textbook-v3.json → 맥) : 단원 요약 → 접는 소단원 · 확인 문제 정답 접힘 · 훈련 중 「기술 쓰는 법」 바로 열기.
     「쓰는 법」은 소단원의 ## · ### 소제목 중 쓰는 때 · 예시 · 반응별 · 멈출 때 · 직접 연습 · 바로 따라 하기 절만 뽑는다(원리 · 확인 문제 · 용어 · 근거는 빼고).
     고른 글은 공통 부품 learn-note.js(LN)로 학습 노트 · 단어장에. 종합시험 장면 중엔 쓰는 법을 숨기고 끝난 뒤 복기에서 연다. */
let BOOK = null;
const dirsIn = a => (Array.isArray(v3().dirs) ? v3().dirs : []).filter(d => d.area === a);
const dirOf = id => (Array.isArray(v3().dirs) ? v3().dirs : []).find(d => d.id === id);
const dirOfWiki = w => w && (dirOf(w.dir) || (Array.isArray(v3().dirs) ? v3().dirs : []).find(d => (d.items || []).includes(w.id)));
const units = () => (BOOK && Array.isArray(BOOK.units) ? BOOK.units : []);
const chapOf = id => { for (const u of units()) { const c = (u.chapters || []).find(x => x.id === id); if (c) return { u, c }; } return null; };
/* 이 기술의 교과서 장 — 연결된 장은 모두 남기고(관련 장 보존), 내용으로 가장 맞는 「대표 장」을 앞에 둔다(2026-12-27 「거절하기 쉬운 작은 제안」이 「연락 이어가기」 장으로 가던 오류).
   점수 = 장 제목 · 장 첫 머리말 · 본문이 이 기술 이름(· 별칭)과 얼마나 같은가 + 이 기술이 그 장의 첫 연결인지. 같으면 원래 순서(단원 · 장 순). bookFor 한 곳이라 4판 교과서 단추 · 방향 화면 · 쓰는 법 · AI 프롬프트가 같은 장을 앞세운다. */
const bkNorm = s => String(s == null ? "" : s).toLowerCase().replace(/[\s·\-—–_~:;,.!?'"“”‘’()\[\]「」『』]+/g, "");
const bkGrams = s => { const g = new Set(); for (let i = 0; i < s.length - 1; i++) g.add(s.slice(i, i + 2)); return g; };
function bkSim(a, b){   /* 이름 a 가 글 b 안에 있으면 1 · 아니면 두 글자씩 겹침(Dice) */
  if (!a || !b) return 0; if (b.includes(a) || a.includes(b)) return 1;
  const A = bkGrams(a), B = bkGrams(b); if (!A.size || !B.size) return 0; let n = 0; A.forEach(x => { if (B.has(x)) n++; }); return (2 * n) / (A.size + B.size);
}
function bkScore(w, c, wid){
  const names = w ? [w.name, String(w.name || "").split(" — ")[0]].concat(Array.isArray(w.aka) ? w.aka : w.aka ? [w.aka] : []).map(bkNorm).filter(x => x.length > 1) : [];
  const title = bkNorm(c.title), md = String(c.md || ""), head = bkNorm((md.match(/^#{1,3}\s+(.*)$/m) || [, ""])[1]), body = bkNorm(md);
  let t = 0, h = 0, b = 0; names.forEach(n => { t = Math.max(t, bkSim(n, title)); h = Math.max(h, bkSim(n, head)); if (body.includes(n)) b = 1; });
  const ids = c.drillIds || [];
  return t * 100 + h * 30 + b * 10 + (ids[0] === wid ? 5 : 0) + (ids.length === 1 ? 2 : 0);
}
const bookFor = wid => {
  const L = []; units().forEach(u => (u.chapters || []).forEach(c => { if ((c.drillIds || []).includes(wid)) L.push({ u, c }); }));
  if (L.length < 2) return L; const w = wikiOf(wid);
  return L.map((x, i) => ({ x, i, s: bkScore(w, x.c, wid) })).sort((a, b) => b.s - a.s || a.i - b.i).map(o => o.x);
};
const examLock = p => { if (!p || p.state === "done") return false; const ch = chapterOf(p); return !!(p.exam || (ch && ch.exam)); };

/* ── 마크다운 → HTML (참고서 틀: 머리말 · 문단 · 목록 · 표 · > [!상자] · 정답은 접힘) ── */
function mdInl(s){
  return String(s == null ? "" : s).split("`").map((p, i) => i % 2 ? "<code>" + esc(p) + "</code>" : esc(p).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/==([^=]+?)==/g, "<mark>$1</mark>")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, "$1").replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')).join("");
}
function mdHtml(md){
  const L = String(md || "").replace(/\r/g, "").split("\n"), out = []; let i = 0;
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,6})\s+(.*)$/))) { const n = Math.min(6, m[1].length + 2); out.push(`<h${n} class="bk-h">${mdInl(m[2])}</h${n}>`); i++; continue; }
    if (/^>/.test(l)) { const q = []; while (i < L.length && /^>/.test(L[i])) { q.push(L[i].replace(/^>\s?/, "")); i++; }
      const c = (q[0] || "").match(/^\[!([^\]]+)\][-+]?\s*(.*)$/);
      if (c) { const k = c[1].trim(), rest = [c[2]].concat(q.slice(1)).join("\n");
        out.push(k === "정답" ? `<details class="bk-ans"><summary>정답 보기</summary>${mdHtml(rest)}</details>` : `<div class="bk-box ${({ 핵심: "key", 예시: "ex", 주의: "warn", 팁: "tip", 목표: "goal" })[k] || ""}"><b class="bk-bt">${esc(k)}</b>${mdHtml(rest)}</div>`); }
      else out.push(`<blockquote>${mdHtml(q.join("\n"))}</blockquote>`); continue; }
    if (/^\s*([-*]|\d+[.)])\s+/.test(l)) { const ol = /^\s*\d/.test(l), it = []; while (i < L.length && /^\s*([-*]|\d+[.)])\s+/.test(L[i])) { it.push(L[i].replace(/^\s*([-*]|\d+[.)])\s+/, "").replace(/^\[( |x)\]\s*/, "")); i++; }
      out.push(`<${ol ? "ol" : "ul"}>${it.map(x => "<li>" + mdInl(x) + "</li>").join("")}</${ol ? "ol" : "ul"}>`); continue; }
    if (/^\|/.test(l)) { const rows = []; while (i < L.length && /^\|/.test(L[i])) { if (!/^\|[\s:|-]+\|?\s*$/.test(L[i])) rows.push(L[i].replace(/^\||\|\s*$/g, "").split("|")); i++; }
      out.push(`<div class="bk-tw"><table>${rows.map((r, k) => "<tr>" + r.map(x => `<${k ? "td" : "th"}>${mdInl(x.trim())}</${k ? "td" : "th"}>`).join("") + "</tr>").join("")}</table></div>`); continue; }
    if (/^(-{3,}|\*{3,})$/.test(l.trim())) { out.push("<hr>"); i++; continue; }
    const p = []; while (i < L.length && L[i].trim() && !/^(#{1,6}\s|>|\s*([-*]|\d+[.)])\s|\|)/.test(L[i])) { p.push(L[i]); i++; }
    out.push(`<p>${p.map(mdInl).join("<br>")}</p>`);
  }
  return out.join("");
}
/* 소단원 md 를 「## · ### 소제목」마다 나눈다 — 「쓰는 법」 절만 꺼내 훈련 중 시트 · 학습 노트 · AI 코칭에 쓴다.
   교과서 실제 모양(2026-12-14): ### 이럴 때 써요 · 원리 해설 · 상대가 한 말 → 내 말·행동 예시 · 왜 이렇게 하나 · 반응별 다음 한마디 · 멈출 때와 수습 ·
   직접 연습 · 좋은 예 · 아쉬운 예 · 바로 따라 하기 · 확인 문제 · 용어 · 근거. # 은 소단원 제목이라 나누지 않는다. */
function mdSecs(md){
  const S = []; let cur = { h: "", b: [] };
  String(md || "").replace(/\r/g, "").split("\n").forEach(l => { const m = l.match(/^#{2,3}\s+(.*)$/); if (m) { if (cur.h || cur.b.join("").trim()) S.push(cur); cur = { h: m[1].trim(), b: [] }; } else cur.b.push(l); });
  if (cur.h || cur.b.join("").trim()) S.push(cur);
  return S.map(s => ({ h: s.h, md: s.b.join("\n").trim() }));
}
const HOW = /쓰는 ?(법|때)|쓸 ?때|이럴 ?때|사용법|이렇게 써|상대가 한 말|내 말|반응별|다음 한마디|멈출|수습|대처|직접 연습|좋은 예|아쉬운 예|바로 따라|단서 카드/;
const NOTHOW = /확인 문제|정답|용어|근거|출처/;   /* 정답은 접힌 채 교과서에만 — 쓰는 법 · 프롬프트로 새지 않게 */
function dropAns(md){ let on = false; return String(md || "").split("\n").filter(l => { if (/^>\s?\[!정답\]/.test(l)) { on = true; return false; } if (on && /^>/.test(l)) return false; on = false; return true; }).join("\n").trim(); }
const howSecs = md => mdSecs(md).filter(s => s.h && HOW.test(s.h) && !NOTHOW.test(s.h)).map(s => ({ h: s.h, md: dropAns(s.md) }));
function howOf(wid){   /* 이 기술 「쓰는 법」 — 교과서 소단원에서 해당 절만(없으면 원리 앞 첫 절 하나 · 그것도 없으면 위키의 단계 · 예) */
  const out = [];
  bookFor(wid).forEach(({ u, c }) => { const H = howSecs(c.md), S = mdSecs(c.md).filter(s => !NOTHOW.test(s.h)); out.push({ u, c, secs: H.length ? H : S.slice(0, 1) }); });
  return out;
}
const mdPlain = s => String(s || "").replace(/^>\s?\[![^\]]+\][-+]?\s*/gm, "").replace(/^\|[\s:|-]+\|?\s*$/gm, "").replace(/\|/g, " · ").replace(/[#>*=`]/g, "").replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1").replace(/\s+/g, " ").replace(/^( · )+|( · )+$/g, "").trim();
function howText(wid, n){   /* 프롬프트용 — 짧게 */
  const H = howOf(wid); if (!H.length) return "";
  return H.map(x => x.secs.map(s => `${s.h}: ${mdPlain(s.md)}`).join(" / ")).join(" / ").slice(0, n || 900);
}

/* ── 방향 → 장면 고르기 (#a/dir/<id> · #b/dir/<id>) ── */
function dirCard(v, d, rec){
  const S = itemStats(), main = d.items && d.items[0], na = Math.max(0, (d.items || []).length - 1);
  return `<a class="pickcard dircard" href="#${v}/dir/${esc(d.id)}"><span class="n" aria-hidden="true">›</span><span class="tx"><b>${esc(d.name)}${rec ? ` <span class="pill me">추천</span>` : ""}</b><span>${esc(d.one || "")}</span>
    <span class="tiny muted">${S[main] ? `지난 ${S[main].pts}/${S[main].max}` : "처음"}${na ? ` · 응용 ${na}` : ""}${bookFor(main).length ? " · 📘 교과서" : ""}</span></span><span class="go" aria-hidden="true">›</span></a>`;
}
function sceneBtns(v, w){
  const sc = w.scenes || [], S = itemStats()[w.id];
  return `<div class="stack tight">${sc.map((s, i) => `<button type="button" class="pickcard" data-v3scene="${esc(w.id)}" data-v3si="${i}"><span class="n num" aria-hidden="true">${i + 1}</span><span class="tx"><b>${esc(s.situ)}</b><span class="tiny muted">${S ? `이 기술 ${S.n}번 채점` : "처음"} · 3턴</span></span><span class="go" aria-hidden="true">▶</span></button>`).join("")}
    <div class="sendrow"><input class="in" id="v3-mysc-${esc(w.id)}" placeholder="원하는 장면 직접 — 예: 회사 회식 2차에서 옆자리" aria-label="${esc(w.name)} — 원하는 장면 직접 쓰기"><button type="button" class="btn pri" data-v3mysc="${esc(w.id)}" aria-label="이 장면으로 시작">▶</button></div></div>`;
}
function bookBlock(v, wid, open){
  const B = bookFor(wid); if (!B.length) return "";
  return `<section class="card stack tight" data-learnpick><h3 class="sec-t">📘 교과서 · 기술 쓰는 법</h3>${B.map(({ u, c }) => `<details class="bk-ch"${open ? " open" : ""}><summary><b>${esc(c.title)}</b> <span class="tiny muted">${esc(u.title)}</span></summary><div class="bk-doc">${mdHtml(c.md)}</div>
    <div class="btns" data-learnskip>${LNbtn(c, u)}<a class="btn sm" href="#${v}/book/${esc(u.id)}/${esc(c.id)}">교과서에서 이 장</a></div></details>`).join("")}</section>`;
}
const LNbtn = (c, u) => window.LN ? LN.btn({ t: c.title, flow: howSecs(c.md).map(s => s.h + " — " + mdPlain(s.md).slice(0, 120)).slice(0, 8), src: "큰바위 교과서 · " + u.title, full: c.md }, "📒 학습 노트로") : "";
function dirView(v, id){   /* 7판 — 제목 → 「지금 연습」(상황 하나 + 답 칸, br-v7.js dirPractice) → 핵심 정보 · 교과서 · 상세 위키 → 관련 상황 예시(눌러서 바로 답하기). 방법 고르기 · 코치 새 장면 · 응용은 「다른 연습 방법」에 접는다 */
  const d = dirOf(id); if (!d) return `<div class="center card stack tight"><p class="lead">이 훈련 방향을 못 찾았어요</p><a class="btn" href="#${v}">처음으로</a></div>`;
  const A = areaOf(d.area), it = (d.items || []).map(wikiOf).filter(Boolean);
  const w0 = wikiOf(d.id) || it[0], m = m7Dir(d.id);
  const head = `<section class="card stack tight whead ${tone(d.area)}"><div class="row"><span class="pill">${areaIcon(A)} ${esc(A ? A.name : "")} · 기술</span><span class="sp"></span><a href="#${v}/score/${esc(d.id)}" aria-label="체득 근거 보기" style="text-decoration:none">${m7Chip(m)}</a></div><h2 class="lead">${esc(d.name)}</h2><p class="sub">${esc(d.one || "")}</p>${w0 ? techStats(w0) : ""}
    <div class="btns">${favStar7("dir:" + d.id, d.name)}${w0 ? realBtn7("", w0.id) : ""}</div></section>`;
  const w = w0; if (!w) return head;
  const L = techPool(w.id);
  const sits = L.length ? `<details class="more sits7" data-keep="sits:${esc(w.id)}"${keepOpen("sits:" + w.id, true)}><summary>관련 상황 예시 ${L.length}개 — 눌러서 바로 답하기</summary><div class="sitlist">${L.slice(0, 8).map(x => sitCard(v, x, w.id)).join("")}</div>${L.length > 8 ? `<details class="more"><summary>나머지 ${L.length - 8}개</summary><div class="sitlist">${L.slice(8, 48).map(x => sitCard(v, x, w.id)).join("")}</div></details>` : ""}</details>`
    : "";
  return `<div class="two"><div class="stack">${head}${dirPractice(v, w)}${techCard(v, w, true, "core:" + w.id)}${bookBlock(v, w.id)}<a class="btn" href="#${v}/wiki/${esc(w.id)}">▤ 상세 위키 — 원리 · 근거 · 단서 ›</a>${sits}
    <details class="more" data-keep="dirm"${keepOpen("dirm", false)}><summary>다른 연습 방법 — 따라 하기 · 반복 · 새 문제 · 비교 · 상황극 · 코치 새 장면 · 응용</summary><div class="stack">${techModes(v, w)}
    <section class="stack tight"><h3 class="sec-t">코치가 새 장면 만들기 <span class="tiny muted">골라서 바로 상황극 · 3턴</span></h3>${sceneBtns(v, w)}</section>${applyList(v, w)}</div></details></div><aside class="side stack">${WIDE.matches ? rubricPeek(w) + WT.slot("dir-" + id, coachCfg()) : rubricPeek(w)}</aside></div>`;
}
/* 응용 — 같은 기술을 다른 각도로(코미디언 연습법 · 분석 영상에서 온 것). 따로 메뉴 없이 그 기술 아래 접어 둔다 */
const appliesOf = w => wikis().filter(x => x.kind === "apply" && x.parent === w.id);
function applyList(v, w){
  const L = appliesOf(w), S = itemStats(); if (!L.length) return "";
  return `<section class="stack tight"><h3 class="sec-t">응용 <span class="tiny muted">${L.length}가지 · 골라서 · 순서 없음</span></h3>
    ${L.map(x => `<details class="card dgrp"><summary><span class="tx"><b>${esc(x.name)}</b><span class="tiny muted">${esc(x.one || "")}</span></span><span class="tiny muted num">${S[x.id] ? S[x.id].pts + "/" + S[x.id].max : "처음"}</span></summary>
      <div class="stack tight">${sceneBtns(v, x)}${bookBlock(v, x.id)}<a class="small" href="#${v}/wiki/${esc(x.id)}">위키 · 원리와 근거 →</a></div></details>`).join("")}</section>`;
}
function rubricPeek(w){ return (w.criteria || []).length ? `<section class="card stack tight"><h3 class="sec-t">채점하는 행동</h3><ul class="small">${w.criteria.map(c => `<li>${esc(c)}</li>`).join("")}</ul><p class="tiny muted">내가 한 말 · 행동만 봐요.</p></section>` : ""; }
function startScene(v, wid, situ){
  const w = wikiOf(wid); if (!w || !situ) return;
  const rel = (w.parent && wikiOf(w.parent) ? [w.parent] : (w.related || []).filter(wikiOf)).slice(0, 1), focus = [wid].concat(rel);
  newPlay({ v, area: w.area, focus, body: w.area === bodyArea(), turnsMax: 3, level: lsGet("br.v3cues", true) ? "learn" : "check", scene: { situation: situ, fixed: true } });
}

/* ── 교과서 (#a/book · #a/book/<단원>) ── */
function bookView(v, uid0){
  if (!units().length) return `<div class="center card stack tight"><p class="lead">교과서가 아직 없어요</p><p class="sub">볼트 「큰바위 훈련기 앱/textbook-v3.json」이 생기면 맥이 몇 초 안에 올려요. 그동안 위키 · 훈련은 그대로 돼요.</p><a class="btn" href="#${v}/wiki">위키</a></div>`;
  const u = uid0 && units().find(x => x.id === uid0);
  if (!u) return `<div class="center stack"><h2 class="lead">📘 교과서</h2><p class="sub">훈련 방향마다 쓰는 법 · 예 · 확인 문제. 순서 없이 필요한 곳부터.</p>
    ${units().map(x => `<a class="card li" href="#${v}/book/${esc(x.id)}"><div class="tx"><b>${esc(x.title)}</b><span>${esc((x.summary || "").replace(/[#>*=`]/g, "").slice(0, 90))}</span><span class="tiny muted">소단원 ${(x.chapters || []).length}</span></div><span class="go">›</span></a>`).join("")}</div>`;
  return `<div class="center stack" data-learnpick><a class="small" href="#${v}/book" data-learnskip>← 교과서 목차</a><section class="card stack tight"><h2 class="lead">${esc(u.title)}</h2><div class="bk-doc">${mdHtml(u.summary)}</div></section>
    ${(u.chapters || []).map(c => { const ws = (c.drillIds || []).map(wikiOf).filter(Boolean), fk = "bk:" + c.id;
      return `<details class="card bk-ch" id="bk-${esc(c.id)}"><summary><b>${esc(c.title)}</b>${ws.length ? ` <span class="tiny muted">${ws.map(w => esc(w.name)).join(" · ")}</span>` : ""}</summary><div class="bk-doc">${mdHtml(c.md)}</div>
        <label class="lb" for="bk-my-${esc(c.id)}" data-learnskip>내 답 · 메모 <span class="tiny muted">(이 기기에 남아요)</span></label><textarea class="in" id="bk-my-${esc(c.id)}" data-draft="br.bk.${esc(c.id)}" data-learnskip placeholder="확인 문제 내 답을 먼저 써 보고 정답을 펼쳐요"></textarea>
        <div class="btns" data-learnskip>${(d => d.wid ? `<button type="button" class="btn pri sm" data-v7fgo="${esc(d.from)}" title="${esc(via7(d))}">${esc(goLbl7(d).replace("바로 연습", "바로 답하기"))}</button>` : "")(chapDrill(c))}${ws[0] ? `<button type="button" class="btn sm" data-v3drill="${esc(ws[0].id)}">코치 장면으로 연습</button>` : ""}<button type="button" class="btn sm star" data-v3fav="${esc(fk)}" aria-pressed="${isFav(fk)}">${isFav(fk) ? "★ 내 것" : "☆ 내 것"}</button>${LNbtn(c, u)}</div></details>`; }).join("")}
    ${u.review ? `<details class="card bk-ch"><summary><b>단원 정리 · 확인 문제</b></summary><div class="bk-doc">${mdHtml(u.review)}</div></details>` : ""}${window.LN ? LN.HINT : ""}</div>`;
}
/* 훈련 중 「기술 쓰는 법」 — 시트로 열어 답 칸은 그대로 둔다. 종합시험 장면 중엔 숨긴다(끝난 뒤 복기에서) */
function howSheet(wid){
  const w = wikiOf(wid), H = howOf(wid), p = PLAYS[route().pid];
  if (p && examLock(p)) return `<p class="small">종합시험 중엔 쓰는 법을 숨겨요 — 끝나면 복기에서 기술마다 열 수 있어요.</p>`;
  if (!w) return `<p class="small">이 기술을 못 찾았어요.</p>`;
  const body = H.length ? H.map(({ u, c, secs }) => `<div class="stack tight" data-learnpick><b class="small">${esc(c.title)} <span class="tiny muted">${esc(u.title)}</span></b>${secs.map(s => `<div class="bk-doc">${s.h ? `<h4 class="bk-h">${esc(s.h)}</h4>` : ""}${mdHtml(s.md)}</div>`).join("")}<div class="btns" data-learnskip>${LNbtn(c, u)}</div></div>`).join("")
    : `<div class="bk-doc" data-learnpick>${(w.steps || []).length ? `<ol>${w.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}${(w.good || []).map(g => `<p class="exg">✓ ${esc(g)}</p>`).join("")}${w.caution ? `<p class="small">주의 · ${esc(w.caution)}</p>` : ""}</div><p class="tiny muted">교과서가 생기면 여기 「쓰는 때 · 내 말 · 상대 반응별 · 멈출 때」가 떠요.</p>`;
  return `<p class="tiny muted">답 칸은 그대로 있어요 — 닫고 이어서 쓰면 돼요.</p>${body}<div class="btns"><a class="btn sm" href="#${route().v || "a"}/wiki/${esc(wid)}">위키 전체</a><button type="button" class="btn sm" data-v3close>닫고 이어서</button></div>`;
}
function howChips(p){
  if (examLock(p)) return `<p class="tiny muted">종합시험 — 쓰는 법 · 해석 도움은 끝난 뒤 복기에서 열어요.</p>`;
  const F = (p.focus || []).map(wikiOf).filter(Boolean); if (!F.length) return "";
  return `<div class="chips how" role="group" aria-label="기술 쓰는 법">${F.map(w => `<button type="button" class="chip sm" data-v3how="${esc(w.id)}">📘 ${esc(w.name)} 쓰는 법</button>`).join("")}</div>`;
}
