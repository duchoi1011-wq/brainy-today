#!/usr/bin/env node
/* 🧾 결산 → 오늘 추천 · 직접 지정 · 아침 제안 잇기(src/day-settle.js DAYSET + home-day.js dayRecs · moPk* · dayPk* 일부) 단위 회귀. 브라우저 · 빌드 · 바깥 연결 없음.
   1 DAYSET.build — 종류별 최근 보고서 하나(보관 · 너무 지난 · 오늘 뒤 · context 없는 옛 보고서 뺌) · task 열쇠가 똑같을 때만 · 출처 없는 항목 · 끝 · 보류 · 목록에 없는 태스크 버림
     · 하루 결산이 주간보다 먼저(주간은 「…에도」) · 태스크 없는 항목은 하루 결산 · 활성 프로젝트만 · 미션은 그 프로젝트의 미션일 때만(같은 이름 다른 프로젝트 안 섞음) · 보관 미션 뺌
   2 kindOf · moExtra · acts — 직접(현장) / AI 준비 가르기 · 옛 아침 줄은 빈 값 · 지어내지 않음
   3 dayRecs — 결산 이은 태스크에 이유 · 가산(A·B 순서 안 뒤집음) · 행동 · 근거 · 아침 줄 새 칸이 먼저 · 이미 담은 · 끝 · C·D 는 그대로 빠짐 · 태스크 없는 결산 행동 · 중복 없음
   4 아침 제안 줄(moPkOne · moPkItem) — 새 칸 표시 · 이어진 태스크면 줄의 프로젝트 · 미션 이름은 안 씀 · 모르는 프로젝트 · 다른 프로젝트 미션은 버림 · 옛 줄 그대로
   5 담기(dayAddRec · moPkGo) — 준비 행동은 빈 「오늘 할 부분」에만 · 직접 행동 · 근거는 off · basis · 새 일은 활성 프로젝트 › 미션 · 태스크 · 시간 그대로
   6 직접 지정(dayPickBtn · dayPk 줄) — 그 태스크 열쇠로 이어진 결산 근거 한 줄
   7 2026-12-25 검수 보완 — 🚶 현장 / 🙋 직접 / 🤖 AI 준비 / ▶ 다음 행동 오탐(촬영실 앱 · 방문자 통계 · 전화번호) · 유효기간 3/9/35 · 처분 제외
     · task 이름만 같고 다른 프로젝트 · 다른 미션 · 보관 미션 항목 버림 · 같은 근거 한 번만 · 결산 · 아침 근거 없이 열린 태스크 다음 걸음의 사람 행동(표시 · 담기 · 끝 · 보류 · 오늘 완료 · 숨김 줄 보존)
   돌리기: node tests/day/settle.cjs   — 태스크 · 미션 · 프로젝트 이름은 모두 지어낸 시험용이다. */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..", "src");
const DAYP = require(path.join(ROOT, "day-parse.js")), DAYSET = require(path.join(ROOT, "day-settle.js"));
let bad = 0, n = 0;
function ok(cond, msg) { n++; if (!cond) { bad++; console.log("✗ " + msg); } }
const J = JSON.stringify;

const TODAY = "2026-12-25";
const APPS = [{ key: "pw", name: "작업실", url: "../pw/" }, { key: "shoot", name: "촬영실", url: "../shoot/" }];
const T = (key, o) => Object.assign({ key, title: "T-" + key, proj: "", group: "", st: "todo", app: "pw", next: "", mission: "", prio: "", due: "" }, o);
const A = T("가상 매장 간판 바꾸기", { proj: "가 가게", group: "가 가게", mission: "간판", next: "시안 고르기", prio: "B" });
const B = T("가상 상세페이지 고치기", { proj: "가 가게", group: "가 가게", mission: "온라인", next: "첫 화면 문구", prio: "A" });
const C = T("가상 끝난 일", { proj: "가 가게", group: "가 가게", st: "done" });
const D = T("가상 보류 일", { proj: "가 가게", group: "가 가게", st: "hold" });
const E = T("가상 뒤로 둔 일", { proj: "나 공부", group: "나 공부", prio: "C" });
const F = T("가상 이미 담은 일", { proj: "나 공부", group: "나 공부", next: "2장 읽기" });
const G = T("가상 아침 완료 일", { proj: "나 공부", group: "나 공부" });
const H = T("가상 영상 찍기", { proj: "나 공부", group: "나 공부", mission: "간판", app: "shoot" });   /* 「간판」 미션 이름이 다른 프로젝트에도 */
const I = T("가상 결산 없는 급한 일", { proj: "나 공부", group: "나 공부", prio: "A" });
const TASKS = [A, B, C, D, E, F, G, H, I];
const PROJ = [{ name: "가 가게", deliverable: "", missions: ["간판", "온라인"] }, { name: "나 공부", deliverable: "", missions: ["간판", "읽기"] }];

const src = ["3_Action/31_프로젝트/가/T-가상.md:3"];
const R_DAILY = { id: "d1", kind: "daily", date: "2026-12-24", createdAt: "2026-12-24T22:00:00Z", context: [
  { work: "간판", task: "T-" + A.key, project: "가 가게", mission: "간판", next: "매장 방문해 간판 크기 실측", src },
  { work: "상세", task: "T-" + B.key, project: "가 가게", mission: "온라인", next: "첫 화면 문구 초안 쓰기", src },
  { work: "끝", task: "T-" + C.key, project: "가 가게", mission: "", next: "다시 보기", src },
  { work: "보류", task: "T-" + D.key, project: "가 가게", mission: "", next: "업체에 전화", src },
  { work: "출처 없음", task: "T-" + H.key, project: "나 공부", mission: "간판", next: "제품 촬영", src: [] },
  { work: "없는 태스크", task: "T-가상 목록에 없는 일", project: "가 가게", mission: "", next: "거래처 전화", src },
  { work: "이름만 언급", task: "", project: "", mission: "", next: "가상 상세페이지 고치기 이야기 나옴", src },
  { work: "새 일", task: "", project: "가 가게", mission: "간판", next: "철물점 가서 나사 사러", src },
  { work: "남의 미션", task: "", project: "가 가게", mission: "읽기", next: "가게 앞 사진 찍으러", src },
] };
const R_DAILY_OLD = { id: "d0", kind: "daily", date: "2026-12-20", createdAt: "2026-12-20T22:00:00Z", context: [{ work: "옛", task: "T-" + E.key, next: "옛 다음", src }] };
const R_WEEKLY = { id: "w1", kind: "weekly", date: "2026-12-21", createdAt: "2026-12-21T11:00:00Z", context: [
  { work: "간판", task: "T-" + A.key, project: "가 가게", mission: "간판", next: "주간: 업체 비교", src },
  { work: "읽기", task: "T-" + F.key, project: "나 공부", mission: "읽기", next: "", limit: "3장이 어려움", src },
  { work: "보관 미션", task: "", project: "가 가게", mission: "옛 미션", missionArchived: true, next: "주간 새 일", src },
] };
const R_ARCH = { id: "d2", kind: "daily", date: "2026-12-25", createdAt: "2026-12-25T01:00:00Z", archivedAt: "x", context: [{ work: "보관", task: "T-" + B.key, next: "보관된 다음", src }] };
const R_FUT = { id: "d3", kind: "daily", date: "2026-12-26", createdAt: "2026-12-26T01:00:00Z", context: [{ work: "미래", task: "T-" + B.key, next: "미래 다음", src }] };
const R_NOCTX = { id: "d4", kind: "daily", date: "2026-12-25", createdAt: "2026-12-25T02:00:00Z", lines: ["옛 보고서"] };
const R_MONTH_OLD = { id: "m0", kind: "monthly", date: "2026-10-31", context: [{ work: "옛 월", task: "T-" + B.key, next: "옛 월 다음", src }] };
const REPORTS = [R_DAILY, R_DAILY_OLD, R_WEEKLY, R_ARCH, R_FUT, R_NOCTX, R_MONTH_OLD];

/* ---------- 1 DAYSET.build ---------- */
const tkey = s => String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim();
const taskByName = nm => { const k = tkey(nm); return TASKS.find(t => t.key === k) || null; };
const isOpen = t => t.st !== "done" && t.st !== "hold";
const projOf = nm => { const p = PROJ.find(x => x.name === nm); return p ? { name: p.name, missions: p.missions } : null; };
const SET = DAYSET.build(REPORTS, { today: TODAY, taskOf: taskByName, isOpen, projOf });
ok(J(SET.used.map(u => u.id)) === J(["d1", "w1"]), "종류별 최근 하나 · 보관 · 미래 · context 없음 · 너무 지난 월간 뺌: " + J(SET.used));
ok(Object.keys(SET.byTask).sort().join("|") === [A.key, B.key, F.key].sort().join("|"), "열쇠가 같은 열린 태스크만(끝 · 보류 · 출처 없음 · 목록 없음 뺌): " + J(Object.keys(SET.byTask)));
ok(SET.byTask[A.key].kind === "daily" && SET.byTask[A.key].action === "매장 방문해 간판 크기 실측" && SET.byTask[A.key].offline === "매장 방문해 간판 크기 실측", "하루 결산 먼저 · 현장 행동은 offline 으로");
ok(J(SET.byTask[A.key].also) === J(["주간 결산 12/21"]), "주간에도 있으면 also: " + J(SET.byTask[A.key].also));
ok(SET.byTask[B.key].offline === "" && SET.byTask[B.key].action === "첫 화면 문구 초안 쓰기", "화면 일은 offline 아님");
ok(SET.byTask[F.key].action === "" && /남은 문제: 3장이 어려움/.test(SET.byTask[F.key].basis), "다음 없이 남은 문제만 — 근거에: " + SET.byTask[F.key].basis);
ok(!SET.byTask[E.key], "너무 지난 하루 결산(12/20)은 안 씀");
ok(SET.free.length === 1 && SET.free[0].action === "철물점 가서 나사 사러" && SET.free[0].project === "가 가게" && SET.free[0].mission === "간판" && SET.free[0].offline === SET.free[0].action, "태스크 없는 항목 — 활성 프로젝트 · 그 프로젝트 미션만: " + J(SET.free));
ok(!SET.free.some(f => /이야기 나옴|사진 찍으러|주간 새 일/.test(f.action)), "프로젝트 없음 · 남의 미션도 아닌 줄(미션만 비움이 아니라 프로젝트 있어야) · 주간 · 보관 미션은 새 일로 안 권함");
const SET2 = DAYSET.build([{ kind: "daily", date: TODAY, context: [{ work: "x", task: "", project: "가 가게", mission: "읽기", next: "가게 앞 사진 찍으러", src }] }], { today: TODAY, taskOf: taskByName, isOpen, projOf });
ok(SET2.free.length === 1 && SET2.free[0].mission === "", "다른 프로젝트의 같은 이름 미션(읽기)은 붙이지 않음: " + J(SET2.free));
ok(J(DAYSET.build(null, {})) === J({ byTask: {}, free: [], used: [] }), "자료 없음 → 빈 값");
ok(DAYSET.build([{ kind: "daily", date: TODAY, context: "틀린 칸" }], { today: TODAY }).used.length === 0, "context 가 배열이 아니면 옛 보고서로 봄");

/* ---------- 2 kindOf · moExtra · acts ---------- */
const KO = xs => xs.map(x => x + "=" + DAYSET.kindOf(x)).join(" · ");
const SITE_X = ["매장 방문", "현장 실측", "장보기", "가게 앞 사진 찍으러", "실제 식당에 가서 메뉴판 살펴보기", "철물점 가서 나사 사러", "병원 가기"];
const SELF_X = ["제품 촬영", "거래처에 전화", "납품 조건 상담하기", "내 계정으로 직접 로그인", "카드 결제", "업체 대표 만나기"];
const AI_X = ["AI와 비교표 초안", "Claude로 견적 비교표 만들기", "코덱스가 테스트 작성"];
const NEXT_X = ["촬영실 앱 오류 수정", "웹 방문자 통계 분석", "전화번호 정리", "촬영분 편집", "촬영 계획 세우기", "대본 초안 쓰기", "현장 사진 정리", "출장 보고서 쓰기", "첫 화면 문구 초안 쓰기",
  "상담 기록 정리", "연락처 정리", "설정 화면에 가서 바꾸기", "웹사이트 방문해 가격 확인", "평가 보고서 쓰기", "다음 단계로 가기", "Brainy 홈 앱 오류 수정", "직접 지정 카드 고치기", "계약서 검토", "비대면 상담 일정 잡기"];
ok(SITE_X.every(x => DAYSET.kindOf(x) === "site"), "🚶 현장 — 확실히 가는 일만: " + KO(SITE_X));
ok(SELF_X.every(x => DAYSET.kindOf(x) === "self"), "🙋 직접 — 사람이 할 일: " + KO(SELF_X));
ok(AI_X.every(x => DAYSET.kindOf(x) === "ai"), "🤖 AI 준비 — AI 담당이 적힌 것만: " + KO(AI_X));
ok(NEXT_X.every(x => DAYSET.kindOf(x) === "next"), "▶ 다음 행동 — 담당 모름 · 낱말만 비슷한 화면 일(오탐 막기): " + KO(NEXT_X));
/* 2026-12-25 운영 검수 회귀 — 데이터·기록 행위는 중립(가상 예문만) */
const DATA_X = ["최근 내보내기 메일과 다운로드 내역, 보관함의 가져오기 기록을 대조해 누락 여부를 확인한다.", "가상 양식 vs 가상 랜딩을 계약률로 판정", "기록표(유입·견적·계약·이익) 만들기", "기존 주문·계약·매입 자료를 대조한다", "리뷰나 상담을 대조해 본인용을 구분한다", "계약·보류·거절과 이유를 남긴다", "직접 촬영한 사진으로 장면을 구성한다", "모의 촬영 장면 정리", "AI와 상담 내용 정리", "가상 상담 기록을 분류한다"];
ok(DATA_X.every(x => DAYSET.kindOf(x) === "next"), "데이터 대조 · 기록 · 판정 · 모의 행위는 ▶ 다음 행동: " + KO(DATA_X));
ok(["가상 샘플을 가져오기", "가상 자재 가져와서 확인", "실제 식당으로 가서 메뉴판 보기", "사진 찍으러 가기", "고객과 상담하기", "제품 촬영하기", "거래처 전화하기", "현장 방문 실측"].map(DAYSET.kindOf).join() === "site,site,site,site,self,self,self,site", "실제 물건 가져오기 · 현장 · 상담하기 · 촬영 · 전화는 그대로: " + KO(["가상 샘플을 가져오기", "가상 자재 가져와서 확인", "실제 식당으로 가서 메뉴판 보기", "사진 찍으러 가기", "고객과 상담하기", "제품 촬영하기", "거래처 전화하기", "현장 방문 실측"]));
ok(DAYSET.kindOf("") === "next" && DAYSET.direct("업체에 전화") && DAYSET.direct("매장 방문") && !DAYSET.direct("촬영실 앱 오류 수정") && !DAYSET.direct("AI와 비교표 초안"), "direct = 현장 · 직접만");
ok(J(DAYSET.moExtra({ what: "옛 줄", task: "", time: "" })) === J({ project: "", mission: "", action: "", offline: "", basis: "" }), "옛 아침 줄 → 빈 값");
ok(J(DAYSET.moExtra({ action: "업체에 전화" })) === J({ project: "", mission: "", action: "", offline: "업체에 전화", basis: "" }), "현장 action 은 offline 으로(같은 글)");
ok(J(DAYSET.acts({ action: "견적서 비교표 만들기", offline: "매장 방문" })) === J({ prep: "견적서 비교표 만들기", off: "매장 방문", offKind: "site", prepKind: "next" }), "다음 행동 · 현장 둘 다");
ok(J(DAYSET.acts({ action: "AI와 견적 비교표 초안" })) === J({ prep: "AI와 견적 비교표 초안", off: "", offKind: "", prepKind: "ai" }), "AI 담당이 적혀야 AI 준비");
ok(J(DAYSET.acts({ action: "내 계정으로 직접 로그인" })) === J({ prep: "", off: "내 계정으로 직접 로그인", offKind: "self", prepKind: "" }), "직접 로그인은 사람 행동(AI 준비 아님)");
ok(DAYSET.acts({ offline: "자료 묶기" }).offKind === "self", "offline 칸에 적힌 글은 사람 일로 받되 현장 말이 없으면 🙋 직접(현장 단정 안 함)");
ok(J(DAYSET.moExtra({ project: 3, mission: null, action: { x: 1 }, basis: "🧭 하루 결산 12/24" })) === J({ project: "3", mission: "", action: "", offline: "", basis: "🧭 하루 결산 12/24" }), "틀린 모양 칸은 빈 값 · 숫자는 글로");

/* ---------- 홈 부품 가짜 + home-day.js ---------- */
const saved = [];
const S = { main: { generatedAt: "g1" }, pw: null, tw: {}, reports: REPORTS, readOnly: false, dayReady: true, prio: { app: {} },
  db: { doc: () => ({ set: v => { saved.push(JSON.parse(JSON.stringify(v))); return Promise.resolve(); } }) },
  day: { date: TODAY, items: [{ id: "e1", text: F.key, task: F.key, state: "todo", src: "고름", at: "x" }], updatedAt: "u0" },
  morning: null };
const LIVE = { date: TODAY, tasks: { [G.key]: { status: "완료" } }, plan: [] };
const listeners = {};
const stubs = {
  S, TODAY, NOW: new Date(TODAY + "T09:00:00"), DAYP, DAYSET, DAYFIND: null, render: () => {}, softRender: () => {},
  window: { confirm: () => true }, document: { addEventListener: (k, f) => { (listeners[k] = listeners[k] || []).push(f); }, querySelector: () => null, getElementById: () => null, activeElement: null },
  location: { hash: "#today/pick" }, setTimeout: () => 0, clearTimeout: () => {}, innerHeight: 800,
  ymd: d => { if (Math.abs(d - Date.now()) < 6e4) return TODAY; const p = x => String(x).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); },   /* 「지금」은 시험 날짜로 — 어느 날 돌려도 같게 */
  pad: x => String(x).padStart(2, "0"),
  tkey, tasksAll: () => TASKS, stLive: t => t.st, taskByName,
  noT: s => String(s || "").replace(/(^|[\s「(\[·—])T-/g, "$1"),
  esc: s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
  clip: (s, k) => { s = String(s || ""); return s.length > k ? s.slice(0, k - 1) + "…" : s; },
  appsAll: () => APPS, appByKey: k => APPS.find(a => a.key === k) || null, taskApp: t => ({ app: APPS.find(a => a.key === t.app) || APPS[0], auto: true }),
  appHref: (a, t) => a.url + "#t/" + encodeURIComponent(t.title), appLabel: a => a.name, appWait: () => false,
  tgWhere: t => t.proj || "", missionOf: t => t.mission || "", nextOf: t => (t.next ? { tx: t.next } : null), adBlock: () => "", pwAd: () => "",
  projMain: () => PROJ.map(p => ({ name: p.name, deliverable: "" })), missionsOf: nm => ((PROJ.find(p => p.name === nm) || {}).missions || []).map(m => ({ name: m, keys: [] })), l3D: () => null, l3Name: () => "",
  liveOf: () => (S.morning ? S.morning.live || LIVE : LIVE), planDoneMap: () => ({}), nxHome: () => null,
  prioOf: t => t.prio, prioManual: t => t.prio, nxSkip: t => t.st === "done" || t.st === "hold" || t.prio === "C" || t.prio === "D",
  daysBetween: () => 0, md: d => d, tSort: (a, b) => a.key < b.key ? -1 : 1, taskMark: () => "", dueChip: () => "",
  sayOf: () => "", sayPart: x => x, sayKey: x => x, sayBox: () => "", foldHtml: (k, l, b) => b, grow: () => {}, taskBrief: () => "", taskChatBtn: () => "", taskCtxFold: () => "", goBtn: () => "", whenKo: () => ""
};
const SRC = fs.readFileSync(path.join(ROOT, "home-day.js"), "utf8");
const names = Object.keys(stubs);
const HD = new Function(...names, SRC + "\n;return { dayRecs, dayRecRow, dayAddRec, dayMeta, moPkOne, moPkItem, moPkGo, moPkAct, moPkPool, dayPickBtn, daySetLine, dayMoActCell, daySettle, dayPkIn, moPkInText, dayAddTask };")(...names.map(k => stubs[k]));
const wait = () => new Promise(r => setImmediate(r));

(async () => {
  /* ---------- 3 dayRecs ---------- */
  let R = HD.dayRecs(), byK = k => R.list.find(r => r.key === k);
  const rA = byK("t:" + A.key), rB = byK("t:" + B.key);
  ok(rA && rA.why.some(w => /하루 결산 12\/24 다음/.test(w)), "결산 이유가 보임: " + J(rA && rA.why));
  ok(rA.offline === "매장 방문해 간판 크기 실측" && /하루 결산 12\/24/.test(rA.basis) && /주간 결산 12\/21에도/.test(rA.basis), "행동 · 근거(주간에도): " + J(rA));
  ok(R.list.indexOf(rB) < R.list.indexOf(rA), "A(수동 중요) 가 결산 가산 받은 B 보다 앞 — 내가 놓은 순서 안 뒤집음");
  ok(R.list.indexOf(byK("t:" + I.key)) < R.list.indexOf(rA), "결산 없는 A 도 결산 이은 B 보다 앞(가산은 A·B 차이보다 작게)");
  ok(!byK("t:" + F.key), "이미 오늘에 담은 일은 다시 안 권함");
  ok(!byK("t:" + C.key) && !byK("t:" + D.key) && !byK("t:" + E.key), "끝 · 보류 · C 는 그대로 빠짐");
  ok(!byK("t:" + G.key), "아침 live 완료 일 빠짐");
  const rS = R.list.find(r => r.kind === "settle");
  ok(rS && rS.text === "철물점 가서 나사 사러" && rS.proj === "가 가게" && rS.mission === "간판" && rS.offline === rS.text && R.list.filter(r => r.kind === "settle").length === 1, "태스크 없는 결산 행동 한 줄: " + J(rS));
  const rowA = HD.dayRecRow(rA, true);
  ok(/🚶 현장 · 매장 방문해 간판 크기 실측/.test(rowA) && /🧾 주간 결산 12\/21에도/.test(rowA) && !/▶ 시안 고르기/.test(rowA), "추천 줄 — 현장 행동 · 근거(이유에 없는 것만), 다음 걸음 대신 결산 행동: " + rowA);
  ok((rowA.match(/하루 결산 12\/24/g) || []).length === 1, "같은 결산 근거가 한 줄에 두 번 안 나옴(이유 · 근거 칩): " + rowA);
  const rowB = HD.dayRecRow(rB, true);
  ok(/▶ 다음 행동 · 첫 화면 문구 초안 쓰기/.test(rowB) && !/AI 준비/.test(rowB) && !/dq-basis/.test(rowB), "담당 모르는 행동은 ▶ 다음 행동 · 이유와 같은 근거 칩 없음: " + rowB);
  ok(/🧾 남은 문제: 3장이 어려움/.test(HD.dayRecRow({ kind: "task", key: "x", text: "x", why: ["📅 주간 결산 12/21 남은 일"], basis: SET.byTask[F.key].basis, basisShow: "남은 문제: 3장이 어려움" }, true)), "남은 문제는 근거 칩에 남음");
  ok(/📁 가 가게 › 🎯 간판/.test(HD.dayRecRow(rS, true)), "새 일 — 프로젝트 › 미션");

  /* 결산이 없으면 예전 그대로(옛 자료) */
  S.reports = []; R = HD.dayRecs();
  ok(!R.list.some(r => r.kind === "settle") && !R.list.some(r => r.offline || r.basis || r.action), "결산 없으면 행동 · 근거 칸 없음");
  ok(!/dq-act|dq-basis/.test(HD.dayRecRow(R.list.find(r => r.key === "t:" + A.key), true)) && /▶ 시안 고르기/.test(HD.dayRecRow(R.list.find(r => r.key === "t:" + A.key), true)), "옛 자료 — 다음 걸음 그대로");
  S.reports = REPORTS;

  /* 아침 줄 새 칸이 결산보다 먼저 · 아침 줄이 담은 결산 행동은 따로 또 안 권함 */
  S.morning = { date: TODAY, status: "대기", live: LIVE, rows: [
    { time: "10:00", what: "간판 시안", task: "T-" + A.key, project: "나 공부", mission: "읽기", action: "시안 3개 비교표", offline: "매장 방문해 간판 크기 실측", basis: "🧭 하루 결산 12/24 — 간판 크기 모름" },
    { time: "", what: "철물점 가서 나사 사러", task: "", project: "가 가게", mission: "간판", offline: "철물점 가서 나사 사러", basis: "🧭 하루 결산 12/24" },
    { time: "", what: "가상 옛 줄", task: "" },
    { time: "", what: "모르는 프로젝트 일", task: "", project: "없는 프로젝트", mission: "간판", action: "자료 정리" },
    { time: "", what: "남의 미션 일", task: "", project: "가 가게", mission: "읽기" },
  ], skipped: [{ what: "T-" + B.key, why: "가상 시간 부족", action: "첫 화면 문구 초안 쓰기", basis: "🧭 하루 결산 12/24" }] };
  R = HD.dayRecs();
  const mA = R.list.find(r => r.key === "t:" + A.key);
  ok(mA.mo && mA.moI === 0 && mA.action === "시안 3개 비교표" && mA.offline === "매장 방문해 간판 크기 실측" && /간판 크기 모름/.test(mA.basis), "아침 줄 행동 · 근거가 먼저: " + J(mA));
  ok(R.list.indexOf(mA) === 0, "아침 추천 순서 그대로 맨 위");
  ok(!R.list.some(r => r.kind === "settle"), "아침 줄이 이미 담은 결산 행동은 따로 안 권함");
  const mFree = R.list.find(r => r.kind === "mo" && r.text === "철물점 가서 나사 사러");
  ok(mFree && mFree.proj === "가 가게" && mFree.mission === "간판" && mFree.offline === "철물점 가서 나사 사러", "태스크 없는 아침 줄 — 프로젝트 › 미션 · 직접 행동");
  const mOld = R.list.find(r => r.text === "가상 옛 줄");
  ok(mOld && !mOld.proj && !mOld.offline && !mOld.action && !mOld.basis, "옛 아침 줄 그대로");
  const mUnk = R.list.find(r => r.text === "모르는 프로젝트 일"), mOth = R.list.find(r => r.text === "남의 미션 일");
  ok(mUnk && !mUnk.proj && !mUnk.mission && mUnk.action === "자료 정리", "모르는 프로젝트는 버림(행동은 그대로)");
  ok(mOth && mOth.proj === "가 가게" && !mOth.mission, "다른 프로젝트 미션 이름은 버림");

  /* ---------- 4 아침 제안 줄 ---------- */
  const inM = HD.dayPkIn(), inT = HD.moPkInText(), K = { sel: {}, busy: false, err: "" };
  const i0 = HD.moPkOne(S.morning.rows[0], "row", inM, inT), h0 = HD.moPkItem(i0, K);
  ok(!i0.proj && /가 가게 › 간판/.test(h0) && !/나 공부/.test(h0), "이어진 태스크면 그 태스크 자리만(줄의 「나 공부 › 읽기」 안 씀): " + h0);
  ok(/🚶 현장 · 매장 방문해/.test(h0) && /▶ 다음 행동 · 시안 3개 비교표/.test(h0) && !/AI 준비/.test(h0) && /간판 크기 모름/.test(h0), "아침 줄 행동 · 근거 표시: " + h0);
  const i1 = HD.moPkOne(S.morning.rows[1], "row", inM, inT);
  ok(/📁 가 가게 › 🎯 간판/.test(HD.moPkItem(i1, K)), "새 일 — 프로젝트 › 미션");
  const i2 = HD.moPkOne(S.morning.rows[2], "row", inM, inT), h2 = HD.moPkItem(i2, K);
  ok(!i2.act && /새 일 · 태스크 연결 없음/.test(h2) && !/dq-act|dq-basis/.test(h2), "옛 줄 표시 그대로");
  const iSk = HD.moPkOne(S.morning.skipped[0], "skip", inM, inT);
  ok(iSk.key === "t:" + B.key && iSk.act && iSk.act.action === "첫 화면 문구 초안 쓰기", "안 들어간 항목도 새 칸 읽음");
  const iNoAct = HD.moPkOne({ what: "간판", task: "T-" + A.key }, "row", inM, inT);
  ok(iNoAct.act && iNoAct.act.offline === "매장 방문해 간판 크기 실측" && /하루 결산/.test(iNoAct.act.basis), "아침 줄에 칸이 없으면 그 태스크의 결산 근거");
  const iDone = HD.moPkOne({ what: "끝", task: "T-" + C.key }, "row", inM, inT);
  ok(iDone.why === "끝" && !iDone.act, "끝난 일엔 결산 근거 안 붙임");
  const cell = HD.dayMoActCell(S.morning.rows[1]);
  ok(/📁 가 가게 › 🎯 간판/.test(cell) && /🚶 현장/.test(cell) && HD.dayMoActCell({ what: "옛", task: "" }) === "", "아침 계획 표 칸 — 새 칸 · 옛 줄은 빈 글");

  /* ---------- 5 담기 ---------- */
  saved.length = 0;
  ok(HD.dayAddRec("t:" + A.key) === true, "추천 담기");
  await wait();
  let x = S.day.items.find(y => y.task === A.key);
  ok(x && x.part === "시안 3개 비교표" && x.off === "매장 방문해 간판 크기 실측" && /간판 크기 모름/.test(x.basis) && x.time === "10:00" && x.src === "추천", "담은 줄 — 준비 행동은 오늘 할 부분 · 직접 · 근거 따로: " + J(x));
  const meta = HD.dayMeta(x);
  ok(/▶ 시안 3개 비교표/.test(meta) && /🚶 현장 · 매장 방문해/.test(meta) && /🧾/.test(meta), "오늘 줄 표시: " + meta);
  ok(saved.length === 1 && A.st === "todo" && A.prio === "B", "저장은 오늘 문서 한 번 · 태스크 · 중요도 그대로");
  /* 결산 행동 새 일(아침 없을 때) */
  const mo0 = S.morning; S.morning = null;
  R = HD.dayRecs(); const sKey = R.list.find(r => r.kind === "settle").key;
  ok(HD.dayAddRec(sKey) === true, "결산 새 일 담기"); await wait();
  x = S.day.items.find(y => y.text === "철물점 가서 나사 사러");
  ok(x && x.kind === "project" && x.proj === "가 가게" && x.mission === "간판" && !x.task && x.off === x.text && !x.part, "결산 새 일 — 프로젝트 › 미션 · 직접: " + J(x));
  ok(!HD.dayRecs().list.some(r => r.kind === "settle"), "담은 결산 행동은 다시 안 권함");
  ok(/🚶 현장<\/span>/.test(HD.dayMeta(x)), "제목과 같은 현장 행동은 칩만");
  S.morning = mo0;
  /* 아침 고르기 담기 */
  S.day.items = S.day.items.filter(y => y.task !== A.key && y.text !== "철물점 가서 나사 사러");
  S.moPk = { sel: { ["t:" + A.key]: true, ["f:" + DAYP.norm("철물점 가서 나사 사러")]: true, ["f:" + DAYP.norm("남의 미션 일")]: true }, busy: false, err: "" };
  HD.moPkGo(); await wait();
  const xa = S.day.items.find(y => y.task === A.key), xf = S.day.items.find(y => y.text === "철물점 가서 나사 사러"), xo = S.day.items.find(y => y.text === "남의 미션 일");
  ok(xa && xa.src === "아침" && xa.part === "간판 시안" && xa.off === "매장 방문해 간판 크기 실측" && xa.time === "10:00", "아침 담기 — 제안 글이 오늘 할 부분이면 그대로(행동으로 안 덮음) · 직접 따로: " + J(xa));
  ok(xf && xf.kind === "project" && xf.proj === "가 가게" && xf.mission === "간판" && xf.off === "철물점 가서 나사 사러", "아침 새 일 — 프로젝트 › 미션: " + J(xf));
  ok(xo && xo.proj === "가 가게" && !xo.mission, "남의 미션은 빼고 프로젝트만: " + J(xo));
  ok(S.day.items.find(y => y.id === "e1").part === undefined, "이미 있던 줄은 손대지 않음");
  const nBefore = S.day.items.length;
  ok(S.moPkMsg && S.moPkMsg.undo && S.moPkMsg.undo === S.dayUndo, "되돌리기 준비");
  HD.moPkAct("daymo-undo", null); await wait();
  ok(S.day.items.length === nBefore - 3 && !S.day.items.some(y => y.off || y.basis), "되돌리기 — 행동 · 근거를 붙인 줄도 그대로 빠짐: " + J(S.day.items.map(y => y.text)));

  /* ---------- 6 직접 지정 ---------- */
  const card = HD.dayPickBtn({ i: 0, pick: "" }, A, { why: "검색" }, "");
  ok(/🚶 현장 · 매장 방문해/.test(card) && /하루 결산 12\/24/.test(card), "검색 · 추천 카드에 결산 근거");
  ok(HD.daySetLine(C) === "" && HD.daySetLine(H) === "", "끝난 일 · 출처 없는 결산만 있는 일엔 안 붙음");

  /* ---------- 7 검수 보완(2026-12-25) ---------- */
  const OPT = { today: TODAY, taskOf: taskByName, isOpen, projOf, whereOf: t => ({ project: t.proj, group: t.group, mission: t.mission }) };
  const rep = (id, kind, date, ctx, o) => Object.assign({ id, kind, date, createdAt: date + "T10:00:00Z", context: ctx }, o || {});
  const it = (task, next, o) => Object.assign({ work: "w", task: task ? "T-" + task.key : "", project: task ? task.proj : "", mission: task ? task.mission : "", next, src }, o || {});
  /* 유효기간 3 / 9 / 35일 · 처분 */
  const usedOf = rs => DAYSET.build(rs, OPT).used.map(u => u.id).join(",");
  ok(usedOf([rep("w9", "weekly", "2026-12-16", [it(B, "주 9")])]) === "w9" && usedOf([rep("w10", "weekly", "2026-12-15", [it(B, "주 10")])]) === "", "주간은 9일까지(10일 지난 건 안 씀)");
  ok(usedOf([rep("m35", "monthly", "2026-11-20", [it(B, "월 35")])]) === "m35" && usedOf([rep("m36", "monthly", "2026-11-19", [it(B, "월 36")])]) === "", "월간은 35일까지");
  ok(usedOf([rep("d3", "daily", "2026-12-22", [it(B, "하 3")])]) === "d3" && usedOf([rep("d4", "daily", "2026-12-21", [it(B, "하 4")])]) === "", "하루는 3일까지");
  ok(usedOf([rep("dp", "daily", "2026-12-24", [it(B, "처분")], { disposition: "보관" }), rep("dq", "daily", "2026-12-23", [it(B, "남음")])]) === "dq", "처분(disposition)한 결산은 빼고 그 전 것을 씀");
  /* task 이름만 같고 자리가 다른 항목 */
  const P1 = DAYSET.build([rep("p1", "daily", "2026-12-24", [
    it(A, "다른 프로젝트 행동", { project: "나 공부" }),
    it(B, "다른 미션 행동", { mission: "간판" }),
    it(H, "보관 미션 행동", { missionArchived: true }),
    it(A, "띄어쓰기만 다른 프로젝트", { project: "가가게" }),
  ])], OPT);
  ok(P1.byTask[A.key] && P1.byTask[A.key].action === "띄어쓰기만 다른 프로젝트" && !P1.byTask[B.key] && !P1.byTask[H.key], "다른 프로젝트 · 동명 다른 미션 · 보관 미션 항목은 안 붙고, 띄어쓰기만 다른 같은 프로젝트는 붙음: " + J(P1.byTask));
  ok(DAYSET.build([rep("p2", "daily", "2026-12-24", [it(H, "동명 미션 · 다른 프로젝트", { project: "가 가게", mission: "간판" })])], OPT).byTask[H.key] === undefined, "「간판」 미션 이름이 같아도 다른 프로젝트(가 가게) 항목은 나 공부 태스크에 안 붙음");
  ok(DAYSET.build([rep("p3", "daily", "2026-12-24", [it(A, "자리 칸 없는 옛 항목", { project: "", mission: "" })])], OPT).byTask[A.key].action === "자리 칸 없는 옛 항목", "프로젝트 · 미션 칸이 비면 열쇠만으로 잇기(대조할 것 없음)");
  /* 같은 근거 한 번만 */
  const DUP = DAYSET.build([rep("dd", "daily", "2026-12-24", [it(A, "첫째"), it(A, "둘째")]), rep("ww", "weekly", "2026-12-21", [it(A, "주1"), it(A, "주2")])], OPT);
  ok(J(DUP.byTask[A.key].also) === J(["주간 결산 12/21"]), "같은 결산 · 같은 주간이 여러 번 나와도 근거는 한 번: " + J(DUP.byTask[A.key].also));
  /* 결산 · 아침 근거 없이 — 열린 태스크 다음 걸음의 사람 행동 */
  const Jt = T("가상 메뉴판 보기", { proj: "가 가게", group: "가 가게", next: "실제 식당에 가서 메뉴판 살펴보기", prio: "B" });
  const Kt = T("가상 촬영실 고치기", { proj: "가 가게", group: "가 가게", next: "촬영실 앱 오류 수정", prio: "B", app: "shoot" });
  const Nt = T("가상 납품 조건", { proj: "가 가게", group: "가 가게", next: "납품 조건 상담하기", prio: "B" });
  const Lt = T("가상 보류 전화", { proj: "가 가게", group: "가 가게", next: "업체에 전화", st: "hold" });
  const Ot = T("가상 오늘 끝낸 전화", { proj: "가 가게", group: "가 가게", next: "거래처에 전화" });
  const Mt = T("가상 끝난 방문", { proj: "가 가게", group: "가 가게", next: "매장 방문", st: "done" });
  TASKS.push(Jt, Kt, Nt, Lt, Ot, Mt); LIVE.tasks[Ot.key] = { status: "완료" };
  S.reports = []; S.morning = null;
  R = HD.dayRecs();
  const rJ = R.list.find(r => r.key === "t:" + Jt.key), rK = R.list.find(r => r.key === "t:" + Kt.key), rN = R.list.find(r => r.key === "t:" + Nt.key);
  const hJ = HD.dayRecRow(rJ, true), hK = HD.dayRecRow(rK, true), hN = HD.dayRecRow(rN, true);
  ok(rJ.offline === Jt.next && /🚶 현장 · 실제 식당에 가서/.test(hJ) && !/<span class="small muted">▶ 실제 식당/.test(hJ) && !/dq-basis/.test(hJ), "결산 없이도 다음 걸음의 현장 행동이 추천에 보임(다음 걸음 줄과 두 번 안 씀): " + hJ);
  ok(/🙋 직접 · 납품 조건 상담하기/.test(hN) && !/AI 준비/.test(hN), "상담은 🙋 직접: " + hN);
  ok(!rK.offline && !/dq-act/.test(hK) && /▶ 촬영실 앱 오류 수정/.test(hK), "촬영실 앱 오류 수정은 직접 행동 아님 — 다음 걸음 그대로: " + hK);
  ok(!R.list.some(r => r.key === "t:" + Lt.key || r.key === "t:" + Ot.key || r.key === "t:" + Mt.key), "보류 · 오늘 완료 · 끝은 추천에 그대로 없음");
  ok(HD.daySetLine(Lt) === "" && HD.daySetLine(Ot) === "" && HD.daySetLine(Mt) === "" && HD.daySetLine(Kt) === "", "직접 지정 줄 — 보류 · 오늘 완료 · 끝 · 오탐 일엔 안 붙음");
  const cJ = HD.dayPickBtn({ i: 0, pick: "" }, Jt, { step: Jt.next, stepLabel: "다음" }, "");
  ok(/🚶 현장 · 실제 식당에 가서/.test(cJ) && (cJ.match(/실제 식당에 가서/g) || []).length === 1, "직접 지정 카드 — 현장 칩 하나(같은 글 다음 줄과 두 번 안 씀): " + cJ);
  ok(/🙋 직접 · 납품 조건/.test(HD.dayPickBtn({ i: 0, pick: "" }, Nt, {}, "")), "직접 지정 카드 — 🙋 직접");
  saved.length = 0;
  ok(HD.dayAddRec("t:" + Jt.key) === true, "결산 없이 추천 담기"); await wait();
  x = S.day.items.find(y => y.task === Jt.key);
  ok(x && x.off === Jt.next && !x.part && !x.basis && Jt.st === "todo" && Jt.prio === "B", "담은 줄 — off 에 다음 걸음의 현장 행동 · 오늘 할 부분 · 근거 · 태스크 그대로: " + J(x));
  ok(/🚶 현장 · 실제 식당/.test(HD.dayMeta(x)), "오늘 줄에도 🚶 현장");
  HD.dayAddTask(Nt.key); await wait();
  x = S.day.items.find(y => y.task === Nt.key);
  ok(x && x.off === "납품 조건 상담하기" && /🙋 직접 · 납품 조건/.test(HD.dayMeta(x)), "직접 지정(태스크 📅 오늘) 담기도 🙋 직접 행동: " + J(x));
  HD.dayAddTask(Kt.key); await wait();
  x = S.day.items.find(y => y.task === Kt.key);
  ok(x && !x.off && !/dq-act/.test(HD.dayMeta(x)), "촬영실 앱 오류 수정은 담아도 직접 행동 칸 없음: " + J(x));
  const nIt = S.day.items.length; HD.dayAddTask(Lt.key); HD.dayAddTask(Mt.key); await wait();
  ok(S.day.items.length === nIt && Lt.st === "hold" && Mt.st === "done", "보류 · 끝은 담기지 않고 상태 그대로");
  const oldX = { id: "hz", text: "숨긴 정리 전 줄", state: "todo", src: "말", at: "x", raw: "말한 것" }; S.day.items.push(oldX);
  HD.dayAddRec("t:" + Nt.key); await wait();
  ok(S.day.items.find(y => y.id === "hz") && J(S.day.items.find(y => y.id === "hz")) === J(oldX), "다른 줄(숨김 · 정리 전)은 손대지 않음");

  console.log((bad ? "✗ " : "✓ ") + (n - bad) + "/" + n + " 통과 — 결산 → 오늘 추천 · 직접 지정 · 아침 제안");
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log("✗ 시험 오류: " + (e && e.stack || e)); process.exit(1); });
