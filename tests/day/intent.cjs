#!/usr/bin/env node
/* 🗓 오늘 하루 말 → 실행할 일 정리(DAYINTENT) 회귀. 브라우저 · 바깥 연결 없음 — AI 는 가짜 sample 로 흉내 낸다.
   돌리기: node tests/day/intent.cjs   (검수 사본: 같은 폴더의 day-intent.js 를 읽는다)
   사례 글은 실제 발화를 그대로 옮기지 않고 같은 꼴로 바꿔 쓴 것, 태스크도 지어낸 시험용이다. */
"use strict";
const path = require("path"), fs = require("fs");
const SRC = [path.join(__dirname, "..", "..", "src", "day-intent.js"), path.join(__dirname, "day-intent.js")].find(f => fs.existsSync(f));
const DI = require(SRC);
const APPS = [{ key: "shoot", name: "촬영실" }, { key: "ad", name: "광고 실습" }, { key: "course", name: "강의 실습" }];
const TASKS = [
  { key: "T-ai", title: "AI 실습 주간 과제", project: "강의", next: "GPT로 실습 한 칸 끝내기", criteria: ["결과물 저장", "체크리스트 대조"], status: "open", app: "course", blocked: false },
  { key: "T-ad", title: "광고 실습 캠페인 세팅", project: "광고", next: "소재 등록", criteria: ["검수 통과"], status: "open", app: "ad", blocked: false },
  { key: "T-ad2", title: "광고 실습 리포트", project: "광고", next: "x", criteria: [], status: "open", app: "ad", blocked: true },
  { key: "T-tax", title: "세무 신고", project: "재정", next: "자료 모으기", criteria: [], status: "open", app: "", blocked: false },
  { key: "T-old", title: "AI 실습 예전 과제", project: "강의", next: "y", criteria: [], status: "done", app: "", blocked: false }
];
const CTX = { tasks: TASKS, items: [{ id: "i1", text: "운동", task: "", how: "", state: "" }], apps: APPS, today: "2026-12-18" };
let bad = 0, n = 0;
function ok(cond, msg) { n++; if (!cond) { bad++; console.log("✗ " + msg); } }
const keys = r => r.candidates.map(c => c.key);
const CONTRACT = ["text", "how", "question", "raw", "time", "slot", "dur", "app", "t3", "candidates", "op", "find"];
function shape(out, tag) {
  ok(out && Array.isArray(out.rows) && typeof out.note === "string" && typeof out.ai === "boolean", tag + ": 답 모양");
  (out.rows || []).forEach((r, i) => {
    CONTRACT.forEach(k => ok(k in r, `${tag} ${i + 1}번: ${k} 없음`));
    ok(typeof r.dur === "number" && typeof r.t3 === "boolean" && Array.isArray(r.candidates), `${tag} ${i + 1}번: 타입`);
    r.candidates.forEach(c => ok(typeof c.key === "string" && typeof c.why === "string" && typeof c.step === "string", `${tag} ${i + 1}번: 후보 타입`));
  });
}

(async () => {
  /* ① 규칙 길 — 받아쓰기 사례(같은 꼴로 바꿔 씀) */
  const say = "사h 회의 가고, 저녁도 먹고, 다녀와서는 그냥 찍어 둔 영상 편집, 촬영 씨 앱 써서 편집 진행, 그렇게 하고, 그리고 GPT 통해서 주간 주간 AI 실습 넣어 놨던 거 한 개 정도 진행, 그리고 광고 실습도 하나는 진행";
  let out = await DI.propose(say, CTX, { local: true });
  shape(out, "사례");
  const T = out.rows.map(r => r.text);
  ok(out.ai === false, "local 이면 ai=false");
  ok(out.rows.length === 5, "사례 줄 수 5: " + JSON.stringify(T));
  const [mt, dn, ed, ai, ad] = out.rows;
  ok(mt && /4-H/.test(mt.text) && /회의/.test(mt.text) && /4-H/.test(mt.question), "4-H 회의 + 뜻 확인 질문: " + JSON.stringify(mt));
  ok(mt && mt.text === "4-H 회의 참석하기" && /일정·장소 확인/.test(mt.how), "회의 = 참석하기 + 첫 행동(일정·장소 확인): " + JSON.stringify(mt));
  ok(mt && !mt.time && !mt.dur && !mt.candidates.length && !/안건|의제|\d시/.test(mt.text + mt.how), "회의에 시간 · 의제 · 후보 지어내지 않음");
  ok(dn && dn.text === "저녁 식사" && !dn.how, "저녁 식사: " + JSON.stringify(dn));
  ok(ed && ed.text === "촬영분 1건 편집하기" && ed.app === "shoot" && /촬영실 앱으로 촬영분 불러와 컷 편집 시작하기/.test(ed.how) && /촬영 씨/.test(ed.question), "촬영분 1건 편집하기 · 흐린 앱은 질문: " + JSON.stringify(ed));
  ok(ai && ai.text === "AI 실습 1개 마치기" && /^GPT로 .+기$/.test(ai.how) && !/주간|넣어|오늘/.test(ai.text), "GPT로 AI 실습 1개 마치기: " + JSON.stringify(ai));
  ok(ai && keys(ai)[0] === "T-ai" && !keys(ai).includes("T-ad") && !keys(ai).includes("T-old"), "AI 실습 후보는 열린 AI 실습만: " + JSON.stringify(ai && ai.candidates));
  ok(ai && ai.candidates[0].step === "GPT로 실습 한 칸 끝내기", "후보 step = 실제 다음 행동 하나: " + JSON.stringify(ai && ai.candidates));
  ok(ad && ad.text === "광고 실습 1개 마치기" && keys(ad).join() === "T-ad" && /소재 등록/.test(ad.candidates[0].step) && !/소재 등록/.test(ad.how), "광고 실습 1개 마치기 · 막힌 과 빠짐: " + JSON.stringify(ad));
  ok(!T.some(t => /그렇게|진행|그냥/.test(t)), "맞장구 · 군더더기 없음: " + JSON.stringify(T));
  ok(out.rows.every(r => /(?:기|식사)$/.test(r.text)), "모든 줄이 실행 제목(동사)으로 끝남: " + JSON.stringify(T));
  ok(!out.rows.some(r => r.candidates.some(c => c.key === "T-tax")), "무관한 태스크 안 섞음");
  ok(out.rows.every(r => r.op === "add"), "말에 없는 조작 없음");

  /* ② 비슷한 말에도 — 일반화 */
  out = await DI.propose("오늘은 일단 기획서 좀 쓰고, 오후 3시에 팀 미팅, 끝나고 메일 답장 두 개 정도 할 거야, 그렇게 하자", CTX, { local: true });
  ok(out.rows.map(r => r.text).join("|") === "기획서 쓰기|팀 미팅 참석하기|메일 2개 답장하기", "일반 문장: " + out.rows.map(r => r.text).join("|"));
  ok(out.rows[1] && out.rows[1].time === "15:00", "시간은 DAYP 로 읽기");
  out = await DI.propose("점심 먹고 촬영실로 찍어 놓은 거 편집, 노션 이용해서 강의 자료 정리", CTX, { local: true });
  ok(out.rows.map(r => r.text).join("|") === "점심 식사|촬영분 1건 편집하기|강의 자료 정리하기", "변형: " + out.rows.map(r => r.text).join("|"));
  ok(out.rows[1] && out.rows[1].app === "shoot" && out.rows[2] && /노션/.test(out.rows[2].how), "앱 · 도구 방법");
  out = await DI.propose("광고 실습 하나 하고 AI 실습 두 개", CTX, { local: true });
  ok(keys(out.rows[0]).join() === "T-ad" && keys(out.rows[1]).join() === "T-ai", "후보 서로 안 샘: " + JSON.stringify(out.rows.map(keys)));
  out = await DI.propose("운동은 빼줘, 산책은 빼줘", CTX, { local: true });
  ok(out.rows.length === 1 && out.rows[0].op === "del" && out.rows[0].find === "운동" && /산책/.test(out.note), "목록에 없는 빼기는 버리고 알림: " + JSON.stringify(out));

  /* ③ AI 길 — 가짜 sample */
  let seen = null;
  const fake = ans => ({ json: (p, o) => { seen = { p, o }; return typeof ans === "function" ? ans() : Promise.resolve(ans); } });
  const good = { rows: [
    { text: "4-H 회의", how: "", question: "4-H 회의가 맞나요?", raw: "사h 회의 가고", time: "", slot: "", dur: 0, app: "", t3: false, op: "add", find: "", candidates: [] },
    { text: "AI 실습 1개", how: "GPT로", question: "", raw: "GPT 통해서 주간 주간 AI 실습", time: "09:00", slot: "", dur: 0, app: "course", t3: false, op: "add", find: "",
      candidates: [{ key: "T-ai", why: "주간 AI 실습", step: "지어낸 단계" }, { key: "T-nope", why: "", step: "" }, { key: "T-ad2", why: "", step: "" }] },
    { text: "광고 실습 1개", how: "https://evil.example/x 에서", question: "", raw: "광고 실습도 하나는 진행", time: "", slot: "", dur: 0, app: "zzz", t3: false, op: "add", find: "", candidates: [] },
    { text: "운동", raw: "운동", op: "del", find: "운동", candidates: [] },
    { text: "세무 신고", raw: "", op: "done", find: "세무 신고", candidates: [] }
  ], note: "" };
  out = await DI.propose(say, CTX, { sample: fake(good), signal: undefined });
  shape(out, "AI");
  ok(out.ai === true, "AI 답 쓰면 ai=true");
  ok(seen && seen.o.pin && seen.o.pin.engine === "gpt" && seen.o.pin.model === "gpt-6.3-astra" && seen.o.pin.effort === "medium", "pin 고정");
  ok(seen && seen.p.indexOf(say) >= 0 && /T-ai/.test(seen.p) && !/T-ad2|T-old/.test(seen.p), "프롬프트: 원 발화 + 열린 태스크만");
  const A = out.rows;
  ok(A.length === 3 && !A.some(r => r.op === "del" || r.op === "done"), "말에 없는 빼기 · 끝냄 버림: " + JSON.stringify(A.map(r => r.op + ":" + r.text)));
  ok(/빼기|끝냄/.test(out.note), "버린 조작 알림");
  ok(A[1].time === "", "말에 없는 시간 버림");
  ok(keys(A[1]).join() === "T-ai" && /GPT로 실습 한 칸 끝내기/.test(A[1].candidates[0].step), "모르는 · 막힌 키 버림 · step 실제 값으로");
  ok(A[2].app === "" && !/https?:/.test(A[2].how), "모르는 앱 · 가짜 링크 버림");
  out = await DI.propose("운동은 빼줘", CTX, { sample: fake({ rows: [{ text: "운동", raw: "운동은 빼줘", op: "del", find: "운동", candidates: [] }] }) });
  ok(out.ai && out.rows[0].op === "del" && out.rows[0].find === "운동", "말한 빼기는 받음");

  out = await DI.propose("사 인치 회의 할 거야. 저녁도 먹을 거고. 찍어 놓은 거 편집 할 거야. 그림 씨 앱 이용해서 편집 진행 할 거고. 그렇게 진행할 거야.", CTX, {local:true});
  ok(out.rows.length === 3 && /4-H/.test(out.rows[0].question) && /그림 씨/.test(out.rows[2].how) && !!out.rows[2].question && !out.rows[2].app, "불확실한 회의명·앱은 질문하고 방법은 합침");
  out = await DI.propose("광고 실습 하나", CTX, {sample:fake({rows:[{text:"광고 연습 한 건",raw:"광고 실습 하나",candidates:[]}]})});
  ok(keys(out.rows[0]).join() === "T-ad", "AI가 놓친 실제 후보 보완");
  out = await DI.propose("사에이치 회의, AI 실습 하나", CTX, {sample:fake({rows:[
    {text:"4-H 회의 참석",raw:"사에이치 회의",time:"16:00",app:"constructor"},
    {text:"AI 실습 하나",raw:"AI 실습 하나",candidates:[{key:"T-ai",step:"GPT로 실습 한 칸 끝내기 후 외부 발송"}]}
  ]})});
  ok(out.rows[0].question && !out.rows[0].time && !out.rows[0].app, "AI가 확인을 빠뜨려도 묻고 없는 시간과 앱을 제외");
  ok(!/발송/.test(out.rows[1].candidates[0].step), "실제 다음 행동에 덧붙인 가짜 단계 제외");

  out = await DI.propose("먼저 빨래하고 갔다 와서 저녁 먹고 마지막으로 장보기", CTX, {local:true});
  ok(out.rows.length === 3 && out.rows[0].pos === "first" && out.rows[2].pos === "last" && out.rows[0].text === "빨래", "먼저·마지막 순서를 보존하고 이음말 제외: " + JSON.stringify(out.rows.map(r => r.text)));
  /* ④ AI 실패 · 끊김 */
  out = await DI.propose(say, CTX, { sample: fake("이건 JSON 아님") });
  ok(out.ai === false && out.rows.length === 5 && /규칙/.test(out.note), "엉뚱한 답 → 규칙 길");
  out = await DI.propose(say, CTX, { sample: fake('```json\n' + JSON.stringify({ rows: [{ text: "AI 실습 1개", raw: "AI 실습", op: "add", candidates: [] }] }) + "\n```") });
  ok(out.ai === true && out.rows.length === 1, "글로 온 JSON 도 읽음");
  out = await DI.propose(say, CTX, { sample: fake(() => Promise.reject(new Error("한도"))) });
  ok(out.ai === false && out.rows.length === 5, "AI 오류 → 규칙 길");
  const ac = new AbortController(); ac.abort();
  let threw = false;
  try { await DI.propose(say, CTX, { sample: fake(() => Promise.reject(Object.assign(new Error("abort"), { name: "AbortError" }))), signal: ac.signal }); } catch (e) { threw = true; }
  ok(threw, "끊으면 그대로 던짐");
  out = await DI.propose(say, CTX, { sample: fake(good), local: true });
  ok(out.ai === false, "local 이면 AI 안 부름");
  out = await DI.propose("   ", CTX, {});
  ok(out.rows.length === 0, "빈 말");

  /* ⑤ 실제 태스크 꼴을 흉내 낸 묶음(이름 · 내용은 지어냄) — 내용 대조 · 억지 연결 금지 · 할 부분 하나 */
  const TASKS2 = [
    { key: "K-org", title: "AI팀 구성 Part 2·3 실습 끝내기", project: "AI 활용", next: "Part 2 교안 열고 첫 실습 시작", criteria: ["Part 2 실습 결과 저장", "Part 3 실습 결과 저장"], status: "open", app: "course" },
    { key: "K-wiki", title: "지식위키 Part 2·3 실습 끝내기", project: "AI 활용", next: "Part 2 예제 따라 만들기", criteria: ["Part 2 예제 완성", "Part 3 예제 완성"], status: "open", app: "" },
    { key: "K-vid", title: "AI 영상 자동화 작업 흐름 점검", project: "영상", next: "작업 흐름 표 다시 보기", criteria: [], status: "open", app: "shoot" },
    { key: "K-rig", title: "촬영 장비 셋업", project: "영상", next: "조명 위치 잡기", criteria: [], status: "open", app: "shoot" },
    { key: "K-sleep", title: "AI 실습 지난 과제", project: "강의", next: "다시 보기", criteria: [], status: "휴면", app: "" },
    { key: "K-hold", title: "AI 실습 보충 과제", project: "강의", next: "다시 보기", criteria: [], status: "hold", app: "" },
    { key: "K-ad", title: "캠페인 소재 세팅", project: "광고", next: "소재 2개 등록", criteria: ["검수 통과"], status: "open", app: "ad" },
    { key: "K-adx", title: "광고 문구 실습 노트", project: "마케팅", next: "문구 10개 쓰기", criteria: [], status: "open", app: "" },
    { key: "K-adb", title: "광고 실습 리포트", project: "광고", next: "표 채우기", criteria: [], status: "open", app: "ad", blocked: true },
    { key: "K-meet", title: "동아리 회의", project: "모임", next: "", criteria: [], status: "open", app: "" },
    { key: "K-meet2", title: "주간 회의 자료 정리", project: "업무", next: "지난 회의록 모으기", criteria: [], status: "open", app: "" },
    { key: "K-cut", title: "촬영분 컷 편집 마무리", project: "영상", next: "자막 넣기", criteria: [], status: "open", app: "shoot" }
  ];
  const CTX2 = { tasks: TASKS2, items: [], apps: APPS, today: "2026-12-18" };
  /* 같은 목적 · 다른 말 */
  const say2 = "삼k 모임 다녀오고 점심 밥 먹고, 녹화해 둔 거 편집 촬영실 이용해서, 지피티로 AI 실습 두 개 정도, 광고 실습은 한 건만";
  out = await DI.propose(say2, CTX2, { local: true });
  shape(out, "변형2");
  const R2 = out.rows, byT = re => R2.find(r => re.test(r.text));
  ok(R2.length === 5, "변형 5줄: " + JSON.stringify(R2.map(r => r.text)));
  const m2 = byT(/모임/), e2 = byT(/편집/), a2 = byT(/AI 실습/), d2 = byT(/광고 실습/);
  ok(m2 && /^3-K 모임 참석하기$/.test(m2.text) && /3-K/.test(m2.question) && !m2.candidates.length, "모임 참석 · 이름 확인 · 약한 말 후보 없음: " + JSON.stringify(m2));
  ok(e2 && e2.text === "녹화분 1건 편집하기" && e2.app === "shoot" && /불러와/.test(e2.how), "녹화분 편집 · 앱 방법: " + JSON.stringify(e2));
  ok(e2 && keys(e2).join() === "K-cut", "편집은 편집 과제만 — 작업 흐름 점검 · 셋업은 안 이음: " + JSON.stringify(e2 && e2.candidates));
  ok(a2 && a2.text === "AI 실습 2개 마치기" && /^GPT로/.test(a2.how), "AI 실습 2개 마치기: " + JSON.stringify(a2));
  ok(a2 && keys(a2).sort().join() === "K-org,K-wiki", "AI 실습 = 실제 실습 과제(프로젝트로 이어진 것 포함) · 휴면 · 보류 · 광고 · 영상 제외: " + JSON.stringify(a2 && a2.candidates));
  ok(a2 && a2.candidates.every(c => c.step === TASKS2.find(t => t.key === c.key).next), "범위만 말하면 step = 핵심 다음 행동: " + JSON.stringify(a2 && a2.candidates));
  ok(d2 && d2.text === "광고 실습 1건 마치기" && keys(d2).join() === "K-ad", "광고 실습은 광고 실습 앱 과제만(이름에 광고가 있어도 다른 과제 · 막힌 과제 제외): " + JSON.stringify(d2));
  ok(R2.every(r => !r.time && !r.dur), "말에 없는 시각 없음");
  /* 정확히 같은 제목이면 약한 말이어도 후보 */
  out = await DI.propose("동아리 회의 갔다가 주간 회의 준비", CTX2, { local: true });
  ok(keys(out.rows[0]).join() === "K-meet" && /같은 이름/.test(out.rows[0].candidates[0].why), "제목이 같은 회의는 후보: " + JSON.stringify(out.rows[0]));
  ok(out.rows[1] && out.rows[1].text === "주간 회의 준비하기" && !keys(out.rows[1]).includes("K-meet"), "회의 준비는 참석으로 바꾸지 않음: " + JSON.stringify(out.rows[1]));
  /* 같은 태스크의 다른 하위 목표 — 둘 다 살리고 할 부분을 나눔 */
  out = await DI.propose("AI팀 구성 실습 Part 2 끝내고, AI팀 구성 실습 Part 3도 시작", CTX2, { local: true });
  ok(out.rows.length === 2, "하위 목표 둘 다 살림: " + JSON.stringify(out.rows.map(r => r.text)));
  ok(out.rows[0] && keys(out.rows[0])[0] === "K-org" && out.rows[0].candidates[0].step === "Part 2 교안 열고 첫 실습 시작", "Part 2 → 다음 행동: " + JSON.stringify(out.rows[0] && out.rows[0].candidates));
  ok(out.rows[1] && keys(out.rows[1])[0] === "K-org" && out.rows[1].candidates[0].step === "Part 3 실습 결과 저장", "Part 3 → 말한 미완료 기준: " + JSON.stringify(out.rows[1] && out.rows[1].candidates));
  ok(out.rows[1] && /Part 3 시작하기$/.test(out.rows[1].text), "말한 동사(시작) 유지: " + (out.rows[1] && out.rows[1].text));

  /* 말 조각 · 「진행」만 남지 않게 — 일반 명사에도 */
  out = await DI.propose("블로그 글 노트북으로 할게, 보고서 하나 진행, 연습 한 개 정도, 강의 실습 마치기 Part 3, 엄마 전화", CTX2, { local: true });
  ok(out.rows.map(r => r.text).join("|") === "블로그 글|보고서 1개 마치기|연습 1개 하기|강의 실습 Part 3 마치기|엄마 전화", "조각 제목 다듬기: " + out.rows.map(r => r.text).join("|"));
  ok(out.rows[0].how === "노트북으로", "방법은 how 에만");
  ok(keys(out.rows[3]).join() === "K-org" && out.rows[3].candidates[0].step === "Part 3 실습 결과 저장", "강의 실습 앱 이름 + Part 3 → 그 앱 과제 · 말한 기준: " + JSON.stringify(out.rows[3].candidates));

  /* ⑥ AI 길 — 조각 제목 다듬기 · 근거 없는 시각 · 의제 · 수량 · 앱 · 억지 후보 걸러 냄 */
  const lazy = { rows: [
    { text: "4-H 회의 (예산 논의)", how: "오후 4시 전 안건 정리", raw: "사h 회의 가고", time: "16:00", op: "add", candidates: [{ key: "K-meet2", why: "회의", step: "지난 회의록 모으기" }] },
    { text: "편집 진행", how: "캡컷으로 자막 넣기", raw: "다녀와서는 그냥 찍어 둔 영상 편집, 촬영 씨 앱 써서 편집 진행", app: "shoot", op: "add",
      candidates: [{ key: "K-vid", why: "영상", step: "작업 흐름 표 다시 보기" }, { key: "K-rig", why: "촬영", step: "조명 위치 잡기" }] },
    { text: "AI 실습 3개 진행하기", how: "GPT로", raw: "GPT 통해서 주간 주간 AI 실습 넣어 놨던 거 한 개 정도 진행", op: "add",
      candidates: [{ key: "K-org", why: "실습 과제", step: "Part 3 실습 결과 저장" }, { key: "K-adx", why: "실습", step: "문구 10개 쓰기" }, { key: "K-sleep", why: "", step: "" }] },
    { text: "광고 실습 하나", how: "", raw: "광고 실습도 하나는 진행", op: "add", candidates: [{ key: "K-adx", why: "광고 실습", step: "문구 10개 쓰기" }] },
    { text: "그렇게 진행", raw: "그렇게 하고", op: "add", candidates: [] }
  ], note: "" };
  out = await DI.propose(say, CTX2, { sample: fake(lazy) });
  shape(out, "AI2");
  const L = out.rows;
  ok(out.ai && L.length === 4, "맞장구 줄 버림: " + JSON.stringify(L.map(r => r.text)));
  ok(L[0].text === "4-H 회의 참석하기" && !L[0].time && !/예산|논의|4시|안건/.test(L[0].text + L[0].how) && !L[0].candidates.length, "회의: 지어낸 의제 · 시각 · 약한 말 후보 제거: " + JSON.stringify(L[0]));
  ok(L[1].text === "촬영분 1건 편집하기" || L[1].text === "편집하기", "편집 조각 → 실행 제목: " + L[1].text);
  ok(!/캡컷/.test(L[1].how) && L[1].app === "shoot" && !keys(L[1]).some(k => k === "K-vid" || k === "K-rig"), "편집: 말에 없는 도구 제거 · 관련 적은 과제 안 이음: " + JSON.stringify(L[1]));
  ok(keys(L[1]).includes("K-cut"), "편집: AI 가 놓친 편집 과제 보탬: " + JSON.stringify(L[1].candidates));
  ok(L[2].text === "AI 실습 마치기" && /^GPT로 .+기$/.test(L[2].how), "말에 없는 수량(3개) 제거 · 진행하기 제거 · 첫 행동: " + JSON.stringify(L[2]));
  ok(keys(L[2]).sort().join() === "K-org,K-wiki", "AI 실습: 억지 · 휴면 후보 버리고 실제 과제 보탬: " + JSON.stringify(L[2].candidates));
  ok(L[2].candidates.find(c => c.key === "K-org").step === "Part 2 교안 열고 첫 실습 시작", "말에 없는 하위 목표(Part 3)는 step 으로 안 받음");
  ok(L[3].text === "광고 실습 1개 마치기" && keys(L[3]).join() === "K-ad", "광고 실습: 앱 밖 과제 버리고 앱 과제로: " + JSON.stringify(L[3]));
  /* AI 가 같은 태스크의 두 하위 목표를 나눠 주면 둘 다 살리고 말한 기준을 step 으로 */
  out = await DI.propose("AI팀 구성 실습 Part 2 끝내고, Part 3도 이어서", CTX2, { sample: fake({ rows: [
    { text: "AI팀 구성 실습 Part 2 마치기", raw: "AI팀 구성 실습 Part 2 끝내고", candidates: [{ key: "K-org", step: "Part 2 실습 결과 저장" }] },
    { text: "AI팀 구성 실습 Part 3 마치기", raw: "Part 3도 이어서", candidates: [{ key: "K-org", step: "Part 3 실습 결과 저장" }] }
  ] }) });
  ok(out.rows.length === 2 && out.rows[0].candidates[0].step === "Part 2 실습 결과 저장" && out.rows[1].candidates[0].step === "Part 3 실습 결과 저장", "AI: 하위 목표 둘 다 · 말한 기준 step: " + JSON.stringify(out.rows.map(r => [r.text, r.candidates])));
  ok(/같은 갈래/.test(DI.prompt("x", CTX2)) && /참석하기/.test(DI.prompt("x", CTX2)) && !/K-sleep|K-hold|K-adb/.test(DI.prompt("x", CTX2)), "프롬프트: 실행 제목 · 갈래 대조 규칙 · 휴면 · 보류 · 막힘 제외");

  const unnamed = DI.local("찍어 둔 영상 편집, 촬영 씨 앱 이용해서 편집 진행", { apps: [], tasks: [
    { key:"demo-render", title:"영상 렌더링 테스트", project:"촬영", criteria:["테스트 중 1컷만 변경해 결과 비교"] }
  ] }).rows[0];
  ok(!unnamed.candidates.length, "검증 중 컷 언급을 편집 과제로 오인함");
  ok(!unnamed.app && /촬영실/.test(unnamed.question) && /촬영실/.test(unnamed.how), "등록되지 않은 앱은 확인만 요청");

  /* 3분류: 기존 태스크 · 프로젝트·미션 새 태스크 · 일상 새 일 (2026-12-20, 가상 시험 문장) */
  const CTX3 = Object.assign({}, CTX2, {
    projects: [
      { name: "채널 광고 실습", l3: "마케팅운영", goal: "검색·소셜 광고 성과 측정과 집행", missions: ["측정 기반 갖추기", "캠페인 소재 집행"] },
      { name: "야외 공연 준비", l3: "취미활동", goal: "올해 안에 야외 공연 1회", missions: ["첫 공연 세트리스트 마치기"] }
    ]
  });
  ok(/projects:/.test(DI.prompt("공연 곡 정하기", CTX3)) && /야외 공연 준비/.test(DI.prompt("공연 곡 정하기", CTX3)), "프롬프트에 프로젝트·미션 목록 포함");
  const loc3 = DI.local("야외 공연 세트리스트 3곡 정하고, 저녁 식사, 장보기", CTX3).rows;
  ok(loc3.length === 3, "3개 줄 분리: " + JSON.stringify(loc3.map(r => r.text)));
  ok(loc3[0].kind === "project" && loc3[0].project === "야외 공연 준비" && loc3[0].mission === "첫 공연 세트리스트 마치기" && loc3[0].projWhy, "규칙: 프로젝트·미션 새 태스크 자동 분류: " + JSON.stringify(loc3[0]));
  ok(loc3[1].kind === "daily" && !loc3[1].project && loc3[2].kind === "daily" && !loc3[2].project, "규칙: 일상 일은 프로젝트에 억지로 붙이지 않음: " + JSON.stringify(loc3.slice(1)));
  const ai3 = await DI.propose("캠페인 소재 카피 3개 새로 쓰고, 존재하지 않는 가짜 프로젝트 일, 저녁 장보기", CTX3, { sample: fake({ rows: [
    { text: "캠페인 소재 카피 3개 쓰기", raw: "캠페인 소재 카피 3개 새로 쓰고", project: "채널 광고 실습", mission: "캠페인 소재 집행", projWhy: "캠페인 소재 집행 미션과 직접 연관", candidates: [] },
    { text: "없는 프로젝트 일 하기", raw: "존재하지 않는 가짜 프로젝트 일", project: "없는 가짜 프로젝트", mission: "없는 미션", projWhy: "가짜", candidates: [] },
    { text: "저녁 장보기", raw: "저녁 장보기", project: "", mission: "", candidates: [] }
  ] }) });
  ok(ai3.rows[0].kind === "project" && ai3.rows[0].project === "채널 광고 실습" && ai3.rows[0].mission === "캠페인 소재 집행", "AI: 유효한 프로젝트·미션 유지: " + JSON.stringify(ai3.rows[0]));
  ok(!ai3.rows[1].project && !ai3.rows[1].mission && ai3.rows[1].kind === "daily", "AI: 목록에 없는 가짜 프로젝트·미션 제거: " + JSON.stringify(ai3.rows[1]));
  ok(ai3.rows[2].kind === "daily" && !ai3.rows[2].project, "AI: 일상 일은 daily 유지");

  console.log(bad ? `✗ ${bad}/${n} 실패` : `✓ ${n}개 통과`);
  process.exit(bad ? 1 : 0);
})();
