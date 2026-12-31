/* ── 같이 하기 · 진행·결과 — 강의 실습 (2026-12-05 동욱 「내 모든 강의 실습, 광고 실습 앱도 이렇게 만들어. 직접 내가 자료들을 보고 확인하고
   어떤 부분들이 되어가는 지 확인하고 되어가는 과정을 볼수있는 이 방식대로 … 너가 하게 한다고 그걸 될때까지 보는 걸로만 그치지 않고
   내가 하고 있는 상황을 직관적으로 보고 보고서나 결과들을 확인할수 있도록」) — 콘텐츠 관제와 같은 공통 부품(work-talk.js · work-media.js).
   · 칸마다 결과 폴더 하나: 볼트 4_Outputs/강의 실습 앱/결과/<강의>/<칸 제목>/ — Brainy 가 만든 것(프롬프트·초안·그림·표)과 끝낼 때의 보고서.md 를 둔다.
     맥(practice_media.py)이 3초마다 미리보기를 cr.data/media 로 올린다 → 칸 화면 「진행·결과」와 대화 칸 답 아래에 뜬다.
   · 대화 칸 자리: 칸 화면(그 칸 진행) · 교과서 장(묻기·확인 문제) · 지금(다음 태스크). 대화는 cr.talk/<자리>.
   · ▶ 진행 · 🎧 요약 · 확인 문제 · 묻기 · 새 태스크 단추는 그 자리 칸에 말을 넣고 바로 보낸다 (2026-11-28 「누르면 바로」 그대로). */
WT.setup({ coll: "cr.talk", prepareReport: practicePrepareReport, toast: m => toast(m) });
let CRM = {};   // cr.data/media works — 「<강의>/<칸 제목>」 → 미리보기 목록
const crDir = (c, x) => WT.dirName(c.name) + "/" + WT.dirName(x.title);
const crPath = (c, x) => "4_Outputs/강의 실습 앱/결과/" + crDir(c, x);
const crMedia = (c, x) => CRM[crDir(c, x)] || [];
const crAll = c => Object.keys(CRM).filter(k => k.startsWith(WT.dirName(c.name) + "/")).flatMap(k => CRM[k]);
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
- 한국어 해요체. 진행 보고는 한두 줄 + 필요하면 흐름 · 표 하나. 설명 · 개념 · 「왜」「어디서」 질문은 아래 [설명하는 법]대로 충분히 설명한다(「왜 안 돼?」처럼 막혔다는 말은 [막힌 것부터 푼다]). 앱이 마크다운(소제목 · 표 · 목록 · 굵게)과 그림 블록을 그린다. 이 칸 결과 폴더 캡처는 \`\`\`사진 블록 · ![설명](파일 이름)으로 보일 수 있다.
${ER.RULE}`;
const crSave = (c, x) => `- 이 칸의 결과 폴더: 볼트 「${crPath(c, x)}/」 (없으면 만든다). 실습하며 만든 것(프롬프트·초안·결과 글·표·그림·캡처)은 하나도 빠짐없이 이 폴더에 파일로 저장한다 — 동욱이 이 칸 화면 「진행·결과」와 이 대화 칸 답 아래에서 몇 초 안에 미리보기로 본다. 파일 이름은 사람이 알아보게(예: 「1 회사 소개 프롬프트.md」 「2 초안.md」).
- 단계를 하나 끝낼 때마다 이 폴더의 「진행.md」 맨 위에 한 줄을 더한다: 시각 · [요구ID] 작업 위치: 실제 사용한 도구와 화면 또는 파일 → 한 일과 확인한 결과 · 만든 파일 이름 · 다음에 누가 어디서 무엇을 할지. 작업 위치를 확인할 수 없으면 위치 표시는 빼고 한 일만 적는다. 항목 안에서는 구분점 대신 쉼표를 쓴다. 대괄호 안에는 해당 요구 ID를 정확히 넣고, 연결할 요구가 없으면 생략한다. 요구 목록은 ${JSON.stringify((x.req || []).map(it => [it.id,it.t]))}.
- 칸을 끝낼 때(또는 동욱이 「보고서」라고 하면) 같은 폴더에 「보고서.md」를 쓴다: 한 일 · 만든 것(파일 이름) · 요구 대조표(충족 근거 / 미충족 / 확인 불가) · 확인 질문과 동욱의 답 · 배운 것 한 줄 · 다음 칸.`;
/* 내 차례 · 승인 블록 — 앱이 카드로 그린다(crDeco)·지금 탭 맨 위 「내 차례」에 올린다(course-jobs.js crMine). 모양을 바꾸면 두 곳을 같이 */
const crAskRule = `- 동욱의 자료나 검토가 필요할 때만(복습은 quiz, 업무 선택은 decide로만 보내고 ask에 중복하지 않는다) 보고 블록 앞에 내 차례 블록을 넣고 멈춘다 — 앱이 「✋ 내 차례」 카드로 그리고 지금 탭 맨 위에 올린다. 모양: 첫 줄 \`\`\`ask · 다음 줄부터 한 줄에 하나 「확인: 필요한 자료」 「볼 것: 결과 폴더 파일 이름 · 무엇을 보면 되는지」 · 끝 줄 \`\`\`. 요구 대조는 진행 보고 본문에 쓴다. 동욱을 기다리지 않는 답에는 넣지 않는다.
- 되돌리기 어려운 것(푸시 · 발송 · 게시 · 삭제 · 계정 설정 바꾸기)은 하기 전에 승인 블록을 넣고 멈춘다 — 앱이 노란 승인 카드(승인 · 고쳐 줘 · 하지 마)로 그린다. 모양: 첫 줄 \`\`\`approve · 「제목: 무엇을 하나」 · 한 줄에 하나 「항목 · 지금 · 바꿀 값 · 이유」 · 끝 줄 \`\`\`. 동욱이 「승인」 한 것만 한다.`;
function crRules(c, x, place, media){   // media: 이 자리 사진 목록(칸 = 그 칸 · 교과서 장 = 그 Part 칸들) — 확인된 파일 이름 · 맥락을 AI 에 (2026-12-18)
  const H = window.BRAINY_HOOK || {};
  return [crHead(c, place), ER.mediaNote(media || (x ? crMedia(c, x) : crAll(c))), x ? crSave(c, x) : "- 만든 것이 생기면 그 칸의 결과 폴더(볼트 4_Outputs/강의 실습 앱/결과/<강의>/<칸 제목>/)에 파일로 저장한다.", crAskRule,
    ...crFlowLines(), H.work ? H.work() : "", H.ctx ? H.ctx() : "", crLast].filter(Boolean).join("\n");
}
/* [이어 가기] · [끝맺음] · 바로 앞 답에 열린 것 — 작업실 · 광고 실습과 같은 규칙(task-talk-rules.js). 대화는 보내는 순간의 지금 대화(work-talk 가 내 말을 넣은 뒤 rules 를 부른다).
   기다림 = 승인 블록 · 내 차례(```ask) 카드. 복습 문제(quiz)는 TTR 이 채점용으로 따로 센다 — 업무 선택 · 승인으로 치지 않는다 */
const crWaitTx = tx => TTR.wait(tx) || ASK.test(String(tx || ""));
const crFlowLines = () => typeof TTR !== "undefined" && TTR.FLOW ? TTR.FLOW.concat(TTR.openLines(WT.turns(), crWaitTx)) : [];
/* 맨 끝 — 뒤에 붙는 「짧게 답한다」(H.work) · 「보고 블록」(practiceChoiceRule) 보다 설명 질문은 [설명하는 법]이 먼저 (2026-12-18 검수: 실제 송신에서 짧게 규칙이 ER.RULE 뒤에 겹침) */
const crLast = "- [우선순위] 개념 · 「왜」「어디서」「어떻게」 설명 질문은 위 [설명하는 법]이 「짧게」 규칙보다 먼저다 — 결론 문단 → 충분한 풀이 → 맞는 그림 · 표 하나 + 해석. 「왜 안 돼?」 「안 됐어」는 설명 질문이 아니라 [막힌 것부터 푼다]가 먼저다. 진행 · 실행 보고만 짧게.";
const crWho = () => "Brainy";
/* 작업실 위 상태 줄 · 오른쪽 진행 막대 (시안 A — 2026-12-05 동욱 컨펌) */
const crBar = (n, all, name) => all ? `<div class="pg"><span>${name} ${n}/${all}</span><span class="pgb" role="img" aria-label="${name} ${all}개 중 ${n}개"><i style="width:${Math.round(n / all * 100)}%"></i></span></div>` : "";
function crCount(c, x){
  const R = (x.req || []).filter(crRequired), Q = (x.chk || []).filter(crRequired);
  return { r: R.filter(it => itemOn(c, x, "req", it)).length, R: R.length, q: Q.filter(it => itemOn(c, x, "chk", it)).length, Q: Q.length };
}
function crT3(c, x, id, room, status){
  return practiceT3({ app: "course", id, title: c.name + " · " + x.title,
    source: { 지도: c.map, 칸: x.key }, path: crPath(c, x), hash: cellHref(c, x), room, status });
}
function crCellT3(c, x, flow){
  if (isListen(x)) return "";
  const f = flow || crFlow(c, x);
  const status = f.mode === "run" ? "실행 중" : c.tasks?.length && crCellWait(c, x) ? "기다림" : cellOn(c, x) ? "완료" :
    ({ skip: "넘김", merged: "합침", doing: "진행", todo: "할일" }[x.st] || x.st || "미확인") + (f.focus?.id ? " · 요구 " + f.focus.id : "");
  return crT3(c, x, placeCell(c, x), "", status);
}
function crCellCfg(c, x){
  const listen = isListen(x), place = placeCell(c, x);
  return { ...practiceTalk, cls: "card", title: x.title, who: crWho, sideName: "진행", steps: false /* 단계는 진행 지도(course-flow.js)가 그린다 — 공용 「단계」 칸과 겹치지 않게 */, mine: false /* 내 차례는 강의 쪽(✋ 알약 · cr-me · ask 카드)이 센다 — 공용 알약·mineHtml 과 겹치지 않게 */, rules: () => { S.run = x.key; return crRules(c, x, `「${x.title}」 칸`); },
    head: () => { const n = crCount(c, x), done = cellOn(c, x), me = crWaitMe(place).length, flow = crFlow(c, x);
      return `<span class="wt-k">${esc(partOf(c, x))}</span><b class="wt-t">${esc(x.title)}</b>${crHeadPill(c, x, done ? "done" : x.st, flow)}${listen ? "" : `${crCellT3(c, x, flow)}<span class="wt-n">요구 ${n.r}/${n.R}${n.Q ? ` · 확인 ${n.q}/${n.Q}` : ""}</span>${crFlowHead(c, x, flow)}`}${me && !WT.busy() ? `<button type="button" class="pill job me" data-wt-tab="chat" data-wt-end title="대화 맨 아래 답할 곳으로">✋ 내 차례 ${me}</button>` : ""}`; },
    prog: () => {
      /* 첫 대화가 도착하면 아래 업무 패널의 높이가 달라진다. 맨 위를 보던 경우에만 진행 지도 머리를 유지한다. */
      const pane = document.getElementById("wt-side");
      if (pane && pane.scrollTop === 0) queueMicrotask(() => { if (WT.cur() === place) pane.scrollTop = 0; });
      return crTodo(c, x) + crPwk(c, x);
    },   // 🧭 실습 → 일로 — 할 일 아래 (practice-work.js · 광고 실습과 같은 부품)
    extra: () => window.PWK && !listen ? PWK.nudge(crPwkCfg(c, x)) : "",
    book: () => crBook(c, x),
    deco: (tx, last, cho) => crDeco(c, x, tx, last, cho),
    folder: crPath(c, x) + "/", reportHint: "칸을 끝내면 여기 생겨요 — 「보고서 써 줘」",
    expect: () => listen ? "실습에 필요한 것 3줄 요약" : ((x.out || []).length ? x.out.slice(0, 2).map(o => cut(o, 40)).join(" · ") + " → 끝나면 보고서" : "단계마다 만든 파일 → 끝나면 보고서"),
    chips: () => (cellOn(c, x) ? [["보고서 써 줘", `「${x.title}」 칸 보고서를 결과 폴더에 써 줘.`, "", true]] : listen ? [["🎧 3줄 요약", sayListen(c, x), "", true]] : [["▶ 진행", sayDo(c, x), "", true], ["다음 단계", "다음 단계 해 줘.", "", true]])
      .concat([["복습 문제 풀기", `「${x.title}」 복습 문제 하나 내 줘.`, "", true], ["지금 어디까지?", "이 칸 지금 어디까지 왔고 무엇이 남았는지 3줄로 알려 줘.", "", false], ["보고서 써 줘", `지금까지 한 것으로 「${x.title}」 칸 보고서를 결과 폴더에 써 줘.`, "", false]]).filter((o, i, A) => A.findIndex(p => p[0] === o[0]) === i),
    made: () => crMedia(c, x),
    hello: crStart(c, x),
    foot: "이번 단계 · 근거 · 할 일 체크는 오른쪽 「진행」(폰은 진행 탭), 만든 파일도 그 아래에 계속 보여요 · 앱이 이상하면 맨 위 「✦ 고치기」" };
}
/* 🧭 업무스킬 대화 cfg (course-skill.js) — 원래 칸 대화와 다른 키 · 다른 cfg: 할 일 · 체크(prog) · 승인 · 결정 카드 · 교과서 없음.
   맥락 상자(before)와 실제 요청 규칙(rules)이 같은 CRSK.ctx 를 쓴다 — 프로젝트 · 강의 · 과 · 칸 · 현재 담당 · 왜 추천 · 목표 · 검수 기준. 발화는 원래 칸 대화의 사용자 말 */
function crSkOpts(c, x, id){
  const home = placeCell(c, x);
  return { c, x, id, home, picked: PracticeSkill.selected("cr.talk/" + id), part: partOf(c, x), turns: WT.cur() === home ? WT.turns() : ((TALKS[home] || {}).turns || []),
    crit: (x.req || []).filter(it => it.id && it.t && !it.skip).map(it => it.t).concat((x.chk || []).filter(it => it.id && it.t && !it.skip).map(it => "확인 · " + (it.q || it.t))) };
}
function crSkCfg(c, x, id){
  const o = () => crSkOpts(c, x, id), rn = () => CRSK.aimName(id);   // 목적(결과 검수 · 스킬 개선 · 설계) — 같은 키에서 바뀐다
  return { cls: "card", title: x.title, who: crWho, steps: false, mine: false,
    head: () => `<span class="wt-k">🧭 업무스킬 대화 · ${esc(rn())}</span><b class="wt-t">${esc(x.title)}</b>${crT3(c, x, id, rn())}`,
    before: () => CRSK.box(o()),
    rules: () => [CRSK.rule(o()), ER.RULE].join("\n"),
    deco: tx => tx ? ER.block(tx, { media: crMedia(c, x) }) : null,
    folder: crPath(c, x) + "/", reportHint: "업무스킬 대화는 보고서를 쓰지 않아요 — 칸 보고서는 「↩ 원래 실습」에서",
    chips: () => [["반복 근거 정리", "최근 내 말 중 반복 근거만 골라 스킬 후보로 정리해 줘. 아직 아무것도 바꾸지 마.", "", false],
      ["검수 기준 맞춰 보기", "이 업무를 원래 칸의 검수 기준에 맞춰 무엇이 되고 무엇이 비는지 표로 보여 줘.", "", false]],
    made: () => crMedia(c, x),
    foot: "업무스킬 대화 — 원래 칸 대화와 따로예요 · 요구 체크 · 결정은 「↩ 원래 실습」에서" };
}
/* 🧭 실습 → 일로 (2026-12-29 · 광고 실습과 같은 공통 부품 practice-work.js) — 이 칸 대화에서 나온 할 일 · 반복 방식 후보 · 직접 고르기 · 설계 칸 · 기존 일과 잇기 · /log 제안(쓰던 글 뒤에 붙이기만).
   이을 일 = 같은 강의의 다른 칸(#cell/<강의>/<칸>) + 작업실 태스크(pw.data/main 을 누를 때 한 번 BRAINY.fetch — colls 는 안 늘림). 이 칸 자신은 뺀다. 만들거나 끝냈다고 적지 않는다 · 체크 · 복습 · 대화는 그대로 */
let CR_PWK_PW = null;
function crPwkTasks(c, x){
  const here = c.parts.flatMap(p => p.cells).concat(c.listen || []).filter(y => y && y.key !== x.key && y.st !== "merged")
    .map(y => ({ name: y.title, proj: "강의 실습 · " + c.name, href: cellHref(c, y), here: true, st: y.st === "done" ? "완료" : y.st === "skip" ? "넘김" : "" }));
  if (!CR_PWK_PW) CR_PWK_PW = (window.BRAINY && BRAINY.fetch ? BRAINY.fetch("pw.data/main").then(d => ((d || {}).tasks || []).filter(t => t && t.name).map(t => ({ name: String(t.name), proj: String(t.project || ""), href: "../home/#work/pw/t/" + encodeURIComponent(String(t.name)), st: String(t.status || "") }))) : Promise.resolve([]))
    .then(null, e => { CR_PWK_PW = null; throw e; });
  return CR_PWK_PW.then(L => here.concat(L));
}
function crPwkCfg(c, x){
  const place = placeCell(c, x), n = crCount(c, x);
  return { scope: "cr:" + c.id + ":" + WT.hid(x.key), place: "강의 실습 " + c.name + " · " + x.title, proj: "강의 실습 · " + c.name, back: cellHref(c, x), self: [cellHref(c, x)],
    learnHead: `<p class="small"><b>${esc(x.title)}</b>${n.R ? ` · 교안 요구 ${n.r}/${n.R}` : ""}</p>`,
    turns: () => (WT.cur() === place ? WT.turns() : ((TALKS[place] || {}).turns || [])),
    tasks: () => crPwkTasks(c, x),
    fill: text => WT.fill(place, text, { send: false, append: true }),
    toast: m => toast(m), repaint: () => WT.paint() };
}
const crPwk = (c, x) => window.PWK && !isListen(x) ? PWK.panel(crPwkCfg(c, x)) : "";
/* 오른쪽 「교과서」 — 대화를 보면서 그 칸의 쉬운 설명 · 그 장(Part)의 한눈에 · ★ 핵심 · 체화 단어장에 넣기 (2026-12-05 「학습앱도 이어서 부족한거」 — 광고 실습 UI·UX 2차의 [진행 | 교과서]와 같은 틀)
   정본은 볼트 위키 요약(cr.study) — 교과서 탭과 같은 글을 같은 함수로 그린다(course-book.js). */
function crBook(c, x){
  const toc = c.study || []; if (!toc.length) return "";
  studyLoad(c);
  const p = partNo(c, x), i = toc.findIndex(t => t.part != null && t.part === p), doc = STUDY[c.id];
  let h = "";
  if (i >= 0) h += TB.chapterFor(tbId(c, toc[i]), tbInfo(c, toc[i]), x, { href: "#book/" + i, media: partMedia(c, toc[i]) });   // 📘 이 칸이 하는 챕터 — 참고서에서 펼쳐 (2026-12-07)
  if (x.easy) h += `<section class="wb-sec"><h3>이 칸 쉬운 설명 · ${esc(x.easy.code || "")}</h3><p>${inline(x.easy.t)}</p></section>`;
  if (i < 0) return h + `<section class="wb-sec"><p class="small muted">이 칸이 든 장을 위키 요약에서 못 찾았어요.</p><p><a href="#book">교과서 목차 →</a></p></section>`;
  if (!doc) return h + `<section class="wb-sec"><p class="small muted">교과서를 불러오는 중이에요…</p></section>`;
  const pg = (doc.pages || [])[i]; if (!pg) return h;
  const core = (pg.secs || []).filter(isCore), name = pageName(pg) + " " + pageShort(pg);
  if (pg.tldr) h += `<section class="wb-sec"><h3>${esc(name)} · 한눈에</h3><div class="tldr">${tldrHtml(pg.tldr)}</div></section>`;
  if (core.length) h += `<section class="wb-sec wb-core"><h3>★ 핵심 — 이것만은 기억</h3><div class="md">${core.length === 1 ? mdHtml(core[0].body) : secsHtml(core)}</div>
    ${TV.box({ from: "course", cid: c.id, cname: c.name, chid: pg.title || i, chtitle: name, unit: "장", what: "★ 핵심", md: core.map(s => s.body) })}</section>`;
  return h + `<p class="small"><a href="#book/${i}">${esc(pageName(pg))} 교과서 전체 보기 — 더보기 · 확인 문제 →</a></p>`;
}
/* 대화가 비었을 때 — 화면 쓰는 법 설명 대신 시작 카드: 이 칸이 만드는 것 · 빠진 것 · 단추 하나 (UI·UX 설계 §5 · 기준 §3 빈 상태) */
function crStart(c, x){   // 2026-12-27 빠진 것 긴 글 대신 한 줄 — 교안 순서상 이번 단계 · 그다음 (상태 줄 · 점 줄은 오른쪽 진행 칸에만, course-flow.js)
  const out = (x.out || []).slice(0, 3);
  if (isListen(x)) return `<p><b>듣기 칸이에요.</b></p><p>실습에 필요한 것만 3줄로 들어요.</p><p><button type="button" class="btn primary" data-wt-fill="${esc(sayListen(c, x))}" data-wt-send="1">🎧 3줄 요약 듣기</button></p>`;
  return `<p><b>이 칸에서 만드는 것</b></p>${out.length ? `<p>${out.map(o => "• " + esc(cut(o, 80))).join("<br>")}</p>` : `<p>교안 요구를 맞추는 실습이에요.</p>`}` +
    crFlowMini(c, x, { more: true }) +
    `<p><button type="button" class="btn primary" data-wt-fill="${esc(sayDo(c, x))}" data-wt-send="1">▶ Brainy 진행</button></p><p class="small muted">▶ 진행을 누르면 Brainy가 이번 단계부터 이어서 해요. 실행 중인지 · 확인한 결과 · 만든 파일은 오른쪽 「진행」(폰은 진행 탭), 내가 답할 것은 「✋ 내 차례」 카드로 떠요.</p>`;
}
/* 오른쪽 「진행」 — 맨 위 진행 지도(course-flow.js: 실행 상태 · 근거 · 단계 단추 줄 · 단계마다 진행 기록과 파일) 다음 「할 일」 — 교안 요구를 할 일 목록으로(✓ 끝 · 굵게 = 다음 · ○) + 확인 질문 + 끝 표시. 누름은 course-check.js 의 data-tog · data-togcell 그대로 (광고 실습 adTodo 와 같은 모양) */
function crTodo(c, x){
  const F = crFlow(c, x), flow = crFlowHtml(c, x, F);   // ✋ 내 차례 · ● 실행 중 · 이번 단계는 진행 지도 맨 위 상태 줄 하나가 말한다 (예전 cr-me 줄과 겹치지 않게)
  if (isListen(x)) return flow + `<div class="cr-todo"><h3>듣기 칸</h3><p class="small muted">🎧 3줄 요약을 듣고 「들었어요」를 눌러요.</p><div class="btns">${cellBtn(c, x)}</div></div>`;
  const lock = x.st === "done" && !x.mine, n = crCount(c, x);
  const R = (x.req || []).filter(it => it.id && it.t), Q = (x.chk || []).filter(it => it.id && it.t);
  const nx = F.focus ? (F.focus.kind === "req" ? F.focus.it : Q.find(it => crRequired(it) && !itemOn(c, x, "chk", it))) : null;   // 진행 지도의 「이번 단계」와 같은 줄
  const row = (kind, it) => {
    if (it.skip || naItem(it)) return `<div class="crr off"><span class="ck skip" aria-hidden="true">${it.skip ? "⏭" : "–"}</span><span>${inline(kind === "chk" ? (it.q || it.t) : it.t)} <span class="small">— ${it.skip ? "넘김" : "해당 없음"}</span></span></div>`;
    const on = itemOn(c, x, kind, it), w = TOG_WAIT[togId(c.id, x.key, kind, it.id)];
    return `<button type="button" class="ckrow crr${on ? " on" : ""}${it === nx ? " now" : ""}" data-tog="${kind}" data-id="${esc(it.id)}" aria-pressed="${on}"${lock ? " disabled" : ""}><span class="ck" aria-hidden="true">${on ? "✓" : ""}</span><span>${inline(kind === "chk" ? (it.q || it.t) : it.t)}${it === nx ? ` <span class="small nx">← 이번 단계</span>` : ""}${w ? ` <span class="small muted">· 볼트에 적는 중</span>` : ""}</span></button>`;
  };
  return flow + `<div class="cr-todo"><h3>할 일 — 교안 요구 ${n.r}/${n.R}</h3>${n.R ? `<div class="pgs"><div class="pg"><span class="pgb" role="img" aria-label="요구 ${n.R}개 중 ${n.r}개"><i style="width:${Math.round(n.r / n.R * 100)}%"></i></span></div></div>` : ""}
    ${R.length ? `<div class="crl" role="group" aria-label="교안 요구 — 누르면 볼트 지도에 체크">${R.map(it => row("req", it)).join("")}</div>` : `<p class="small muted">이 칸에는 교안 요구 줄이 아직 없어요.</p>`}
    ${Q.length ? `<h3>확인 질문 ${n.q}/${n.Q}</h3><div class="crl" role="group" aria-label="확인 질문 — 답할 수 있으면 체크">${Q.map(it => row("chk", it)).join("")}</div>` : ""}
    <div class="btns">${cellBtn(c, x)}</div></div>`;
}
/* 답 안의 ```ask(내 차례) · ```approve(승인) 블록을 카드로. 마지막 답일 때만 단추 (광고 실습 adDeco 와 같은 모양) */
function crDeco(c, x, text, last, cho){   // cho: 답 끝에 예상 답안 버튼(```choices, work-talk.js)이 있으면 「정할 것」 칩은 빼고 버튼만
  const a = ASK.exec(text), p = APV.exec(text), media = x ? crMedia(c, x) : crAll(c);
  const rich = t => ER.block(t, { media });   // 답 글 = explain-rich.js (표 · 흐름 · 목록 · 숫자 · 막대 · 이 칸 캡처 · 출처 — 2026-12-17)
  if (!a && !p) return text ? rich(text) : null;
  const files = media.filter(i => !WM.isLog(i));
  let card = "";
  if (a) {
    const L = crMine("```ask\n" + a[1] + "\n```").filter(it => it.k !== "승인");
    card += `<div class="cr-ask" role="group" aria-label="내 차례"><p class="h">✋ 내 차례 · ${L.length}</p>${L.map((it, n) => {
      if (it.k === "대조") { const [cl, w] = crCmp(it.st); return `<div class="r"><span class="mk">대조</span><div><b>${esc(it.t)}</b><span class="small cmp ${cl}">${w}${it.why ? " · " + esc(it.why) : ""}</span></div></div>`; }
      if (it.k === "볼 것") { const f = files.find(i => WM.nameOf(i).includes(it.t) || String(i.p || "").includes(it.t)); return `<div class="r"><span class="mk">볼 것</span><div><b>${esc(it.t)}</b>${it.why ? `<span class="small muted">${esc(it.why)}</span>` : ""}${f ? WM.cards([f], "crask|" + (x ? x.key : c.id) + "|" + n, 1) : ""}</div></div>`; }
      if (it.k === "정할 것") return `<div class="r"><span class="mk">업무 선택</span><div><b>${esc(it.t)}</b>${last && !cho ? `<div class="ch">${(it.opts || []).map(o => `<button type="button" class="chip" data-wt-fill="${esc(it.t + " — 「" + o + "」로 할게요")}">${esc(o)}</button>`).join("")}<button type="button" class="chip" data-wt-fill="${esc(it.t + " — ")}">직접 쓰기</button></div>` : ""}</div></div>`;
      return `<div class="r"><span class="mk">확인</span><div><b>${esc(it.t)}</b>${last && !cho ? `<div class="ch"><button type="button" class="chip" data-wt-fill="${esc("(확인 질문 답) " + it.t + " — 내 답: ")}">답하기</button></div>` : ""}</div></div>`;
    }).join("")}${last ? "" : `<p class="done">이 차례에는 답했어요 — 아래 대화를 보세요.</p>`}</div>`;
  }
  if (p) {
    let title = ""; const rows = [];
    p[1].split("\n").forEach(ln => { ln = ln.trim(); if (!ln) return; const tm = /^제목\s*[:：]\s*(.+)$/.exec(ln); if (tm) { title = tm[1]; return; } rows.push(ln.replace(/^[•\-]\s*/, "").split(/\s+·\s+/)); });
    card += `<div class="cr-ok" role="group" aria-label="승인 요청"><p class="h">⚠ 승인이 필요해요${title ? " · " + esc(title) : ""}</p>${rows.map(q => `<div class="r"><b>${esc(q[0] || "")}</b>${q.length > 2 ? `<span>${esc(q[1])} → <b>${esc(q[2])}</b></span>` : q[1] ? `<span>${esc(q[1])}</span>` : ""}${q[3] ? `<span class="small muted">${esc(q.slice(3).join(" · "))}</span>` : ""}</div>`).join("")}` +
      (last ? `<div class="b"><button type="button" class="btn primary" data-wt-fill="승인 — 위 표대로 해 줘" data-wt-send="1">승인</button><button type="button" class="btn" data-wt-fill="고쳐 줘 — ">고쳐 줘</button><button type="button" class="btn" data-wt-fill="하지 마 — 하지 말고 다음 단계로 가 줘" data-wt-send="1">하지 마</button></div>` : `<p class="done">이 요청에는 답했어요 — 아래 대화를 보세요.</p>`) + `</div>`;
  }
  const first = Math.min(a ? a.index : Infinity, p ? p.index : Infinity), rest = noBlocks(text.slice(first));
  return `${rich(text.slice(0, first).trim())}${card}${rest ? rich(rest) : ""}`;
}
function crBookCfg(c, i, b){
  return { ...practiceTalk, cls: "card", title: "교과서", who: crWho, deco: (tx, last, cho) => crDeco(c, null, tx, last, cho), rules: () => crRules(c, null, `교과서 「${b && b.name || ""}」`, (c.study || [])[i] ? partMedia(c, c.study[i])() : null), steps: false,
    head: () => `<span class="wt-k">교과서</span><b class="wt-t">${esc(b && b.name || "")}</b><span class="wt-n">묻기 · 확인 문제</span>`,
    folder: "4_Outputs/강의 실습 앱/결과/" + WT.dirName(c.name) + "/", reportHint: "칸 보고서는 그 칸 화면에서 — 여기엔 이 강의의 최근 보고서",
    chips: () => ["이 장을 더 쉽게 설명해 줘", "핵심만 퀴즈로 내 줘", "내 일에 옮기면 어떻게 돼?"].map(q => [q, `(교과서 ${c.name}${b && b.name ? " · " + b.name : ""}) ${q}`, "", true]),
    made: () => crAll(c),
    hello: `<p><b>이 장에서 궁금한 것을 물어요.</b></p><p>장 내용을 같이 보내요. 확인 문제의 「Brainy와 답 맞춰 보기」도 여기서 해요. ▶·🎧 는 그 칸 화면을 열고 거기서 해요.</p>` };
}
function crNowCfg(c){
  const n = counts(c);
  return { ...practiceTalk, cls: "card", title: c.name, who: crWho, deco: (tx, last, cho) => crDeco(c, null, tx, last, cho), rules: () => crRules(c, null, "「지금」"), steps: false,
    head: () => `<span class="wt-k">이 강의</span><b class="wt-t">${esc(c.name)}</b><span class="wt-n">실습 끝 ${n.done}/${n.goal}</span>`,
    prog: () => `<div class="pgs">${crBar(n.done, n.goal, "실습 끝")}${crBar(n.lDone, n.lAll, "듣기 끝")}</div>`,
    folder: "4_Outputs/강의 실습 앱/결과/" + WT.dirName(c.name) + "/", reportHint: "칸 보고서는 그 칸 화면에서 — 여기엔 이 강의의 최근 보고서",
    chips: () => [["다음 태스크 만들기", sayTask(c), "", true], ["이 강의 다음에 뭐 해?", `/course-practice ${c.name} — 지금 어디까지 왔고 다음에 무엇을 하면 되는지 3줄로 알려 줘.`, "", false]],
    made: () => crAll(c),
    hello: `<p><b>이 강의 전체를 여기서 같이 봐요.</b></p><p>칸 하나를 할 때는 그 칸을 열어 그 칸의 작업실에서 해요 — 만든 것이 그 칸에 쌓여요.</p>` };
}

/* 지금 화면 「지금 할 칸」 카드 밑 — 그 칸에서 최근에 만든 것 몇 개 (파일 카드) */
function crPeek(c, x){
  const L = crMedia(c, x).filter(i => !WM.isLog(i)).slice().reverse(); if (!L.length) return "";
  return `<p class="small" style="margin:12px 0 6px"><b>이 칸에서 만든 것 · ${L.length}</b>${WM.report(L) ? ` · <span class="muted">보고서 있음</span>` : ""}</p>${WM.cards(L, "crn|" + x.key, 3)}`;
}
