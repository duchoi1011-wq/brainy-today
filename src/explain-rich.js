/* ───────── 설명을 GPT 대화처럼 — 광고 실습 · 강의 실습 공통 (course.html · ad.html 이 끼움 · 2026-12-17 동욱
   「교과서 설명칸을 지피티대화의 이런 설명처럼 최적화 … 함께 하는 챗에도」 · 「지피티와의 이런대화 방식이 교과서와 함께하는 챗에도 그대로 적용되면 좋겠어」) ─────────
   · ER.block(마크다운, opt) — 교과서 요약(광고 과 노트 · 강의 위키 요약 · 배운 것) · 같이 하기 답 · 개념 더 설명 답을 같은 모양으로 그린다.
     결론 먼저 → 소제목 + 짧은 글 → 내용에 맞는 형식 하나(얇은 가로선 표 · 단계·갈래가 합쳐지는 도식 · 아이콘 목록 · 숫자 타일 · 같은 단위 막대 · 사진) → 출처.
   · 형식 블록(맥 AI 가 답에 쓴다 — 규칙은 ER.RULE 한 곳):
       ```흐름   한 줄 = 한 단계 · 「 | 」 = 나란한 상자(갈래) · 「제목 :: 작은 설명」 · 앞에 「!」 강조 · 「!!」 결론 · 「캡션: …」
       ```목록   한 줄 = 「아이콘 제목 :: 작은 부제 :: 짧은 설명」 (부제는 빼도 됨)
       ```숫자   한 줄 = 「이름 :: 값 :: 단위·조건」 — 핵심 숫자 2~4개
       ```막대   「# 묶음 이름」 · 「이름 :: 숫자 :: 보이는 값」 · 「주: …」 — 같은 단위만 (가장 큰 값 = 100%)
       ```사진   한 줄 = 「결과 폴더 파일 이름 :: 제목 :: 설명」 (제목이 없으면 가로 사진 묶음) · 본문 한 줄 ![설명](파일 이름) 도 된다
       출처: 이름(https://…) · 이름   ← 줄 하나, 점선 밑줄 링크로
   · 사진은 opt.media(그 과·칸 결과 폴더 미리보기 — WM 목록)에 있는 것만 보인다. 바깥 주소 그림은 불러오지 않고 링크 글로만 (이미지 생성·외부 수집 없음).
   · ER.mediaNote(media) — AI 에 보낼 「확인된 사진 파일 이름 + 진행.md 맥락」 줄 (같이 하기 · 개념 더 설명 · 참고서 만들기가 같이 쓴다).
   · 크게 보기는 WM.show(work-media.js) — data-lb.  esc 는 common.js. 시험: node tests/er/run.mjs */
window.ER = (() => {
  /* 설명 품질이 먼저, 형식은 이해를 도울 때만 (2026-12-17 동욱 「지피티 챗과 같이 자연스럽고 직관적이고 자세한 설명의 방식을 담고싶어」) */
  const RULE = [
    "[설명하는 법 — GPT 대화처럼 자연스럽고 자세하게] 형식 채우기보다 설명 품질이 먼저다.",
    "- 먼저 읽는다: 동욱이 무엇을 왜 묻는지(질문 의도) · 동욱의 수준(광고·강의를 처음 배우는 1인 사업가, 폰일 수 있음) · 지금 과(칸)와 앞 대화의 맥락.",
    "- 첫 문단은 궁금한 것의 답 자체다. 인사 · 질문 되풀이 · 「좋은 질문」 같은 말로 시작하지 않는다.",
    "- 그다음 왜 그런지 · 어떻게 되는지를 쉬운 말로 충분히 푼다. 추상적인 말만 하지 말고 이 과의 실제 상황 · 구체적 사례 · 숫자로 보여 준다(예: 방문 100명 중 2명 결제 = 전환율 2%). 전문용어는 처음 나올 때 괄호로 쉬운 뜻.",
    "- 길이는 질문이 정한다. 「짧게만」 줄이지도, 정해진 목차를 채우지도 않는다. 내용이 나뉠 때만 「### 소제목」, 문단은 2~4문장.",
    "- 그림 · 표는 이해를 돕는 그 자리에만, 맞는 것 하나를 고른다(필요 없으면 글만). 넣었으면 바로 아래에 「무엇을 보면 되는지」 해석 한두 문장을 붙인다:",
    "  · 비교 → 2~3열 마크다운 표(머리줄 + |---| 줄, 칸 글은 짧게).",
    "  · 과정 · 원인과 결과 · 여러 입력이 합쳐지는 일 → ```흐름 블록: 한 줄이 한 단계, 「 | 」로 나란한 상자(갈래), 「제목 :: 작은 설명」, 앞에 「!」 강조 · 「!!」 결론, 끝에 「캡션: 한 줄」(선택).",
    "  · 종류 · 선택지 3~5개 → ```목록 블록: 한 줄에 「이모지 하나 제목 :: 작은 부제 :: 짧은 설명」.",
    "  · 핵심 숫자 2~4개 → ```숫자 블록: 「이름 :: 값 :: 단위·조건」. 같은 단위 값 비교 → ```막대 블록: 「# 묶음 이름」 · 「이름 :: 숫자 :: 보이는 값」 · 「주: 기준」.",
    "  · 이 과(칸) 결과 폴더에 실제 화면 · 캡처가 있을 때만 → ```사진 블록: 「파일 이름 :: 제목 :: 짧은 설명」(한 장이면 본문 줄 ![설명](파일 이름)). 없는 파일 · 바깥 그림 주소는 쓰지 않는다.",
    "- 수치로 원인을 물으면 첫 문장부터 확실한 변화와 알 수 없는 원인을 구분한다. 두 기간의 합계만으로는 누가 결제했는지, 추가 방문의 결제 수·구매 의도·이탈 지점을 알 수 없다. 방문 횟수와 사람 수를 바꾸지 않는다. 전환율 변화는 관찰 결과이며 원인을 증명하지 않는다. 가설은 가설로 밝히고 무엇을 비교하면 확인할 수 있는지 한 가지 짚는다. 그림·표 안에도 같은 기준을 지킨다. 예를 들어 두 기간 모두 결제 2건이면 ‘전체 결제 건수의 차이는 0건’이다. ‘늘어난 방문에서 결제 0건’이라는 추론은 계산으로도 쓸 수 없으니 답에서 뺀다. 횟수가 기준이면 전환율은 결제 건수 ÷ 방문 횟수다.",
    "- 같은 수치를 글·목록·그림으로 거듭 나열하지 않는다. 한 질문에 가장 알맞은 표현을 골라 보여 준 뒤 그 의미를 풀어 준다.",
    "- 사실 · 가정 · 예시를 섞지 않는다: 확인한 자료는 그대로, 어림은 「가정하면」, 지어낸 예는 「예를 들어」로 밝힌다. 숫자 · 이름은 교과서 · 결과 · 확인한 자료에만 기댄다. 근거가 있으면 끝에 「출처: 이름(https://주소) · 교과서 이 과」 한 줄.",
    "- 필요할 때만 끝에 「**확인할 곳:** 서비스 이름 › 메뉴 경로」나 「**다음 행동:** …」로 동욱의 일에 잇는다. 복습 문제 · 되묻는 질문을 덧붙이지 않는다(동욱이 요청했을 때만).",
    "- 후속 질문은 앞 대화를 잇는다: 「그럼」「거기」「그 숫자」가 가리키는 것을 앞 답에서 받고, 새로 물은 부분에만 답한다. 위치만 물으면 경로와 바로 할 일만 두세 문장으로 끝낸다. 맥 AI가 작업하는 경로를 사용자가 보고 있는 화면이나 폴더로 추정하지 않는다. 예) 「방문이 늘었는데 왜 결제는 그대로야?」 다음 「그럼 어디서 봐?」 → 원인 설명은 빼고, 볼 지표(전환율 · 장바구니 이탈)와 확인 경로만.",
    "- HTML은 쓰지 않는다. 블록 이름은 위 다섯 개(흐름 · 목록 · 숫자 · 막대 · 사진)만 쓴다."
  ].join("\n");

  const KIND = { flow: "flow", 흐름: "flow", 과정: "flow", 도식: "flow", cards: "cards", 목록: "cards", 항목: "cards",
    stats: "stats", 숫자: "stats", bars: "bars", 막대: "bars", 그래프: "bars", photos: "photos", 사진: "photos", 캡처: "photos" };
  const LI = /^(\s*)([-*+•]|\d+[.)])\s+(.*)$/;
  const IMG = /^!\[([^\]]*)\]\(<?([^)<>]+?)>?\)\s*$/;   // 파일 이름에 빈칸 있어도 됨 (「1 방문 리포트.png」)
  const SRC = /^\s*(?:\*\*)?(출처|근거|참고 자료)(?:\*\*)?\s*[:：]\s*(?:\*\*)?\s*(.+)$/;
  const ICON = /^(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)\s*/u;
  const isUrl = u => /^https?:\/\/[^\s"'<>]+$/.test(u);
  const special = l => /^```/.test(l.trim()) || /^#{1,6}\s/.test(l) || /^\s*\|/.test(l) || /^>/.test(l) || LI.test(l) || /^\s*(-{3,}|\*{3,})\s*$/.test(l) || IMG.test(l.trim()) || SRC.test(l);
  /* 기존 자료의 「검색 → 클릭 → 구매」 한 줄(3~7칸, 칸마다 짧게)도 흐름 그림으로 — 볼트 글을 고치지 않고 교과서가 바로 좋아지게 */
  const chain = t => { const P = String(t).replace(/\*\*/g, "").split(/\s+(?:→|->|⇒)\s+/); return P.length >= 3 && P.length <= 7 && P.every(x => x.trim() && x.length <= 24 && !/[.。?!]$/.test(x.trim())) ? P : null; };

  /* 글 안 꾸밈 — `코드` · **굵게** · ==형광펜== · [이름](https 주소) · [[위키|별명]] · ★ */
  function inl(s) {
    return String(s == null ? "" : s).split("`").map((p, i) => i % 2 ? "<code>" + esc(p) + "</code>" :
      esc(p).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/==([^=]+?)==/g, '<mark class="er-mk">$1</mark>')
        .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, "$1")
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
        .replace(/★/g, '<span class="star">★</span>')).join("");
  }
  const parts = l => String(l).split(/\s*::\s*/).map(x => x.trim());
  const iconOf = t => { const m = ICON.exec(t); return m ? [m[1], t.slice(m[0].length).trim()] : ["", t]; };
  const cap = c => c ? `<figcaption class="er-cap">${inl(c)}</figcaption>` : "";
  const capOf = L => { let c = ""; const rest = L.filter(l => { const m = /^\s*(?:캡션|caption)\s*[:：]\s*(.+)$/i.exec(l) || /^\s*※\s*(.+)$/.exec(l); if (m) { c = m[1]; return false; } return true; }); return [rest, c]; };

  /* 흐름 — 단계 · 갈래가 합쳐지는 도식. 칸 수가 같으면 칸마다 화살표, 다르면(합쳐짐 · 갈라짐) 가운데 하나 */
  function flow(L) {
    let [rest, c] = capOf(L);
    rest = rest.map(l => l.trim().replace(/^(?:[-*•]|\d+[.)]|[→↓⇣])\s*/, "")).filter(Boolean);
    if (rest.length === 1 && / → /.test(rest[0]) && !/\|/.test(rest[0])) rest = rest[0].split(/\s*→\s*/);
    const rows = rest.map(l => l.split(/\s+[|｜]\s+|\s*[|｜]\s*/).map(x => x.trim()).filter(Boolean)).filter(r => r.length);
    if (!rows.length) return "";
    const box = (t, first) => {
      let k = "";
      if (/^!!/.test(t)) { k = " end"; t = t.slice(2).trim(); } else if (/^!/.test(t)) { k = " hot"; t = t.slice(1).trim(); }
      const [ic, rest2] = iconOf(t), [h, ...sub] = parts(rest2);
      return `<div class="er-box${k}${first && !k ? " in" : ""}">${ic ? `<span class="er-ic" aria-hidden="true">${esc(ic)}</span>` : ""}<b>${inl(h)}</b>${sub.length ? `<small>${inl(sub.join(" · "))}</small>` : ""}</div>`;
    };
    let h = "";
    rows.forEach((r, i) => {
      if (i) { const a = rows[i - 1].length, b = r.length, n = a === b && a > 1 && a <= 3 ? a : 1;
        h += `<div class="er-ar" aria-hidden="true" style="--n:${n}">${"<span>↓</span>".repeat(n)}</div>`; }
      h += `<div class="er-row" style="--n:${Math.min(r.length, 3)}">${r.map(t => box(t, i === 0 && r.length > 1)).join("")}</div>`;
    });
    return `<figure class="er-flow" aria-label="흐름 그림 · ${rows.length}단계">${h}${cap(c)}</figure>`;
  }
  /* 짧은 단계 줄 — 「검색 → 클릭 → 구매」를 옆으로 이어지는 칸으로 (폰에서는 줄바꿈) */
  const steps = P => `<ol class="er-steps" aria-label="순서 ${P.length}단계">${P.map(x => `<li><span>${inl(x.trim())}</span></li>`).join("")}</ol>`;
  /* 아이콘 목록 — 아이콘 · 제목 · 작은 부제 · 짧은 설명 */
  function cards(L) {
    const [rest, c] = capOf(L), it = rest.map(l => l.trim().replace(/^(?:[-*•]|\d+[.)])\s*/, "")).filter(Boolean);
    if (!it.length) return "";
    return `<figure class="er-cards"><ul>${it.map(l => { const [ic, t] = iconOf(l), p = parts(t), sub = p.length >= 3 ? p[1] : "", d = p.length >= 3 ? p.slice(2).join(" · ") : p[1] || "";
      return `<li>${ic ? `<span class="er-ic" aria-hidden="true">${esc(ic)}</span>` : ""}<div><b>${inl(p[0])}</b>${sub ? `<small>${inl(sub)}</small>` : ""}${d ? `<p>${inl(d)}</p>` : ""}</div></li>`; }).join("")}</ul>${cap(c)}</figure>`;
  }
  /* 숫자 타일 — 이름 · 큰 값 · 단위·조건 */
  function stats(L) {
    const [rest, c] = capOf(L), it = rest.map(l => parts(l.trim().replace(/^(?:[-*•])\s*/, ""))).filter(p => p[0] && p[1]);
    if (!it.length) return "";
    return `<figure class="er-stats"><div class="er-sg">${it.map(p => `<div class="er-st"><span>${inl(p[0])}</span><b>${inl(p[1])}</b>${p[2] ? `<small>${inl(p.slice(2).join(" · "))}</small>` : ""}</div>`).join("")}</div>${cap(c)}</figure>`;
  }
  /* 막대 — 같은 단위만. 블록 안 가장 큰 |값| = 100%. 글(값)은 늘 원래 쓴 그대로 보인다 — 막대는 꾸밈(aria-hidden)
     0 = 막대 없음(빈 칸) · 모두 0 이어도 줄과 값은 남는다 · 음수 = 다른 색 막대 + 원값 · 숫자로 못 읽는 값 = 막대 없이 원값만 (2026-12-18 검수) */
  const num = x => { const t = String(x == null ? "" : x).replace(/[−–]/g, "-").replace(/,/g, "").trim(), m = /-?\d+(?:\.\d+)?/.exec(t); return m ? parseFloat(m[0]) : NaN; };
  function bars(L) {
    const [rest, c] = capOf(L), G = []; let note = "", g = null;
    rest.forEach(l => {
      l = l.trim(); if (!l) return;
      const hd = /^#{1,6}\s+(.+)$/.exec(l), nt = /^\s*(?:주|기준|단위)\s*[:：]\s*(.+)$/.exec(l);
      if (hd) { g = { h: hd[1], R: [] }; G.push(g); return; }
      if (nt) { note += (note ? " · " : "") + nt[1]; return; }
      const p = parts(l.replace(/^(?:[-*•])\s*/, ""));
      if (!p[0] || p.length < 2) return;
      const v = num(p[1]);
      if (!g) { g = { h: "", R: [] }; G.push(g); }
      let k = p[0], hot = false; if (/^!/.test(k)) { hot = true; k = k.replace(/^!+\s*/, ""); }
      g.R.push({ k, v, s: p[2] || p[1], hot });
    });
    const R = G.flatMap(x => x.R); if (!R.length) return "";
    const max = Math.max(0, ...R.filter(r => isFinite(r.v)).map(r => Math.abs(r.v)));
    const bar = r => !isFinite(r.v) ? '<span class="er-bb na" aria-hidden="true"></span>'
      : `<span class="er-bb${r.v < 0 ? " neg" : ""}" aria-hidden="true">${r.v && max ? `<i style="width:${Math.max(1.5, Math.abs(r.v) / max * 100).toFixed(1)}%"></i>` : ""}</span>`;
    return `<figure class="er-bars">${G.filter(x => x.R.length).map(x => `${x.h ? `<p class="er-bh">${inl(x.h)}</p>` : ""}<ul>${x.R.map(r =>
      `<li${r.hot ? ' class="hot"' : ""}><span class="er-bk">${inl(r.k)}</span>${bar(r)}<span class="er-bv">${inl(r.s)}</span></li>`).join("")}</ul>`).join("")}${note || c ? `<figcaption class="er-cap">${inl([note, c].filter(Boolean).join(" · "))}</figcaption>` : ""}</figure>`;
  }
  /* 사진 — 결과 폴더 미리보기(opt.media)에 있는 것만. 못 찾으면 이름 글만, 바깥 주소는 링크 글로만 */
  function finder(media) {
    const L = (typeof media === "function" ? media() : media) || [];
    return f => {
      f = String(f || "").trim().replace(/^\.?\//, ""); if (!f || isUrl(f)) return null;
      const n = f.split("/").pop(), nm = i => (window.WM ? WM.nameOf(i) : i.n || "");
      return L.find(m => m.p === f) || L.find(m => String(m.p || "").endsWith("/" + f)) || L.find(m => String(m.p || "").split("/").pop() === n) || L.find(m => nm(m) === f) || null;
    };
  }
  function photo(i, alt, lk, all) {
    if (!i || !i.url) return null;
    const n = all.push(i) - 1, nm = window.WM ? WM.nameOf(i) : i.n || "";   // lk 가 비면 block() 이 다 그린 뒤 사진 목록으로 정한 열쇠로 바꾼다
    return `<button type="button" class="er-ph" data-lb="${esc(lk)}|${n}" aria-label="${esc((alt || nm) + " 크게 보기")}"><img src="${esc(i.url)}" alt="${esc(alt || nm)}" loading="lazy" decoding="async">${i.k === "vid" ? '<span class="er-pv" aria-hidden="true">▶</span>' : ""}</button>`;
  }
  const missing = (f, alt) => isUrl(f) ? `<a class="er-miss" href="${esc(f)}" target="_blank" rel="noopener">🔗 ${esc(alt || "바깥 자료 열기")}</a>`
    : `<span class="er-miss">🖼 ${esc(alt || f)} <small>· 결과 폴더에 아직 없어요</small></span>`;
  function photos(L, o, st) {
    const [rest, c] = capOf(L), it = rest.map(l => parts(l.trim().replace(/^(?:[-*•]|\d+[.)])\s*/, ""))).filter(p => p[0]);
    if (!it.length) return "";
    const list = it.some(p => p.length > 1);
    const rows = it.map(p => { const i = st.find(p[0]), ph = photo(i, p[1] || "", st.lk, st.all) || missing(p[0], p[1]);
      return list ? `<li>${ph}<div>${p[1] ? `<b>${inl(p[1])}</b>` : ""}${p[2] ? `<p>${inl(p[2])}</p>` : ""}${p[3] ? `<small>${inl(p.slice(3).join(" · "))}</small>` : ""}</div></li>` : `<li>${ph}</li>`; }).join("");
    return `<figure class="${list ? "er-plist" : "er-gal"}"><ul>${rows}</ul>${cap(c)}</figure>`;
  }
  /* 출처 줄 — 「이름(https://…)」 · [이름](주소) · 이름 → 점선 밑줄 링크 · 글 */
  function sources(s) {
    const L = String(s).split(/\s+·\s+|\s*,\s+|\s*;\s*/).map(x => x.trim()).filter(Boolean);
    return `<p class="er-src"><span class="er-sl">출처</span>${L.map(x => {
      let m = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(x) || /^(.+?)\s*[(（](https?:\/\/[^)）\s]+)[)）]$/.exec(x);
      if (m) return `<a href="${esc(m[2])}" target="_blank" rel="noopener">${esc(m[1])}</a>`;
      if (isUrl(x)) { let host = x; try { host = new URL(x).hostname.replace(/^www\./, ""); } catch (e) { /* 주소 모양만 맞고 못 읽으면 그대로 */ } return `<a href="${esc(x)}" target="_blank" rel="noopener">${esc(host)}</a>`; }
      return `<span>${inl(x)}</span>`;
    }).join('<span class="er-dot" aria-hidden="true">·</span>')}</p>`;
  }
  const BOX = { 목표: "🎯 학습 목표", 핵심: "★ 핵심", 예시: "예시", 주의: "⚠ 주의", 팁: "💡 팁" };
  function quote(q, o, st) {
    const m = /^\[!([^\]]+)\]\s*(.*)$/.exec(q[0] || "");
    if (!m) return `<blockquote>${body(q, o, st)}</blockquote>`;
    const t = m[1].trim(), rest = q.slice(1);
    if (t === "정답") return `<details class="er-ans"><summary>정답과 해설 보기</summary><p><b>정답</b> ${inl(m[2])}</p>${body(rest, o, st)}</details>`;
    return `<div class="er-co"><p class="er-coh">${esc(BOX[t] || t)}</p>${m[2] ? `<p>${inl(m[2])}</p>` : ""}${body(rest, o, st)}</div>`;
  }
  function table(rows) {
    const R = [], hd = rows.length > 1 && /^\s*\|?[\s:|-]+\|?\s*$/.test(rows[1]) && /-/.test(rows[1]);
    rows.forEach((r, k) => { if (/^\s*\|?[\s:|-]+\|?\s*$/.test(r) && /-/.test(r)) return; R.push(r.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, "|"))); });
    if (!R.length) return "";
    const head = hd ? R.shift() : null, n = Math.max(...R.concat(head ? [head] : []).map(r => r.length));
    return `<div class="er-tw${n >= 4 ? " wide" : ""}" tabindex="0" role="region" aria-label="표"><table class="er-t">${head ? `<thead><tr>${head.map(c => `<th scope="col">${inl(c)}</th>`).join("")}</tr></thead>` : ""}<tbody>${R.map(r => `<tr>${r.map(c => `<td>${inl(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function body(L, o, st) {
    const out = []; let i = 0;
    while (i < L.length) {
      const l = L[i], t = l.trim();
      if (!t) { i++; continue; }
      let m;
      if (/^```/.test(t)) {
        const lang = t.slice(3).trim().split(/\s/)[0].toLowerCase(), b = []; i++;
        while (i < L.length && !/^```/.test(L[i].trim())) b.push(L[i++]);
        i++;
        const k = KIND[lang], h = k === "flow" ? flow(b) : k === "cards" ? cards(b) : k === "stats" ? stats(b) : k === "bars" ? bars(b) : k === "photos" ? photos(b, o, st) : "";
        out.push(h || (k ? "" : `<pre class="er-code"><code>${esc(b.join("\n"))}</code></pre>`));
        continue;
      }
      if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) { out.push(m[1].length <= 3 ? `<h4 class="er-h">${inl(m[2])}</h4>` : `<h5 class="er-h5">${inl(m[2])}</h5>`); i++; continue; }
      if (/^\s*\|/.test(l)) { const rows = []; while (i < L.length && /^\s*\|/.test(L[i])) rows.push(L[i++]); out.push(table(rows)); continue; }
      if (/^>/.test(l)) { const q = []; while (i < L.length && /^>/.test(L[i])) q.push(L[i++].replace(/^>\s?/, "")); out.push(quote(q, o, st)); continue; }
      if ((m = SRC.exec(l))) { out.push(sources(m[2].replace(/\*\*$/, ""))); i++; continue; }
      if (IMG.test(t)) {   // 사진 줄 — 한 장 + 다음 문단은 「옆 짧은 설명」, 여러 장은 가로 묶음
        const P = []; while (i < L.length && IMG.test(L[i].trim())) { const x = IMG.exec(L[i].trim()); P.push([x[2], x[1]]); i++; }
        if (P.length === 1) {
          const ph = photo(st.find(P[0][0]), P[0][1], st.lk, st.all);
          let j = i; while (j < L.length && !L[j].trim()) j++;
          if (ph && j < L.length && !special(L[j])) { const para = []; i = j; while (i < L.length && L[i].trim() && !special(L[i])) para.push(L[i++].trim());
            out.push(`<figure class="er-side">${ph}<figcaption>${P[0][1] ? `<b>${inl(P[0][1])}</b>` : ""}<p>${para.map(inl).join("<br>")}</p></figcaption></figure>`); }
          else out.push(ph ? `<figure class="er-one">${ph}${cap(P[0][1])}</figure>` : missing(P[0][0], P[0][1]));
        } else out.push(`<figure class="er-gal"><ul>${P.map(p => `<li>${photo(st.find(p[0]), p[1], st.lk, st.all) || missing(p[0], p[1])}</li>`).join("")}</ul></figure>`);
        continue;
      }
      if (LI.test(l)) {
        const ord = /^\d/.exec(LI.exec(l)[2]), it = [];
        for (; i < L.length && (LI.test(L[i]) || (/^\s{2,}\S/.test(L[i]) && it.length)); i++) {
          const x = LI.exec(L[i]); if (!x) { it[it.length - 1].t += " " + L[i].trim(); continue; }
          if (x[1].length >= 2 && it.length) it[it.length - 1].sub.push(x[3]); else it.push({ t: x[3], sub: [] });
        }
        const tag = ord ? "ol" : "ul", s0 = ord ? parseInt(LI.exec(l)[2], 10) : 1;
        out.push(`<${tag}${s0 > 1 ? ` start="${s0}"` : ""}>${it.map(x => `<li>${inl(x.t)}${x.sub.length ? `<ul>${x.sub.map(y => `<li>${inl(y)}</li>`).join("")}</ul>` : ""}</li>`).join("")}</${tag}>`);
        continue;
      }
      if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { out.push("<hr>"); i++; continue; }
      const para = []; while (i < L.length && L[i].trim() && !special(L[i])) para.push(L[i++].trim());
      const one = para.join(" ");
      if (para.length === 1 && chain(one)) { out.push(steps(chain(one))); continue; }
      if (/^\*\*[^*]+\*\*$/.test(one)) out.push(`<p class="lab">${inl(one.replace(/^\*\*|\*\*$/g, ""))}</p>`);   // 굵은 글 한 줄 = 작은 머리말
      else if (/^_[^_].*_$/.test(one) || /^\*[^*].*[^*]\*$/.test(one)) out.push(`<p class="er-meta">${inl(one.slice(1, -1))}</p>`);   // 기울임 한 줄 = 작은 회색 덧말(날짜 · 기준)
      else out.push(`<p>${para.map(inl).join("<br>")}</p>`);
    }
    return out.join("");
  }
  /* 크게 보기 목록 열쇠 — 다시 그릴 때마다 새 열쇠를 만들면 WM.lists 가 끝없이 쌓인다(2026-12-18 검수).
     열쇠를 안 주면 사진 주소 목록으로 정한다(같은 사진 = 같은 열쇠) · 그렇게 만든 열쇠는 80개까지, 화면에 없는 오래된 것부터 지운다 */
  const PH = "\u2063ERLK\u2063", MADE = [];
  const hash = s => { let h = 5381; for (let k = 0; k < s.length; k++) h = (h * 33 + s.charCodeAt(k)) >>> 0; return h.toString(36); };
  function keep(lk) {
    const at = MADE.indexOf(lk); if (at >= 0) MADE.splice(at, 1); MADE.push(lk);
    for (let k = 0; MADE.length > 80 && k < MADE.length - 1;) {
      const old = MADE[k], on = typeof document !== "undefined" && document.querySelector && document.querySelector('[data-lb^="' + old.replace(/["\\]/g, "") + '|"]');
      if (on) { k++; continue; }
      MADE.splice(k, 1); if (window.WM) delete WM.lists[old];
    }
  }
  /* opt: cls 감싸는 칸 이름(광고 교과서는 prose) · media 그 자리 결과 폴더 미리보기(배열이나 함수) · key 크게 보기 목록 이름 ·
     list 같은 열쇠로 여러 번 부를 때 함께 쌓을 배열(참고서 한 칸 안 여러 사진 줄 — textbook.js) */
  function block(src, o) {
    o = o || {};
    const st = { find: finder(o.media), all: o.list || [], lk: o.key || PH };
    let h = body(String(src || "").replace(/\r/g, "").split("\n"), o, st);
    if (st.all.length) {
      if (!o.key) { st.lk = "er:" + hash(st.all.map(i => i.url || i.p || "").join("|")); h = h.split(PH).join(st.lk); keep(st.lk); }
      if (window.WM) WM.lists[st.lk] = st.all;
    }
    return `<div class="er${o.cls ? " " + o.cls : ""}">${h}</div>`;
  }
  /* AI 입력용 — 이 자리 결과 폴더에 실제로 있는 사진 · 영상 파일 이름과 맥락(진행.md 에서 그 파일을 적은 줄). 없으면 「없음」 — 지어낸 파일 이름을 막는다 */
  function mediaNote(media, max) {
    const L = (typeof media === "function" ? media() : media) || [], log = window.WM ? L.filter(WM.isLog) : [];
    const pics = L.filter(i => i && i.url && (i.k === "img" || i.k === "vid")).slice(-(max || 12));
    if (!pics.length) return "- 이 자리 결과 폴더에 확인된 사진 · 캡처가 아직 없다 → ```사진 블록 · ![설명](파일) 줄을 쓰지 않는다.";
    const lines = log.flatMap(g => String(g.x || g.t || "").split("\n"));
    return "- 이 자리 결과 폴더에 확인된 사진 · 캡처 (```사진 블록 · ![설명](파일 이름)에는 아래 파일 이름만 그대로 쓴다 — 없는 이름 · 바깥 주소는 안 보인다):\n" + pics.map(i => {
      const f = String(i.p || "").split("/").pop(), ctx = (lines.find(l => f && l.indexOf(f) >= 0) || "").replace(/^\s*[-*•]\s*/, "").trim().slice(0, 180);
      return "  · 「" + f + "」" + (i.k === "vid" ? " (영상)" : "") + (ctx ? " — 진행.md: " + ctx : "");
    }).join("\n");
  }
  const kind = lang => KIND[String(lang || "").trim().split(/\s/)[0].toLowerCase()] || "";
  const isSource = l => SRC.test(l);
  const IMG_LINE = l => IMG.test(String(l || "").trim());
  return { RULE, block, inl, kind, isSource, chain, mediaNote, isImg: IMG_LINE };
})();
