/* ── 「점검」 탭 (build.py 가 ads.html 에 끼움) — 위에서부터 막힘 띠 → 점검표 → 지난 7일 숫자 → 브랜드 표 (UI·UX 설계 §5) ──
   줄은 ads-calc.js checksOf() 가 숫자에서 뽑는다: 빨강 문제 · 노랑 주의 · 회색 숫자 없음 · 초록 좋음 · 파랑 참고.
   광고를 멈추게 한 문제(isBlock)는 점검표에서 빼고 맨 위 띠 한 장으로(긴 이유 · 안내는 띠 안 접기). 점검표는 3줄만 보이고 나머지는 접는다.
   점검표 카드에는 제목을 따로 두지 않는다 — 고른 거르기 칩(「손볼 것 4」)이 제목 노릇(같은 말 두 번 · 2026-12-19).
   「✦ Brainy와 조율」은 대화창을 채우고, 「조율하러 가기」는 그 대상의 조작 화면(조율 탭)으로 간다. */
const CF = [["need", "손볼 것"], ["all", "전체"], ["ok", "좋음"], ["info", "참고"]];
const CK_SHOW = 3;   // 점검표에서 접지 않고 보이는 줄 수
const keepC = x => S.cf === "all" ? true : S.cf === "need" ? ["bad", "warn", "none"].includes(x.lv) : S.cf === "ok" ? x.lv === "ok" : x.lv === "info";
const hhmm = iso => { if (!iso) return ""; const d = new Date(iso); return isNaN(d) ? "" : `${d.getMonth() + 1}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
function checkRow(x, many){
  const go = x.link ? `<a class="btn primary sm" href="${esc(x.link.href)}" target="_blank" rel="noopener">${esc(x.link.label)}</a>` : x.camp || x.filt != null && x.filt !== "" ? `<button type="button" class="btn sm" data-goctl="${esc(x.b.id)}" data-gf="${esc(x.filt || "")}">조율하러 가기</button>` : "";
  return `<div class="row ${x.lv} ck"><div class="ct" data-learnpick data-learntitle="${esc(x.name)}">
    <b>${esc(x.name)}</b><span>${many ? esc(x.b.short || x.b.name) + " · " : ""}${esc(chName(x.ch))}</span>
    <div class="vs"><span class="v">${esc(x.val)}</span>${x.std ? `<span class="s">기준 ${esc(x.std)}</span>` : ""}</div>
    ${x.why ? `<p class="why">${esc(x.why)}</p>` : ""}
    ${x.ask || go ? `<div class="btns act">${x.ask ? askBtn(x.ask, "✦ Brainy와 조율", x.lv === "bad" && !x.link ? "primary sm" : "sm") : ""}${go}</div>` : ""}
  </div><div class="tags"><span class="pill ${x.lv}">${LVN[x.lv]}</span></div></div>`;
}

/* 막힘 띠 — 한 화면에 한 장. 막힘이 여러 곳이면 첫 곳을 띠로, 나머지는 띠 안 한 줄로 */
function blockBanner(B){
  if (!B.length) return "";
  const key = x => x.b.id + "|" + x.ch, first = B.filter(x => key(x) === key(B[0])), others = [...new Set(B.filter(x => key(x) !== key(B[0])).map(x => `${x.b.short || x.b.name} ${chName(x.ch)}`))];
  const b = first[0].b, link = (first.find(x => x.link) || {}).link, ask = (first.find(x => x.ask) || {}).ask, camp = first.find(x => x.camp);
  return `<section class="banner" role="alert"><p class="bt">⛔ ${esc(b.short || b.name)} ${esc(chName(first[0].ch))} 광고가 멈췄어요</p>
    <p>${first.map(x => `${esc(x.name)} <b>${esc(x.val)}</b>`).join(" · ")}</p>
    ${others.length ? `<p class="why">다른 곳도 멈췄어요: ${esc(others.join(" · "))}</p>` : ""}
    <div class="btns act">${link ? `<a class="btn danger sm" href="${esc(link.href)}" target="_blank" rel="noopener">${esc(link.label)}</a>` : camp ? `<button type="button" class="btn danger sm" data-goctl="${esc(b.id)}" data-gf="">조율하러 가기</button>` : ""}${ask ? askBtn(ask, "✦ Brainy와 조율", "sm") : ""}</div>
    ${first[0].why || link ? `<details class="bwhy"${S.bwOpen ? " open" : ""}><summary>왜 멈췄고 어떻게 풀어요</summary>${first[0].why ? `<p class="why">${esc(first[0].why)}</p>` : ""}${link ? `<p class="hint">충전은 직접 해요. 충전되면 다음 동기화(30분 안)에 이 띠가 사라져요.</p>` : ""}</details>` : ""}</section>`;
}

/* 지난 7일 숫자 4칸 — 머리말에서 내려옴. 값이 비면 왜 비었는지 한 줄 (기준 §3 숫자) */
function weekNums(list, blocked){
  const t = totalsOf(list), ord = storeOrders(list), cap = list.length === 1 ? maxCpc(list[0]) : null, cpc = cpcOf(t.s7), nv = NV();
  const head = `<div class="part"><h2>지난 7일</h2><small class="txt">${nv.ok && nv.at ? `네이버 숫자 ${esc(hhmm(nv.at))} 기준` : "네이버 숫자 못 받음"}</small></div>`;
  if (!t.camps) return `<section>${head}<p class="small muted" style="padding:0 4px">${list.length > 1 ? "네이버 광고를 켠 브랜드가 없어" : "이 브랜드는 네이버 광고가 아직 없어"} 7일 숫자가 없어요.</p></section>`;
  const why0 = blocked ? "광고가 멈춰 숫자가 없어요" : "7일 클릭 0";
  const cells = [
    ["", wonK(t.s7.cost) + "원", "광고비", t.s7.cost ? `하루 평균 ${won(t.s7.cost / 7)}원` : blocked ? why0 : `켜진 캠페인 ${t.on}개`],
    ["", won(t.s7.clk), "클릭", t.s7.imp ? `노출 ${won(t.s7.imp)} · CTR ${ctrTxt(t.s7)}` : blocked ? why0 : "7일 노출 0"],
    [cap && cpc > cap ? "bad" : "", cpc == null ? "—" : won(cpc) + "원", "클릭당 비용 (CPC)", (cpc == null ? why0 : "") + (cap ? `${cpc == null ? " · " : ""}허용 ${won(cap)}원` : "")],
    [ord.ok && ord.n === 0 && t.all.clk >= (rules().adjust || 0) ? "bad" : "", ord.ok ? won(ord.n) : "—", "주문 (28일)", ord.none ? "스토어가 없는 브랜드예요" : ord.ok ? `스토어 ${ago(ord.at)} 받음` : "스토어 미연결"]
  ];
  return `<section>${head}<div class="kpis">${cells.map(([k, v, label, sub]) => `<button type="button" class="k ${k}" data-go="metrics" aria-label="${esc(label)} ${esc(v)} — 지표 탭 열기"><span>${esc(label)}</span><b>${esc(v)}</b><i>${esc(sub)}</i></button>`).join("")}</div></section>`;
}

/* 브랜드 표 — 전체 화면 맨 아래. 상태 알약은 브랜드 칸 안(폰 390에서 표가 넘치지 않게). 누르면 그 브랜드만 */
function brandTable(list, B){
  const cell = (b, ch) => B.some(x => x.b.id === b.id && x.ch === ch) ? `<span class="pill bad">⛔ 멈춤</span>` : stPill(chState(b, ch));
  const st = b => { const C = checksOf([b]), bad = C.filter(x => x.lv === "bad").length, warn = C.filter(x => x.lv === "warn").length;
    return bad ? `<span class="pill bad">⛔ 문제 ${bad}</span>` : warn ? `<span class="pill warn">! 주의 ${warn}</span>` : chOrder().some(ch => chState(b, ch).k === "run") ? `<span class="pill ok">✓ 문제 없음</span>` : `<span class="pill none">광고 없음</span>`; };
  return `<section class="card"><div class="part"><h2>브랜드</h2><small class="txt">${list.length}곳 · 이름을 누르면 그 브랜드만</small></div>
    <div class="tbl"><table class="btbl"><thead><tr><th>브랜드</th>${chOrder().map(ch => `<th>${esc(chName(ch))}</th>`).join("")}</tr></thead><tbody>
    ${list.map(b => `<tr><td><button type="button" class="linkbtn" data-brand="${esc(b.id)}" aria-label="${esc(b.name)}만 보기">${esc(b.short || b.name)}</button>${b.product ? `<small>${esc(b.product)}</small>` : ""}${st(b)}</td>${chOrder().map(ch => `<td>${cell(b, ch)}</td>`).join("")}</tr>`).join("")}
    </tbody></table></div></section>`;
}

function renderNow(){
  const list = selBrands(), all = checksOf(list), many = list.length > 1;
  const B = all.filter(isBlock), T = all.filter(x => !isBlock(x));
  const cnt = f => T.filter(x => { const k = S.cf; S.cf = f; const r = keepC(x); S.cf = k; return r; }).length;
  let h = blockBanner(B);
  if (!many && list[0]) {
    const b = list[0], cap = maxCpc(b);
    h += `<p class="small muted" style="padding:0 4px">${esc(b.product || "")}${b.goal ? " · 목표 " + esc(b.goal) : ""}${b.breakeven ? ` · 손익분기 <span class="num">${won(b.breakeven)}</span>원` : b.breakevenNote ? " · " + esc(b.breakevenNote) : ""}${cap ? ` · 허용 CPC <span class="num">${won(cap)}</span>원` : ""}${b.note ? "<br>" + esc(b.note) : ""}</p>`;
  }
  if (!all.length) h += `<section class="card"><p class="empty">${many ? "광고 계획이 있는 브랜드가 없어" : "이 브랜드는 광고 계획이 없어"} 점검할 지표가 없어요.</p></section>`;
  else {
    h += `<div><div class="filt" role="group" aria-label="점검 거르기">${CF.map(([f, t]) => `<button type="button" class="chip ${S.cf === f ? "on" : ""}" data-cf="${f}" aria-pressed="${S.cf === f}">${t}<b>${cnt(f)}</b></button>`).join("")}</div>
      <div class="legend" style="padding:0 4px">${["bad", "warn", "none", "ok", "info"].map(k => `<span><i class="${k}"></i>${LVN[k]}</span>`).join("")}</div></div>`;
    const L = T.filter(keepC), cfName = (CF.find(([f]) => f === S.cf) || CF[0])[1];
    const rest = L.slice(CK_SHOW);
    h += `<section class="card" aria-label="${esc(cfName)} ${L.length}줄">${L.length ? L.slice(0, CK_SHOW).map(x => checkRow(x, many)).join("") + (rest.length ? `<details class="fold ckmore"${S.ckOpen ? " open" : ""}><summary><span>나머지 ${rest.length}줄</span></summary>${rest.map(x => checkRow(x, many)).join("")}</details>` : "") : `<p class="empty">${S.cf === "need" ? (B.length ? "띠 말고는 손볼 지표가 없어요." : "손볼 지표가 없어요.") : "이 거르기에 맞는 줄이 없어요."}</p>`}</section>`;
  }
  h += weekNums(list, B.length > 0);
  if (many) h += brandTable(list, B);
  h += `<p class="small muted" style="text-align:center;padding:0 8px">메타·구글은 주간 리뷰 숫자예요. 기준은 광고 실습 교과서의 「외울 것」과 볼트 광고 문서에서 왔어요.</p>`;
  return h;
}
