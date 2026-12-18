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
  ok(mt && !mt.time && !mt.dur && !mt.candidates.length, "회의에 시간 · 후보 지어내지 않음");
  ok(dn && dn.text === "저녁 식사", "저녁 식사: " + (dn && dn.text));
  ok(ed && /촬영분 편집/.test(ed.text) && /1건/.test(ed.text) && ed.app === "shoot" && /촬영실/.test(ed.how), "촬영실 앱으로 촬영분 편집 1건: " + JSON.stringify(ed));
  ok(ai && /AI 실습 1개/.test(ai.text) && /GPT/.test(ai.how) && !/주간|넣어|오늘/.test(ai.text), "GPT로 AI 실습 1개: " + JSON.stringify(ai));
  ok(ai && keys(ai)[0] === "T-ai" && !keys(ai).includes("T-ad") && !keys(ai).includes("T-old"), "AI 실습 후보는 열린 AI 실습만: " + JSON.stringify(ai && ai.candidates));
  ok(ai && /GPT로 실습 한 칸 끝내기/.test(ai.candidates[0].step) && /결과물 저장/.test(ai.candidates[0].step), "후보 step = 실제 다음 행동 · 끝 기준");
  ok(ad && ad.text === "광고 실습 1개" && keys(ad).join() === "T-ad", "광고 실습 1개 · 막힌 과 빠짐: " + JSON.stringify(ad));
  ok(!T.some(t => /그렇게|진행|그냥/.test(t)), "맞장구 · 군더더기 없음: " + JSON.stringify(T));
  ok(!out.rows.some(r => r.candidates.some(c => c.key === "T-tax")), "무관한 태스크 안 섞음");
  ok(out.rows.every(r => r.op === "add"), "말에 없는 조작 없음");

  /* ② 비슷한 말에도 — 일반화 */
  out = await DI.propose("오늘은 일단 기획서 좀 쓰고, 오후 3시에 팀 미팅, 끝나고 메일 답장 두 개 정도 할 거야, 그렇게 하자", CTX, { local: true });
  ok(out.rows.map(r => r.text).join("|") === "기획서 쓰기|팀 미팅|메일 답장 2개", "일반 문장: " + out.rows.map(r => r.text).join("|"));
  ok(out.rows[1] && out.rows[1].time === "15:00", "시간은 DAYP 로 읽기");
  out = await DI.propose("점심 먹고 촬영실로 찍어 놓은 거 편집, 노션 이용해서 강의 자료 정리", CTX, { local: true });
  ok(out.rows.map(r => r.text).join("|") === "점심 식사|촬영분 편집 1건|강의 자료 정리", "변형: " + out.rows.map(r => r.text).join("|"));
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
  ok(out.rows.length === 3 && out.rows[0].pos === "first" && out.rows[2].pos === "last" && out.rows[0].text === "빨래", "먼저·마지막 순서를 보존하고 이음말 제외");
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

  console.log(bad ? `✗ ${bad}/${n} 실패` : `✓ ${n}개 통과`);
  process.exit(bad ? 1 : 0);
})();
