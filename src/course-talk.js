/* ── 같이 하기 · 진행·결과 — 강의 실습 (2026-12-05 동욱 「내 모든 강의 실습, 광고 실습 앱도 이렇게 만들어. 직접 내가 자료들을 보고 확인하고
   어떤 부분들이 되어가는 지 확인하고 되어가는 과정을 볼수있는 이 방식대로 … 너가 하게 한다고 그걸 될때까지 보는 걸로만 그치지 않고
   내가 하고 있는 상황을 직관적으로 보고 보고서나 결과들을 확인할수 있도록」) — 콘텐츠 관제와 같은 공통 부품(work-talk.js · work-media.js).
   · 칸마다 결과 폴더 하나: 볼트 4_Outputs/강의 실습 앱/결과/<강의>/<칸 제목>/ — Brainy 가 만든 것(프롬프트·초안·그림·표)과 끝낼 때의 보고서.md 를 둔다.
     맥(practice_media.py)이 3초마다 미리보기를 cr.data/media 로 올린다 → 칸 화면 「진행·결과」와 대화 칸 답 아래에 뜬다.
   · 대화 칸 자리: 칸 화면(그 칸 진행) · 교과서 장(묻기·확인 문제) · 지금(다음 태스크). 대화는 cr.talk/<자리>.
   · ▶ 진행 · 🎧 요약 · 확인 문제 · 묻기 · 새 태스크 단추는 그 자리 칸에 말을 넣고 바로 보낸다 (2026-11-28 「누르면 바로」 그대로). */
WT.setup({ coll: "cr.talk", toast: m => toast(m) });
let CRM = {};   // cr.data/media works — 「<강의>/<칸 제목>」 → 미리보기 목록
const crDir = (c, x) => WT.dirName(c.name) + "/" + WT.dirName(x.title);
const crPath = (c, x) => "4_Outputs/강의 실습 앱/결과/" + crDir(c, x);
const crMedia = (c, x) => CRM[crDir(c, x)] || [];
const crAll = c => Object.keys(CRM).filter(k => k.startsWith(WT.dirName(c.name) + "/")).flatMap(k => CRM[k]);
const crReport = L => L.filter(i => i.k === "md" && /보고서/.test(i.p)).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0] || null;
const placeCell = (c, x) => c.id + "-c" + WT.hid(x.key);
const placeBook = (c, i) => c.id + "-b" + i;
const placeNow = c => c.id + "-now";

/* 일을 그 자리로 — 칸 화면이 아니면 열고, 그 자리 대화 칸에 말을 넣어 보낸다 */
function brainyGo(text, place, open){
  WT.fill(place, text, { send: true });
  if (open) open();
  else WT.mount();
  return true;
}
function goCell(c, x, text){ S.run = x.key; brainyGo(text, placeCell(c, x), view() === "cell" && S.cell === x.key ? null : () => openCell(x.key)); }

const crHead = (c, place) => `[강의 실습 — 같이 하기 칸] 동욱은 지금 강의 실습 앱의 ${place} 화면 본문에 있는 대화 칸에서 너와 실습하고 있다(폰일 수 있음). 이 칸이 일하는 자리다 (2026-12-05 동욱 「너가 하게 한다고 그걸 될때까지 보는 걸로만 그치지 않고 내가 하고 있는 상황을 직관적으로 보고 보고서나 결과들을 확인할수 있도록」).
- 한국어 해요체로 짧게. 화면은 글자 그대로 보여서 마크다운 기호(**, \`, #, 표)는 쓰지 않는다 — 목록은 줄마다 '• '.`;
const crSave = (c, x) => `- 이 칸의 결과 폴더: 볼트 「${crPath(c, x)}/」 (없으면 만든다). 실습하며 만든 것(프롬프트·초안·결과 글·표·그림·캡처)은 하나도 빠짐없이 이 폴더에 파일로 저장한다 — 동욱이 이 칸 화면 「진행·결과」와 이 대화 칸 답 아래에서 몇 초 안에 미리보기로 본다. 파일 이름은 사람이 알아보게(예: 「1 회사 소개 프롬프트.md」 「2 초안.md」).
- 단계를 하나 끝낼 때마다 이 폴더의 「진행.md」 맨 위에 한 줄을 더한다: 시각 · 한 단계 · 만든 파일 이름 · 다음 단계.
- 칸을 끝낼 때(또는 동욱이 「보고서」라고 하면) 같은 폴더에 「보고서.md」를 쓴다: 한 일 · 만든 것(파일 이름) · 요구 대조표(충족 근거 / 미충족 / 확인 불가) · 확인 질문과 동욱의 답 · 배운 것 한 줄 · 다음 칸.`;
function crRules(c, x, place){
  const H = window.BRAINY_HOOK || {};
  return [crHead(c, place), x ? crSave(c, x) : "- 만든 것이 생기면 그 칸의 결과 폴더(볼트 4_Outputs/강의 실습 앱/결과/<강의>/<칸 제목>/)에 파일로 저장한다.",
    H.work ? H.work() : "", H.ctx ? H.ctx() : ""].filter(Boolean).join("\n");
}
const crWho = () => "Brainy";
function crCellCfg(c, x){
  const listen = isListen(x);
  return { cls: "card", title: "💬 같이 하기 — 이 칸", who: crWho, rules: () => { S.run = x.key; return crRules(c, x, `「${x.title}」 칸`); },
    chips: () => (cellOn(c, x) ? [["보고서 써 줘", `「${x.title}」 칸 보고서를 결과 폴더에 써 줘.`, "", true]] : listen ? [["🎧 3줄 요약", sayListen(c, x), "", true]] : [["▶ 진행", sayDo(c, x), "", true], ["다음 단계", "다음 단계 해 줘.", "", true]])
      .concat([["지금 어디까지?", "이 칸 지금 어디까지 왔고 무엇이 남았는지 3줄로 알려 줘.", "", false], ["보고서 써 줘", `지금까지 한 것으로 「${x.title}」 칸 보고서를 결과 폴더에 써 줘.`, "", false]]).filter((o, i, A) => A.findIndex(p => p[0] === o[0]) === i),
    made: () => crMedia(c, x),
    hello: `<p><b>이 칸을 여기서 Brainy와 같이 해요.</b></p><p>▶ 진행을 누르면 맥의 Brainy가 한 단계씩 직접 하고, 만든 파일은 이 칸 답 아래와 위 「진행·결과」에 바로 떠요.</p>`,
    foot: "체크·「내가 끝냈어요」는 위 단추로 해요. 앱이 이상하면 오른쪽 아래 Brainy 창(고치기 전용)에 말해요." };
}
function crBookCfg(c, i, b){
  return { cls: "card", title: "💬 같이 하기 — 이 장", who: crWho, rules: () => crRules(c, null, `교과서 「${b && b.name || ""}」`),
    chips: () => ["이 장을 더 쉽게 설명해 줘", "핵심만 퀴즈로 내 줘", "내 일에 옮기면 어떻게 돼?"].map(q => [q, `(교과서 ${c.name}${b && b.name ? " · " + b.name : ""}) ${q}`, "", true]),
    made: () => crAll(c),
    hello: `<p><b>이 장에서 궁금한 것을 물어요.</b></p><p>장 내용을 같이 보내요. 확인 문제의 「Brainy와 답 맞춰 보기」도 여기서 해요.</p>` };
}
function crNowCfg(c){
  return { cls: "card", title: "💬 같이 하기 — 이 강의", who: crWho, rules: () => crRules(c, null, "「지금」"),
    chips: () => [["다음 태스크 만들기", sayTask(c), "", true], ["이 강의 다음에 뭐 해?", `/course-practice ${c.name} — 지금 어디까지 왔고 다음에 무엇을 하면 되는지 3줄로 알려 줘.`, "", false]],
    made: () => crAll(c),
    hello: `<p><b>이 강의 전체를 여기서 같이 봐요.</b></p><p>칸 하나를 할 때는 그 칸을 열어 그 칸의 대화 칸에서 해요 — 만든 것이 그 칸에 쌓여요.</p>` };
}

/* 칸 화면 「진행·결과」 — 요구·확인 체크가 얼마나 됐나 · 결과 폴더에 쌓인 것 · 보고서 */
function crProgress(c, x){
  if (isListen(x)) return "";
  const R = (x.req || []).filter(it => it.id), Q = (x.chk || []).filter(it => it.id && it.t);
  const r = R.filter(it => itemOn(c, x, "req", it)).length, q = Q.filter(it => itemOn(c, x, "chk", it)).length;
  const L = crMedia(c, x).slice().reverse(), lk = "crp|" + x.key, rep = crReport(L), last = L[0];
  const bar = (n, all, name) => all ? `<div class="pg"><span>${name} ${n}/${all}</span><span class="pgb" role="img" aria-label="${name} ${all}개 중 ${n}개"><i style="width:${Math.round(n / all * 100)}%"></i></span></div>` : "";
  return `<section class="card prog"><h2>📈 진행 · 결과</h2>
    ${bar(r, R.length, "요구") + bar(q, Q.length, "확인 질문") || `<p class="small muted">이 칸은 체크할 요구·확인 항목이 아직 없어요.</p>`}
    ${rep ? `<div class="btns" style="margin-top:10px"><button type="button" class="btn primary" data-lb="${esc(lk)}|${L.indexOf(rep)}">📄 보고서 열기 · ${esc(WM.at(rep.at))}</button></div>` : ""}
    ${L.length ? `<p class="small" style="margin-top:10px"><b>만든 것 · ${L.length}</b> <span class="muted">· 최근부터 · 마지막 ${esc(WM.at(last.at))} · 누르면 크게</span></p>${WM.strip(L, lk)}`
      : `<p class="small muted" style="margin-top:10px">아직 이 칸에서 만든 파일이 없어요. 아래 대화 칸에서 ▶ 진행을 누르면 Brainy가 만든 것이 여기 쌓여요.</p>`}
    <p class="small muted" style="margin-top:6px">결과 폴더: 볼트 「${esc(crPath(c, x))}」</p></section>`;
}
/* 지금 화면 「지금 할 칸」 카드 밑 — 그 칸에서 최근에 만든 것 몇 개 */
function crPeek(c, x){
  const L = crMedia(c, x).slice().reverse(); if (!L.length) return "";
  const rep = crReport(L);
  return `<p class="small" style="margin-top:10px"><b>이 칸에서 만든 것 · ${L.length}</b>${rep ? ` · <span class="muted">보고서 있음</span>` : ""}</p>${WM.strip(L, "crn|" + x.key, 6)}`;
}
