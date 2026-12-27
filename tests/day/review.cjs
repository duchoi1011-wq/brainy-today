#!/usr/bin/env node
/* 🗓 오늘 하루 계획 검토 줄 — 추천 · 내 태스크 검색 · 지정/교체/취소 · 반영(home-day.js) 단위 회귀. 브라우저 · 빌드 · 바깥 연결 없음.
   home-day.js 를 홈의 다른 부품 대신 작은 가짜(태스크 목록 · 앱 · 저장소)와 함께 읽어 함수만 부른다.
   돌리기: node tests/day/review.cjs   — 태스크 · 미션 · 프로젝트 이름은 모두 지어낸 시험용이다. */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..", "src");
const DAYP = require(path.join(ROOT, "day-parse.js")), DAYFIND = require(path.join(ROOT, "day-find.js")), DAYINTENT = require(path.join(ROOT, "day-intent.js"));
let bad = 0, n = 0;
function ok(cond, msg) { n++; if (!cond) { bad++; console.log("✗ " + msg); } }

const TODAY = "2026-12-18";
const APPS = [{ key: "shoot", name: "촬영실", url: "../shoot/" }, { key: "pw", name: "작업실", url: "../pw/" }, { key: "course", name: "강의 실습", url: "../course/" }, { key: "ad", name: "광고 실습", url: "../ad/" }];
const T = (key, o) => Object.assign({ key, title: key, proj: "", group: "", st: "todo", app: "pw", next: "", mission: "" }, o);
const A = T("가상채널 인사 영상 촬영분 1건 편집하기", { proj: "가상채널 키우기", group: "가상채널 키우기", app: "shoot", next: "촬영분 불러와 컷 나누기", mission: "첫 영상 올리기" });
const B = T("촬영실 앱 업로드 검증", { proj: "앱 손보기", group: "앱 손보기", app: "shoot", next: "편집 결과 파일 열어 보기" });
const C = T("편집 참고 영상 모으기", { proj: "가상채널 키우기", group: "가상채널 키우기", next: "참고 영상 5개 저장", mission: "첫 영상 올리기" });
const D = T("예전 촬영분 편집", { proj: "가상채널 키우기", group: "가상채널 키우기", st: "hold", app: "shoot", next: "자막 넣기" });
const E = T("가상 강의 실습 3차시", { proj: "공부", group: "공부", st: "doing", app: "course", next: "3차시 교안 열기" });
const ADT = ["C1", "C2", "N1", "M1", "W1"].map(c => T("광고 " + c + " 과", { proj: "광고", group: "광고", app: "ad", code: c, next: c + " 소재 등록" }));
const TASKS = [A, B, C, D, E].concat(ADT);

/* 홈 부품 가짜 */
const listeners = {};
const saved = [];
const S = { main: { generatedAt: "g1" }, pw: null, db: { doc: () => ({ set: v => { saved.push(JSON.parse(JSON.stringify(v))); return Promise.resolve(); } }) }, readOnly: false, dayReady: true,
  day: { date: TODAY, items: [{ id: "e1", text: E.title, task: E.key, state: "doing", src: "고름", at: "x", startedAt: "x" }], updatedAt: "u0" }, prio: { app: {} } };
const stubs = {
  S, TODAY, NOW: new Date(TODAY + "T09:00:00"), DAYP, DAYFIND, render: () => {}, softRender: () => {},
  window: { DAYINTENT, confirm: () => true }, document: { addEventListener: (k, f) => { (listeners[k] = listeners[k] || []).push(f); }, querySelector: () => null, getElementById: () => null, activeElement: null },
  setTimeout: () => 0, clearTimeout: () => {}, innerHeight: 800,
  ymd: d => d.toISOString().slice(0, 10), tkey: s => String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim(),
  tasksAll: () => TASKS, stLive: t => t.st, noT: s => String(s || "").replace(/(^|[\s「(\[·—])T-/g, "$1"),
  esc: s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
  clip: (s, k) => { s = String(s || ""); return s.length > k ? s.slice(0, k - 1) + "…" : s; },
  appsAll: () => APPS, appByKey: k => APPS.find(a => a.key === k) || null,
  taskApp: t => ({ app: APPS.find(a => a.key === t.app) || APPS[1], auto: true }),
  appHref: (a, t) => a.url + "#t/" + encodeURIComponent(t.title), appLabel: a => a.name, appWait: () => false,
  tgWhere: t => (t.solo ? "단독 태스크" : t.proj || t.group || ""),
  missionOf: t => t.mission || "", nextOf: t => (t.next ? { tx: t.next } : null), adBlock: () => "", pwAd: t => t.code || "", whatOf: () => null, critLive: () => [],
  grow: () => {}, taskBrief: () => "", taskChatBtn: () => "", goBtn: () => "", whenKo: () => "",
  roomGone: () => false, roomDup: () => false   /* 2026-12-26 톡방(c6cbff3) 뒤 dayGo 가 쓰는 작업실 방 확인 — 이 시험은 방이 있다고 본다 */
};
stubs.taskByName = nm => { const k = stubs.tkey(nm); return TASKS.find(t => t.key === k) || null; };
const SRC = fs.readFileSync(path.join(ROOT, "home-day.js"), "utf8");
const names = Object.keys(stubs);
const H = new Function(...names, SRC + "\n;return { dayRowsOf, dayCtx, dayPlanMini, dayPlanRow, dayPlanRes, dayPlanAct, dayPlanApply, dayPickWarn, dayGo, dayNeed, dayFindDocs };")(...names.map(k => stubs[k]));
const el = attrs => ({ getAttribute: k => (k in attrs ? attrs[k] : null) });
const wait = () => new Promise(r => setImmediate(r));

(async () => {
  /* ① 규칙 길 — 받아쓰기로 앱 이름이 흐려도 열린 태스크를 추천, 검증 · 참고 · 보류는 추천 안 함 */
  const say = "다녀와서는 그냥 찍어 둔 영상 편집, 촬영 씨 앱 써서 편집 진행, 그렇게 하고";
  let res = await DAYINTENT.propose(say, H.dayCtx({}), { local: true });
  let rows = H.dayRowsOf(res);
  let r = rows.find(x => /편집/.test(x.text));
  ok(r && r.text === "촬영분 1건 편집하기", "규칙 줄 제목: " + JSON.stringify(rows.map(x => x.text)));
  ok(r && r.cands[0] && r.cands[0].key === A.key, "규칙 길 첫 추천 = 그 편집 태스크: " + JSON.stringify(r && r.cands));
  ok(r && !r.cands.some(c => [B.key, C.key, D.key].includes(c.key)), "검증 · 참고 · 보류는 추천 안 함: " + JSON.stringify(r && r.cands.map(c => c.key)));
  ok(r && r.cands[0].step === A.next, "오늘 할 부분 = 그 태스크 다음 걸음");
  ok(r && r.pick === "", "추천이 있으면 자동 새 일이 아니라 고르기");

  /* ② AI 길 — AI 가 엉뚱한 검증 일만 골랐어도 거르고 실제 태스크를 보탠다 */
  res = { ai: true, note: "", rows: [{ op: "add", text: "촬영분 1건 편집하기", how: "촬영실 앱으로 촬영분 불러와 컷 편집 시작하기", raw: "촬영 씨 앱 써서 편집 진행", question: "「촬영 씨」는 촬영실 앱이 맞나요?", candidates: [{ key: B.key, why: "촬영실", step: "" }] }] };
  rows = H.dayRowsOf(res); r = rows[0];
  ok(r.cands.length >= 1 && r.cands[0].key === A.key && !r.cands.some(c => c.key === B.key), "AI 의 검증 후보는 빼고 내 태스크 검색으로 보탬: " + JSON.stringify(r.cands));
  ok(/내 태스크에서 찾음/.test(r.cands[0].why) && /실행 앱 촬영실/.test(r.cands[0].why), "추천 근거: " + r.cands[0].why);
  ok(r.question && r.how === "촬영실 앱으로 촬영분 불러와 컷 편집 시작하기", "질문 · 방법 그대로");

  /* ②-2 줄이 과를 정확히 말하면 AI 가 틀린 과 3개를 골랐어도 그 과가 맨 앞 · 틀린 과는 빠짐 · 일반 문장은 그대로 */
  const wrong = [ADT[0], ADT[1], ADT[2]].map(t => ({ key: t.key, why: "AI", step: "" }));
  const rr = H.dayRowsOf({ ai: true, rows: [{ op: "add", text: "광고 실습 M1", how: "", raw: "광고 실습 엠원", candidates: wrong }] });
  ok(rr[0].cands[0].key === ADT[3].key && !rr[0].cands.some(c => wrong.some(w => w.key === c.key)), "명시한 M1 이 AI 의 틀린 과 3개 대신 맨 앞: " + JSON.stringify(rr[0].cands.map(c => c.key)));
  const rr2 = H.dayRowsOf({ ai: true, rows: [{ op: "add", text: "N1", how: "", raw: "", candidates: [{ key: ADT[3].key, why: "AI", step: "" }, { key: A.key, why: "AI", step: "" }] }] });
  ok(rr2[0].cands[0].key === ADT[2].key && rr2[0].cands.some(c => c.key === A.key) && !rr2[0].cands.some(c => c.key === ADT[3].key), "단독 N1: 그 과 앞 · 과 아닌 후보는 보존: " + JSON.stringify(rr2[0].cands.map(c => c.key)));
  const rr3 = H.dayRowsOf({ ai: true, rows: [{ op: "add", text: "맥북 M1 수리", how: "", raw: "", candidates: [{ key: A.key, why: "AI", step: "" }] }] });
  ok(!rr3[0].cands.some(c => ADT.some(t => t.key === c.key)) && rr3[0].cands[0].key === A.key, "맥북 M1 수리는 M1 과로 잇지 않음: " + JSON.stringify(rr3[0].cands.map(c => c.key)));

  /* ③ 검토 한눈 줄(예전 저장된 말 첫 진입 모양) — 추천 카드 · 검색 칸이 바로 보임 */
  const P = { id: "p1", mode: "new", text: say, targets: [], rows, status: "ready", ai: true, note: "" };
  S.dayPlan = P; S.dayRev = null;
  let h = H.dayPlanMini(P, r, true);
  ok(/data-dp="q"/.test(h) && /내 태스크 검색/.test(h) && !/<details class="dqp-search/.test(h), "검색 칸이 접히지 않고 바로 보임");
  ok(h.includes(A.title) && /가상채널 키우기 › 첫 영상 올리기/.test(h) && /실행 앱 촬영실/.test(h) && /▶ 오늘 할 부분: 촬영분 불러와 컷 나누기/.test(h), "추천 카드: 프로젝트 › 미션 · 실행 앱 · 오늘 할 부분");
  ok(/data-k="__new"/.test(h) && /오늘만 새 일/.test(h), "오늘만 새 일 단추");
  ok(!h.includes(B.title), "검증 일은 카드에 없음");
  ok(/❓/.test(h), "질문 보임(고르기 전)");
  h = H.dayPlanRow(P, r, true);
  ok(/data-dp="q"/.test(h) && !/<details class="dqp-search/.test(h) && /실행 앱 촬영실/.test(h), "다듬기 칸도 검색 바로 · 같은 카드");

  /* ④ 내 태스크 검색 — 순위 · 띄어쓰기 · 미션 · 앱 · 주의 */
  r.q = "가상 채널 편집";
  h = H.dayPlanRes(r, "");
  const order = [...h.matchAll(/data-k="([^"]+)"/g)].map(m => m[1]);
  ok(order[0] === A.key, "검색 첫 결과 = 그 태스크(띄어쓰기 달라도): " + JSON.stringify(order));
  ok(/data-src="find"/.test(h) && /<span class="pill">추천<\/span>/.test(h), "추천에 있던 것도 검색 결과에 「추천」으로");
  r.q = "촬영실";
  h = H.dayPlanRes(r, "");
  ok(h.includes(D.title) && /보류 중 — 고를 수 없어요/.test(h) && new RegExp('data-k="' + D.key + '"[^>]*disabled').test(h), "보류는 보이되 못 고름");
  r.q = "3차시";
  h = H.dayPlanRes(r, "");
  ok(h.includes(E.title) && /📅 오늘 하는 중/.test(h) && !new RegExp('data-k="' + E.key + '"[^>]*disabled').test(h), "오늘에 이미 있는 일은 주의만(고를 수 있음)");
  r.q = "없는말없는말";
  ok(/맞는 태스크가 없어요/.test(H.dayPlanRes(r, "")), "없으면 안내");
  r.q = "";
  ok(H.dayPlanRes(r, "") === "", "빈 검색은 비움");

  /* ⑤ 지정 · 교체 · 새 일 · 취소 — 확인 반영 전엔 저장 없음 */
  const pick = (k, src) => H.dayPlanAct("dayp-pick", el({ "data-row": String(r.i), "data-k": k, "data-src": src || null }));
  r.q = "가상";
  pick(A.key, "find");
  ok(r.pick === A.key && r.part === A.next && r.ok && r.q === "", "검색에서 지정(검색 칸 비움): " + JSON.stringify({ pick: r.pick, part: r.part, q: r.q }));
  ok(saved.length === 0, "지정만으로는 저장 안 함");
  pick("__new");
  ok(r.pick === "__new" && r.part === "" && r.ok, "새 일로 교체");
  pick("__new");
  ok(r.pick === "" && !r.ok && /고르거나/.test(H.dayNeed(r)), "새 일 다시 누르면 취소");
  pick(E.key, "find");
  ok(r.pick === E.key && /⚠/.test(H.dayPickWarn(r)) && /오늘에 이미 있어요/.test(H.dayPickWarn(r)), "오늘에 있는 태스크를 고르면 중복 주의");
  pick(D.key, "find");
  ok(r.pick === E.key && /고를 수 없어요/.test(P.err), "보류는 지정 안 됨");
  r.part = "인사말 부분만 컷 편집"; r.partUser = true;
  pick(A.key);
  ok(r.pick === A.key && r.part === "인사말 부분만 컷 편집", "직접 쓴 오늘 할 부분은 교체해도 남음");
  h = H.dayPlanMini(P, r, true);
  ok(/<span class="pill good">고름<\/span>/.test(h) && /인사말 부분만 컷 편집/.test(h) && /기존 태스크|확인함/.test(h), "고른 카드 표시");

  /* ⑥ 반영 — 고른 정확한 key · 방법 · 오늘 할 부분, 실행 앱은 고른 태스크의 앱 */
  P.rows = [r];
  H.dayPlanApply();
  await wait(); await wait();
  const last = saved[saved.length - 1], it = last && last.items.find(x => x.task === A.key);
  ok(it && it.src === "확인" && it.how === "촬영실 앱으로 촬영분 불러와 컷 편집 시작하기" && it.part === "인사말 부분만 컷 편집" && it.app === "shoot" && it.text === "촬영분 1건 편집하기", "저장 줄: " + JSON.stringify(it));
  ok(last && last.items.some(x => x.id === "e1" && x.state === "doing"), "오늘의 다른 줄은 그대로");

  /* ⑦ 진행 단추 — 이은 태스크의 앱이 먼저(말한 앱보다) */
  const g = H.dayGo({ task: A.key, app: "pw", src: "말" });
  ok(g && /^\.\.\/shoot\//.test(g.href) && g.label === "촬영실", "dayGo = 태스크 앱: " + JSON.stringify(g));
  const g2 = H.dayGo({ task: "", app: "course", src: "말" });
  ok(g2 && g2.label === "강의 실습", "태스크 없으면 말한 앱");

  /* ⑧ 공용 소스에 실제 이름 · 비공개 링크 없음 */
  ["home-day.js", "day-find.js", "day-intent.js"].forEach(f => ok(!/docs\.google|drive\.google|chatgpt\.com\/g\/|claude\.ai\/code\/project/.test(fs.readFileSync(path.join(ROOT, f), "utf8")), f + " 에 비공개 링크 없음"));

  console.log((bad ? "✗ " : "✓ ") + (n - bad) + "/" + n + " 통과 (review)");
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log("✗ 오류", e && e.stack || e); process.exit(1); });
