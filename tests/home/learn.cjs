#!/usr/bin/env node
/* 📒 업무 학습 — 판 읽기(OPS.learnNorm · learnFor 새 칸) · 모아보기 계산(OPLN) · 화면 글(home-ops-learn-view.js) · 프로젝트 탭 짝짓기 · 정적 연결.
   꾸민 자료만, 브라우저 · 바깥 연결 없음. 돌리기: node tests/home/learn.cjs */
"use strict";
const path = require("path"), fs = require("fs"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const O = require(path.join(ROOT, "src", "home-ops.js")), P = require(path.join(ROOT, "src", "home-ops-learn.js")), M = require(path.join(ROOT, "src", "home-ops-mission.js"));
const src = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log("✓ " + name); } catch (e) { fail++; console.log("✗ " + name + "\n   " + (e && e.stack || e).toString().split("\n").slice(0, 3).join("\n   ")); } }
const ok = (c, m) => { if (!c) throw new Error(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + " — " + JSON.stringify(a) + " ≠ " + JSON.stringify(b));
/* 2026-12-25(금) 한국 12:00 = UTC 03:00 */
const NOW = Date.UTC(2026, 11, 25, 3, 0);
const N1 = "../notes/#n/" + "a".repeat(10), N2 = "../notes/#n/" + "b".repeat(10), N3 = "../notes/#n/" + "c".repeat(10);
const DOC = { version: 1, updatedAt: NOW - 60000, items: {
  "t-a": { noteHref: N1, noteTitle: "가상 노트 하나", noteSummary: "가상 요점 <b>하나</b>", noteDate: "2026-12-25", noteStatus: "added",
    terms: ["옛말"], words: [{ term: "롤백", meaning: "되돌리기", date: "2026-12-25", status: "added" }, { term: "Cache", meaning: "임시 저장", date: "2026-12-22", status: "added" }] },
  "t-b": { noteHref: N1, noteTitle: "가상 노트 하나", noteDate: "2026-12-25", noteStatus: "existing",
    words: [{ term: "롤백", meaning: "", date: "2026-12-25", status: "existing" }, { term: "cache", meaning: "다른 뜻", date: "2026-12-20", status: "existing" }, { term: "배포", meaning: "올리기", date: "", status: "added" }] },
  "t-c": { noteHref: N2, noteTitle: "지난주 노트", noteDate: "2026-12-19", noteStatus: "added", words: [{ term: "예정말", meaning: "곧 넣음", date: "", status: "pending" }] },
  "t-d": { noteHref: N3, noteTitle: "전부터 있던 노트", noteDate: "2026-11-02", noteStatus: "existing", words: [{ term: "이상한 상태", status: "done!" }, { term: "틀린 날", date: "2026-02-30", status: "added" }] },
  "gone": { noteTitle: "판에서 빠진 일의 노트", noteDate: "2026-12-24", noteStatus: "added" }
} };
const BOARD_ITEMS = [
  { id: "t-a", title: "가상 태스크 A", project: "가 프로젝트", kind: "task" },
  { id: "t-b", title: "가상 태스크 B", project: "가 프로젝트", kind: "task" },
  { id: "t-c", title: "가상 태스크 C", project: "", kind: "task" },
  { id: "t-d", title: "<img src=x onerror=1>", project: "나 프로젝트", kind: "course" }
];

t("1 learnNorm 새 칸 — 제목 · 요점 · 날짜(달력에 있는 날만) · 상태(넷 밖은 미확인) · words 먼저 · terms 는 없는 말만 · 같은 말 한 번", () => {
  const L = O.learnNorm(DOC);
  ok(L.ok && !L.legacy, "새 판");
  const a = L.items["t-a"];
  ok(a.noteTitle === "가상 노트 하나" && a.noteSummary === "가상 요점 <b>하나</b>" && a.noteDate === "2026-12-25" && a.noteStatus === "added" && !a.old, "노트 칸");
  eq(a.words.map(w => w.t), ["롤백", "Cache", "옛말"], "words 먼저 · terms 의 새 말 뒤");
  eq(a.words[2], { t: "옛말", meaning: "", date: "", status: "unknown" }, "옛 terms 말 — 뜻 · 날짜 없음 · 미확인");
  eq(a.terms, ["롤백", "Cache", "옛말"], "terms = 낱말 글(옛 쓰임)");
  const d = L.items["t-d"];
  eq(d.words.map(w => [w.t, w.status, w.date]), [["이상한 상태", "unknown", ""], ["틀린 날", "added", ""]], "모르는 상태 → 미확인 · 없는 날짜 → 빈 날");
  ok(L.items["gone"] && !L.items["gone"].note && L.items["gone"].noteTitle, "주소 없이 제목만 있는 노트도 남김");
  const L2 = O.learnNorm({ version: 1, items: { x: { noteHref: N1, words: [{ term: "A" }, { term: "a" }, { term: " " }, null, "글"] , noteStatus: 5, noteDate: 20261225 } } });
  eq(L2.items.x.words.map(w => w.t), ["A"], "대소문자만 다른 말 · 빈 말 · 틀린 꼴 빼기");
  ok(L2.items.x.noteStatus === "unknown" && L2.items.x.noteDate === "", "틀린 꼴 상태 · 날짜");
  const big = O.learnNorm({ version: 1, items: { x: { noteTitle: "가".repeat(500), noteSummary: "나\n".repeat(900), words: Array.from({ length: 60 }, (_, i) => ({ term: "말" + i, meaning: "뜻".repeat(400) })) } } }).items.x;
  ok(big.noteTitle.length === O.LIM.noteTitle && big.noteSummary.length <= O.LIM.noteSummary && !/\n/.test(big.noteSummary) && big.words.length === O.LIM.terms && big.words[0].meaning.length === O.LIM.meaning, "길이 · 수 상한");
});
t("2 옛 판 — 새 칸 없으면 legacy · old · learnFor 옛 칸 그대로 + 새 칸", () => {
  const L = O.learnNorm({ version: 1, items: { "b-rev": { noteHref: N1, terms: ["가상 말", "A&B"] } } });
  ok(L.ok && L.legacy && L.items["b-rev"].old, "옛 판");
  const f = O.learnFor(L, "b-rev");
  ok(f.note === N1 && f.noteOwn && f.hasNote && !f.general && f.noteStatus === "unknown" && f.old, "옛 칸 · 노트 상태 미확인");
  eq(f.terms.map(x => x.href), ["../vocab/#list?term=" + encodeURIComponent("가상 말"), "../vocab/#list?term=A%26B"], "단어장 주소");
  eq([f.n, f.added], [3, 0], "수");
  const g = O.learnFor(L, "없음"); ok(g.general && g.n === 0 && g.noteStatus === "" && !g.hasNote, "없는 일");
  const n = O.learnFor(O.learnNorm(DOC), "t-a"); eq([n.n, n.added, n.words[0].meaning], [4, 3, "되돌리기"], "새 판 수 · 넣음 · 뜻");
});
t("3 한국 날짜 · 주 — UTC+9 · 월요일 시작 ~ 일요일", () => {
  eq(P.kstDay(Date.UTC(2026, 11, 24, 15, 0)), "2026-12-25", "UTC 24일 15시 = 한국 25일 0시");
  eq(P.kstDay(Date.UTC(2026, 11, 24, 14, 59)), "2026-12-24", "그 1분 전은 24일");
  eq(P.weekOf("2026-12-25"), { from: "2026-12-21", to: "2026-12-27" }, "금요일 → 월~일");
  eq(P.weekOf("2026-12-21"), { from: "2026-12-21", to: "2026-12-27" }, "월요일");
  eq(P.weekOf("2026-12-27"), { from: "2026-12-21", to: "2026-12-27" }, "일요일은 같은 주");
  eq(P.weekOf("2026-12-28"), { from: "2026-12-28", to: "2027-01-03" }, "다음 월요일 · 해 넘김");
  eq(P.weekOf("2028-03-01"), { from: "2028-02-28", to: "2028-03-05" }, "윤년 2월");
  eq(P.md("2026-12-25"), "12/25 (금)", "날짜 글");
  eq(P.dayLabel("2026-12-24", "2026-12-25"), "12/24 (목) · 어제", "어제");
});
t("4 collect — 같은 노트 · 낱말 한 번(주소 · 말 열쇠) · 붙은 일 모두 · 상태는 넣음 > 기존 > 예정 > 미확인 · 날짜 · 뜻", () => {
  const C = P.collect(O.learnNorm(DOC), BOARD_ITEMS);
  ok(C.ok, "읽음");
  eq(C.notes.map(e => e.title).sort(), ["가상 노트 하나", "전부터 있던 노트", "지난주 노트", "판에서 빠진 일의 노트"].sort(), "노트 넷(t-a · t-b 같은 노트는 하나)");
  const n1 = C.notes.filter(e => e.href === N1)[0];
  ok(n1.status === "added" && n1.date === "2026-12-25" && n1.summary === "가상 요점 <b>하나</b>", "같은 노트 — 넣음 · 날짜 · 요점");
  eq(n1.links.map(l => l.id), ["t-a", "t-b"], "붙은 일 둘");
  const rb = C.words.filter(e => e.title === "롤백")[0];
  ok(rb.status === "added" && rb.summary === "되돌리기" && rb.links.length === 2, "낱말 한 번 · 넣음 쪽 뜻");
  const ca = C.words.filter(e => P.wkey(e.title) === "cache");
  ok(ca.length === 1 && ca[0].title === "Cache" && ca[0].status === "added" && ca[0].date === "2026-12-22" && ca[0].summary === "임시 저장", "대소문자만 다른 말 하나 — 넣음 줄의 날짜 · 뜻");
  const gone = C.notes.filter(e => e.title === "판에서 빠진 일의 노트")[0];
  ok(gone && gone.href === "" && gone.links[0].on === false, "판에 없는 일 — 링크 표시 끔");
  eq(C.byId["t-b"].length, 4, "일별 열쇠(노트 1 + 낱말 3)");
  const F = P.forIds(C, ["t-a", "t-b"]); eq([F.notes.length, F.words.length, F.n], [1, 4, 5], "두 일 합치면 같은 자료 한 번");
  ok(!P.collect(null, []).ok && !P.collect(O.learnNorm(null), []).ok && P.forIds(null, ["x"]).n === 0, "없는 판");
});
t("5 view — 오늘 · 이번 주 · 전체 — 넣음만 날짜 · 종류별, 기존은 기간 안 것, 예정 · 미확인(넣었지만 날짜 없음 포함)은 따로", () => {
  const C = P.collect(O.learnNorm(DOC), BOARD_ITEMS);
  const d = P.view(C, "today", NOW);
  eq(d.days.map(x => x.date), ["2026-12-25"], "오늘 날짜 하나");
  eq(d.days[0].notes.map(e => e.title), ["가상 노트 하나"], "오늘 노트");
  eq(d.days[0].words.map(e => e.title), ["롤백"], "오늘 낱말");
  eq(d.n, { added: 2, existing: 0, pending: 1, unknown: 4 }, "오늘 수 — 미확인 = 옛말 · 이상한 상태 + 넣었지만 날짜 없음(배포 · 틀린 날)");
  const w = P.view(C, "week", NOW);
  eq(w.days.map(x => x.date), ["2026-12-25", "2026-12-24", "2026-12-22"], "이번 주(12/21~27) — 새 날 먼저 · 지난주 19일 없음");
  eq(w.label, "12/21 (월) ~ 12/27 (일)", "주 글");
  const a = P.view(C, "all", NOW);
  eq(a.days.map(x => x.date), ["2026-12-25", "2026-12-24", "2026-12-22", "2026-12-19"], "전체 — 지난주까지");
  eq(a.existing.map(e => e.title), ["전부터 있던 노트"], "전체 — 기존");
  eq(a.pending.map(e => e.title), ["예정말"], "넣을 예정");
  ok(a.unknown.some(e => e.title === "배포") && a.unknown.some(e => e.title === "옛말"), "넣었지만 날짜 없음 · 옛 말 → 미확인");
  eq(P.counts(C, NOW), { today: 2, week: 4, all: C.notes.length + C.words.length, added: 5 }, "들어가는 줄 수");
  const L0 = O.learnNorm({ version: 1, items: { x: { noteHref: N1, terms: ["가"] } } }), C0 = P.collect(L0, []);
  ok(C0.legacy && P.view(C0, "today", NOW).days.length === 0 && P.view(C0, "all", NOW).unknown.length === 2, "옛 판 — 날짜 없으니 기간 보기엔 없고 전체 미확인에");
  eq(P.view(C, "모름", NOW).r.kind, "today", "모르는 기간 → 오늘");
});

/* ---------- 화면 글 — 가짜 받침으로 함수만 ---------- */
const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
function mkView(hash, learn, board, extra) {
  const ctx = { OPS: O, OPLN: P, S: { tab: "today", opsLearn: null, ops: null }, esc, console, Date: Object.assign(function (...a) { return a.length ? new Date(...a) : new Date(NOW); }, { now: () => NOW, UTC: Date.UTC, parse: Date.parse }),
    Math, JSON, String, Object, Array, encodeURIComponent, location: { hash }, opsIsActive: () => /^#today\/ops/.test(hash), opsHref: (id) => "#today/ops" + (id ? "/" + encodeURIComponent(id) : ""),
    opsTime: () => "12/25 11:59", tkey: (s) => String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim(), projOf: (raw) => (raw === "가 허브 별칭" ? { name: "가 프로젝트" } : null),
    foldHtml: (k, h, b, o) => '<div class="fold' + ((o && o.open) ? " open" : "") + '" data-k="' + k + '"><button class="fhead">' + h + '</button><div class="fbody">' + b + "</div></div>" };
  Object.assign(ctx, extra || {});
  vm.createContext(ctx);
  vm.runInContext(src("src/home-ops-learn-view.js") + "\n;this.__v = { learnOn, learnKind, learnType, viewOpsLearn, opsLearnHtml, opsLearnRowPill, opsLearnMisPill, learnGoHtml, learnGoBtn, learnTaskIds, learnTaskHtml, learnTaskPill, learnMisIds, learnMisPill, learnMisFold, learnMisFoldFor };", ctx);
  ctx.S.opsLearn = learn === undefined ? null : O.learnNorm(learn);
  ctx.S.ops = board ? O.norm({ version: 1, updatedAt: NOW, items: board.map(x => Object.assign({ state: "ready", rev: "r1", updatedAt: NOW }, x)) }, "https://example.test/home/") : null;
  return { V: ctx.__v, S: ctx.S };
}
t("6 자세히 「📒 이 일 학습」 — 노트 제목 · 요점 · 상태 · 날짜 · 내 노트함, 낱말 뜻 · 상태 → 단어장, 다른 일 링크, 글은 글로만", () => {
  const { V } = mkView("#today/ops/t-a", DOC, BOARD_ITEMS);
  const h = V.opsLearnHtml({ id: "t-a" });
  ok(/가상 노트 하나/.test(h) && /가상 요점 &lt;b&gt;하나&lt;\/b&gt;/.test(h) && !/<b>하나/.test(h), "노트 제목 · 요점(꾸밈 글 무력)");
  ok(h.includes('href="' + N1 + '">내 노트함에서 열기') && /12\/25 \(금\) · 오늘/.test(h), "내 노트함 주소 · 날짜");
  ok(/>넣음</.test(h) && /되돌리기/.test(h) && h.includes('href="../vocab/#list?term=' + encodeURIComponent("롤백") + '"'), "상태 · 뜻 · 단어장 주소");
  ok(/같은 자료가 붙은 다른 일/.test(h) && h.includes('href="#today/ops/t-b"') && !h.includes('href="#today/ops/t-a"'), "다른 일만 링크(지금 일 빼고)");
  ok(h.includes('href="../notes/#today"') && h.includes('href="../vocab/#list?area=learn"') && h.includes('href="#today/ops/learn/today"'), "일반 바로가기 · 모아보기");
  ok(/노트 1 · 낱말 3 · 넣음 3/.test(h), "수 한 줄");
  const g = V.opsLearnHtml({ id: "없음" });
  ok(/아직 없어요/.test(g) && g.includes('href="../notes/#today"') && g.includes('href="../vocab/#list?area=learn"'), "없으면 일반으로");
  const many = mkView("#", { version: 1, items: { x: { noteHref: N1, words: Array.from({ length: 10 }, (_, i) => ({ term: "말" + i, status: "added", date: "2026-12-25" })) } } }, [{ id: "x", title: "x", project: "", kind: "task" }]).V.opsLearnHtml({ id: "x" });
  ok(/낱말 4개 더/.test(many) && /class="fold"/.test(many), "낱말 많으면 앞 6개만 펴고 접기");
  const old = mkView("#", { version: 1, items: { x: { noteHref: N1, terms: ["가"] } } }, [{ id: "x", title: "x", project: "", kind: "task" }]).V.opsLearnHtml({ id: "x" });
  ok(/옛 학습 판이라/.test(old) && !/lrn-st/.test(old), "옛 판 — 상태 알약 없이 한 줄");
  const load = mkView("#", undefined, BOARD_ITEMS).V.opsLearnHtml({ id: "t-a" }); ok(/받는 중/.test(load), "판 받기 전");
});
t("7 목록 줄 · 미션 「📒 N」 — 같은 자료 한 번 · 없으면 안 그림", () => {
  const { V } = mkView("#today/ops", DOC, BOARD_ITEMS);
  ok(/📒 <span class="num">4<\/span>/.test(V.opsLearnRowPill({ id: "t-a" })) && /노트 1 · 낱말 3 · 넣음 3/.test(V.opsLearnRowPill({ id: "t-a" })), "줄 — 수 · 풀이");
  ok(/📒 <span class="num">5<\/span>/.test(V.opsLearnMisPill(["t-a", "t-b"])), "미션 — 두 일 합쳐 같은 자료 한 번(노트 1 + 낱말 4)");
  eq(V.opsLearnRowPill({ id: "없음" }), "", "없으면 빈 글");
});
t("8 모아보기 화면 — 기간 칩(지금 칸 aria-current) · 날짜 · 종류 · 기존/예정/미확인 · 빈 · 옛 판 · 못 받음", () => {
  let m = mkView("#today/ops/learn/week", DOC, BOARD_ITEMS);
  ok(m.V.learnOn() && m.V.learnKind() === "week", "주소");
  let h = m.V.viewOpsLearn();
  ok(/href="#today\/ops\/learn\/week" aria-current="page">이번 주 <span class="num">4<\/span>/.test(h) && /오늘 <span class="num">2<\/span>/.test(h), "칩 수 · 지금 칸");
  ok(h.indexOf("12/25 (금) · 오늘") < h.indexOf("12/24 (목) · 어제") && h.indexOf("12/24 (목) · 어제") < h.indexOf("12/22 (화)") && !/12\/19/.test(h), "날짜 새 것 먼저 · 기간 밖 없음");
  ok(/📒 학습 노트/.test(h) && /🔤 낱말/.test(h) && /연결된 업무/.test(h) && h.includes('href="#today/ops/t-a"'), "종류 · 연결된 업무로");
  ok(/넣을 예정 1개 · 날짜 · 상태 미확인 4개 — <a href="#today\/ops\/learn\/all">/.test(h), "예정 · 미확인은 수와 전체 링크");
  ok(!/&lt;b&gt;하나|<img/.test(h.replace(/가상 요점 &lt;b&gt;하나&lt;\/b&gt;/g, "")), "글로만");
  h = mkView("#today/ops/learn/all", DOC, BOARD_ITEMS).V.viewOpsLearn();
  ok(/🗂 기존 자료/.test(h) && /⏳ 넣을 예정/.test(h) && /❔ 날짜 · 상태 미확인/.test(h) && /12\/19 \(토\)/.test(h), "전체 — 넷 따로");
  ok(/나 프로젝트 › &lt;img src=x onerror=1&gt;/.test(h) && !/<img/.test(h) && /판에서 빠진 일/.test(h), "업무 제목은 글로만 · 판에서 빠진 일은 링크 없이");
  h = mkView("#today/ops/learn", DOC, BOARD_ITEMS).V.viewOpsLearn(); ok(/aria-current="page">오늘/.test(h), "기본은 오늘");
  h = mkView("#today/ops/learn/today", { version: 1, items: { x: { noteHref: N1, noteTitle: "가", noteDate: "2026-12-01", noteStatus: "added" } } }, []).V.viewOpsLearn();
  ok(/오늘 넣은 학습 자료가 아직 없어요/.test(h) && /전체 1개 보기/.test(h), "기간 빈 칸 — 다른 기간으로");
  h = mkView("#today/ops/learn/today", { version: 1, items: {} }, []).V.viewOpsLearn(); ok(/아직 업무에 붙은 학습 자료가 없어요/.test(h), "자료 없음");
  h = mkView("#today/ops/learn/today", null, []).V.viewOpsLearn(); ok(/아직 맥에서 업무 학습 판이 오지 않았어요/.test(h), "판 없음");
  h = mkView("#today/ops/learn/today", undefined, []).V.viewOpsLearn(); ok(/받는 중/.test(h), "받기 전");
  const e = mkView("#today/ops/learn/today", undefined, []); e.S.opsLearnErr = "permission-denied"; ok(/받지 못했어요 \(permission-denied\)/.test(e.V.viewOpsLearn()), "못 받음 — 까닭");
  h = mkView("#today/ops/learn/today", { version: 1, items: { x: { noteHref: N1, terms: ["가"] } } }, []).V.viewOpsLearn(); ok(/옛 형식이라/.test(h), "옛 판 안내");
  ok(/📒 업무 학습/.test(mkView("#today/ops", DOC, BOARD_ITEMS).V.learnGoHtml()) && /오늘 <span class="num">2<\/span>/.test(mkView("#today/ops", DOC, BOARD_ITEMS).V.learnGoHtml()), "업무 머리 아래 한 줄");
  ok(/모아보기 →/.test(mkView("#today/ops", undefined, null).V.learnGoHtml()), "판 없어도 들어가는 길");
});
t("9 프로젝트 탭 — 태스크 ↔ 업무 항목(이름 열쇠 · 같은 프로젝트만) · 자세히 칸 · 줄 · 미션 머리", () => {
  const board = [{ id: "p1", title: "T-가상 태스크 A", project: "가 허브 별칭", kind: "task" }, { id: "p2", title: "가상 태스크 A", project: "다른 프로젝트", kind: "task" }, { id: "p3", title: "가상 태스크 A", project: "가 프로젝트", kind: "course" }, { id: "p4", title: "단독 일", project: "", kind: "task" }];
  const learn = { version: 1, items: { p1: { noteHref: N1, noteTitle: "태스크 노트", noteStatus: "added", noteDate: "2026-12-25", words: [{ term: "말", meaning: "뜻", status: "added", date: "2026-12-25" }] }, p2: { noteTitle: "남의 노트", noteStatus: "added" }, p4: { words: [{ term: "혼자", status: "pending" }] } } };
  const { V } = mkView("#work", learn, board);
  eq(V.learnTaskIds({ key: "가상 태스크 A", proj: "가 프로젝트", raw: "가 프로젝트" }), ["p1"], "이름 + 프로젝트(별칭 → 홈 이름)만 · 강의 · 다른 프로젝트 빼기");
  eq(V.learnTaskIds({ key: "단독 일", proj: "", raw: "" }), ["p4"], "프로젝트 없는 일끼리");
  const h = V.learnTaskHtml({ key: "가상 태스크 A", proj: "가 프로젝트", raw: "가 프로젝트" });
  ok(/태스크 노트/.test(h) && !/남의 노트/.test(h) && /뜻/.test(h) && h.includes('href="' + N1 + '"') && /tb-learn/.test(h), "자세히 칸");
  eq(V.learnTaskHtml({ key: "없는 일", proj: "", raw: "" }), "", "업무 판에 없으면 안 그림");
  ok(/📒 <span class="num">2<\/span>/.test(V.learnTaskPill({ key: "가상 태스크 A", proj: "가 프로젝트", raw: "가 프로젝트" })), "줄 알약");
  ok(/📒 <span class="num">3<\/span>/.test(V.learnMisPill("", "", false, [{ key: "가상 태스크 A", proj: "가 프로젝트", raw: "가 프로젝트" }, { key: "단독 일", proj: "", raw: "" }])), "미션 없이 묶음 머리 — 태스크 합(판 미션 자료 없을 때)");
  eq(mkView("#work", learn, null).V.learnTaskIds({ key: "가상 태스크 A", proj: "가 프로젝트" }), [], "판 없으면 빈");
});
t("10 정적 — include 차례 · 주소가 항목 id 와 안 겹침 · 학습 판 읽기만 · 실시간 다시 그림 · 프로젝트 탭 연결 · 비공개 주소 안 박음", () => {
  const bh = src("src/brainy-home.html"), v = src("src/home-ops-view.js"), lv = src("src/home-ops-learn-view.js"), lj = src("src/home-ops-learn.js"), map = src("src/home-map.js"), mis = src("src/home-ops-mis.js");
  ok(bh.indexOf("@include home-ops.js*/") < bh.indexOf("@include home-ops-learn.js*/") && bh.indexOf("@include home-ops-mis.js*/") < bh.indexOf("@include home-ops-learn-view.js*/"), "include — 계산 뒤 · 화면은 미션 뒤");
  ok(/\(\?!m\\\/\|skills\(\?:\\\/\|\$\)\|learn\(\?:\\\/\|\$\)\)/.test(v), "#today/ops/learn… 은 항목 id 로 열지 않음");
  ok(/learnOn\(\)\) return viewOpsLearn\(\)/.test(v) && /learnGoHtml\(\)/.test(v) && /opsLearnRowPill\(x\)/.test(v) && /opsLearnHtml\(x\)/.test(v), "업무 화면 연결");
  ok(/opsLearnMisPill\(e\.ids\)/.test(mis) && /opsLearnMisN\(m\.e\.ids\)/.test(mis), "미션 요약 · 고르기 칩");
  ok(/learnTaskHtml\(t\)/.test(map) && /learnTaskPill\(t\)/.test(map) && (map.match(/learnMisPill\(/g) || []).length === 5 && (map.match(/learnMisFoldFor\(/g) || []).length === 5 && !/learnTasksPill/.test(map + lv), "프로젝트 탭 — 태스크 자세히 · 줄 · 미션 머리 · 학습 자료 자세히(허브 · 미션 칸 · 단계별 · 강의만 있는 미션 둘)");
  ok(/learnMisFold\(e\.ids, "ops:" \+ e\.key\)/.test(mis), "#today/ops 고른 미션 요약 — 학습 자료 자세히");
  ok(/learnGoBtn\(\)/.test(v) && /\.lrn-go\.lrn-go-ph \{ display: none; \}/.test(src("src/home-ops.css")), "폰 — 머리 아래 줄 대신 찾기 줄 단추");
  ok(/db\.doc\("ops\.learn\/main"\)\.onSnapshot\(function \(s\) \{ S\.opsLearnErr = ""; opsSetLearn\(s\.exists \? s\.data\(\) : null\); softRender\(\); \}/.test(bh), "실시간 — 바뀌면 늘 다시 그림(업무 · 프로젝트 탭)");
  ok(!/\.(set|update|delete|put|send)\(/.test(lv + lj) && !/BRAINY\.(put|fetch)/.test(lv), "학습은 읽기만");
  ok(!/#n\/[0-9a-f]{10}/.test(lv + lj + v + src("src/home-ops.css")), "노트 id 를 코드에 박지 않음");
  ok(!/Date\.now\(\)[^;]*getHours|new Date\(\)\.get(Date|Day)\(/.test(lj), "기간은 한국 시각 계산만(기기 시간대 안 씀)");
});

/* ---------- 2026-12-25 1차 검수 보완 — 미션 소속(강의 · 숨은 업무 · 동명 · 보관 · 이름 없음) · 종류 고르기 · 연결 업무 더 보기 ---------- */
const MB = [
  { id: "c-only", title: "강의 · 가상 강의 하나", project: "가 프로젝트", kind: "course", missionId: "m-crs", missionRev: "1", mission: "강의 미션" },
  { id: "c-mix", title: "강의 · 가상 강의 둘", project: "가 프로젝트", kind: "course", missionId: "m-mix", missionRev: "1", mission: "혼합 미션" },
  { id: "t-mix", title: "혼합 태스크", project: "가 프로젝트", kind: "task", missionId: "m-mix", missionRev: "1", mission: "혼합 미션" },
  { id: "t-hide", title: "숨은 태스크", project: "가 프로젝트", kind: "task", missionId: "m-mix", missionRev: "1", mission: "혼합 미션" },
  { id: "t-same", title: "동명 태스크", project: "나 프로젝트", kind: "task", missionId: "m-same", missionRev: "1", mission: "혼합 미션" },
  { id: "t-arch", title: "보관 태스크", project: "가 프로젝트", kind: "task", missionId: "m-old", missionRev: "1", mission: "혼합 미션", missionArchived: true },
  { id: "t-anon", title: "이름 없는 미션 태스크", project: "가 프로젝트", kind: "task", missionId: "m-anon", missionRev: "1", mission: "" },
  { id: "t-else", title: "혼합 태스크 둘", project: "가 프로젝트", kind: "task", missionId: "m-other", missionRev: "1", mission: "다른 미션" },
  { id: "t-plain", title: "판 미션 없는 태스크", project: "가 프로젝트", kind: "task" }
];
const ML = { version: 1, updatedAt: NOW, items: {
  "c-only": { noteHref: N1, noteTitle: "강의 노트", noteDate: "2026-12-25", noteStatus: "added", words: [{ term: "강의말", meaning: "강의 뜻", date: "2026-12-25", status: "added" }] },
  "c-mix": { noteHref: N2, noteTitle: "혼합 강의 노트", noteDate: "2026-12-24", noteStatus: "added" },
  "t-mix": { words: [{ term: "혼합말", meaning: "태스크 뜻", date: "2026-12-25", status: "added" }] },
  "t-hide": { words: [{ term: "숨은말", meaning: "숨은 뜻", date: "2026-12-23", status: "added" }] },
  "t-same": { noteTitle: "남의 프로젝트 노트", noteStatus: "added", noteDate: "2026-12-25" },
  "t-arch": { noteTitle: "보관 미션 노트", noteStatus: "added", noteDate: "2026-12-25" },
  "t-anon": { noteTitle: "이름 없는 노트", noteStatus: "added", noteDate: "2026-12-25" },
  "t-else": { noteTitle: "다른 미션 노트", noteStatus: "added", noteDate: "2026-12-25" },
  "t-plain": { words: [{ term: "판밖말", status: "added", date: "2026-12-25" }] }
} };
const HUB = { "가 프로젝트": [{ name: "강의 미션", keys: [], course: "가상 강의 하나" }, { name: "혼합 미션", keys: ["혼합 태스크", "숨은 태스크", "혼합 태스크 둘", "판 미션 없는 태스크"] }, { name: "다른 미션", keys: [] }], "나 프로젝트": [{ name: "혼합 미션", keys: ["동명 태스크"] }] };
const HUBA = { "가 프로젝트": [{ name: "혼합 미션", keys: ["보관 태스크"] }] };
const tk = (s) => String(s || "").replace(/^T-/, "").replace(/\s+/g, " ").trim();
const mctx = (server) => ({ ready: true, server, soloLabel: "독립 일", projOf: (r) => (HUB[r] ? r : ""), missions: (n) => HUB[n] || [], arch: (n) => HUBA[n] || [], tkey: tk });
function mkMis(server, learn) {
  const B = O.norm({ version: 1, updatedAt: NOW, caps: server ? ["delegate", "itemPause", "missionPause"] : [], items: MB.map(x => Object.assign({ state: "ready", rev: "r1", updatedAt: NOW }, server ? x : Object.assign({}, x, { missionId: "", mission: "", missionArchived: false }))) }, "https://example.test/home/");
  const I = M.index(O.sort(B.items), mctx(server));
  const m = mkView("#work", learn || ML, null, { opsMisIdx: () => I, missionsOf: (n) => HUB[n] || [], archMissionsOf: (n) => HUBA[n] || [], projOf: (r) => (HUB[r] ? { name: r } : null) });
  m.S.ops = B;
  return { I, B, V: m.V, S: m.S };
}
const T = (key, proj) => ({ key, proj: proj || "가 프로젝트", raw: proj || "가 프로젝트" });
t("11 미션 소속 — 업무 판 자리 먼저: 강의만 있는 미션 · 혼합 미션의 강의 · 숨은 업무 · 동명(다른 프로젝트) · 보관 · 이름 없음 · 다른 미션에 둔 태스크", () => {
  const { I, B, V } = mkMis(true);
  const q = (name, extra) => P.misIds(I, Object.assign({ proj: "가 프로젝트", name, arch: false, projOf: (r) => (HUB[r] ? r : ""), itemOf: (id) => O.itemOf(B, id), dup: false, taskIds: [] }, extra || {}));
  eq(q("강의 미션"), ["c-only"], "강의만 있는 미션 — 판 강의 항목");
  eq(q("혼합 미션").sort(), ["c-mix", "t-hide", "t-mix"], "혼합 미션 — 강의도 · 허브 목록에서 숨은 태스크도(판 소속)");
  ok(q("혼합 미션").indexOf("t-same") < 0, "같은 이름 다른 프로젝트 미션 섞지 않음");
  eq(q("혼합 미션", { arch: true }), ["t-arch"], "보관 미션은 보관 쪽만");
  ok(q("혼합 미션").indexOf("t-arch") < 0, "보관 미션 항목은 같은 이름 진행 미션에 안 섞임");
  eq(q("이름 없는 미션"), [], "이름 없는 미션 꼴 이름으로 잇지 않음");
  eq(q(""), [], "이름 없음 — 짝짓기 없으면 빈");
  eq(q("혼합 미션", { taskIds: ["t-else", "t-plain"] }).filter(id => id === "t-else" || id === "t-plain"), ["t-plain"], "이름으로 찾은 태스크라도 판이 다른 미션에 둔 건 빼고, 판 미션 없는 건 보탬");
  eq(q("혼합 미션", { dup: true, taskIds: ["t-plain"] }), ["t-plain"], "허브에 같은 이름 미션 둘 — 판 자리로 잇지 않음");
  eq(q("혼합 미션", { proj: "나 프로젝트" }), ["t-same"], "다른 프로젝트는 그 프로젝트 것만");
  eq(P.misIds(null, { name: "혼합 미션", taskIds: ["x"] }), ["x"], "판 자리 모름 — 짝짓기만");
  /* 화면 함수 — 허브 미션 태스크 목록(숨은 업무 빠진 거른 목록이어도) */
  ok(/📒 <span class="num">2<\/span>/.test(V.learnMisPill("가 프로젝트", "강의 미션", false, [])), "강의만 있는 미션 머리 — 노트 1 + 낱말 1");
  ok(/📒 <span class="num">3<\/span>/.test(V.learnMisPill("가 프로젝트", "혼합 미션", false, [T("혼합 태스크")])), "혼합 미션 — 강의 노트 + 혼합말 + 숨은말(목록에 안 보이는 업무도 판 소속으로)");
  ok(/📒 <span class="num">4<\/span>/.test(V.learnMisPill("가 프로젝트", "혼합 미션", false, [T("혼합 태스크"), T("판 미션 없는 태스크"), T("혼합 태스크 둘")])), "판 미션 없는 허브 태스크는 보태고 판이 다른 미션에 둔 태스크는 뺌");
  const f = V.learnMisFoldFor("가 프로젝트", "강의 미션", false, []);
  ok(/학습 자료 자세히/.test(f) && /노트 1 · 낱말 1 · 넣음 2/.test(f) && /강의 노트/.test(f) && /강의 뜻/.test(f) && f.includes('href="' + N1 + '"') && !/class="fold open"/.test(f), "학습 자료 자세히 — 기본 접힘 · 머리 수 = 속 노트 · 낱말 · 본문 · 링크");
  ok(f.includes('href="#today/ops/c-only"'), "연결된 업무(강의)로 가는 링크");
  eq(V.learnMisFoldFor("가 프로젝트", "다른 미션", true, []), "", "자료 없으면 안 그림");
  /* 옛 판(서버 미션 칸 없음) — 허브 미션 · 강의 지도 링크로 정한 자리 */
  const old = mkMis(false);
  ok(/📒 <span class="num">2<\/span>/.test(old.V.learnMisPill("가 프로젝트", "강의 미션", false, [])), "옛 판도 강의 지도 링크로 강의만 있는 미션에");
  ok(old.V.learnMisIds("가 프로젝트", "혼합 미션", false, []).indexOf("t-hide") >= 0, "옛 판 — 허브 미션 태스크면 목록에서 숨어도");
});
t("12 모아보기 종류 고르기 — 전체 · 노트 · 낱말 칩(수 = 그려지는 자료) · 주소 · 전체로 복귀 · 날짜 · 상태 구분 유지 · 기간 바꿔도 종류 그대로", () => {
  const C = P.collect(O.learnNorm(DOC), BOARD_ITEMS);
  const all = P.typeCounts(C, "all", NOW); eq(all, { "": C.notes.length + C.words.length, note: C.notes.length, word: C.words.length }, "전체 기간 — 모두");
  const wk = P.typeCounts(C, "week", NOW), V = P.view(C, "week", NOW, "");
  eq(wk[""], P.shown(V).length, "칩 수 = 그려지는 자료 수"); eq(wk.note + wk.word, wk[""], "노트 + 낱말 = 전체");
  const VN = P.view(C, "week", NOW, "note");
  ok(VN.days.every(d => !d.words.length) && VN.existing.every(e => e.kind === "note") && VN.type === "note", "노트만 — 낱말 없음");
  eq(P.shown(VN).length, wk.note, "노트 칩 수 = 노트만 보기 수");
  eq(P.view(C, "week", NOW, "이상").type, "", "모르는 종류 → 전체");
  let m = mkView("#today/ops/learn/week/word", DOC, BOARD_ITEMS);
  ok(m.V.learnKind() === "week" && m.V.learnType() === "word", "주소 — 기간 · 종류");
  let h = m.V.viewOpsLearn();
  ok(new RegExp('href="#today/ops/learn/week/word" aria-current="true">🔤 낱말 <span class="num">' + wk.word + "</span>").test(h) && new RegExp('href="#today/ops/learn/week">전체 <span class="num">' + wk[""] + "</span>").test(h), "종류 칩 — 수 · 지금 칸");
  ok(!/📒 학습 노트/.test(h) && /🔤 낱말/.test(h) && /12\/21 \(월\) ~ 12\/27 \(일\) · 낱말만/.test(h) && /href="#today\/ops\/learn\/week">전체로/.test(h), "낱말만 · 전체로 복귀");
  ok(/href="#today\/ops\/learn\/today\/word"/.test(h) && /href="#today\/ops\/learn\/all\/word"/.test(h), "기간 칩은 종류 그대로");
  ok(/12\/25 \(금\) · 오늘/.test(h) && />넣음</.test(h), "날짜 · 상태 구분 그대로");
  h = mkView("#today/ops/learn/all/note", DOC, BOARD_ITEMS).V.viewOpsLearn();
  ok(/🗂 기존 자료/.test(h) && !/🔤 낱말 <span class="num">\d+<\/span> <span class="small muted">누르면/.test(h), "전체 · 노트만 — 기존 칸도 노트만");
  h = mkView("#today/ops/learn/today/note", { version: 1, items: { x: { words: [{ term: "가", status: "added", date: "2026-12-25" }] } } }, []).V.viewOpsLearn();
  ok(/오늘 넣은 노트가 아직 없어요/.test(h), "종류 빈 칸 — 그 종류 말로");
  h = mkView("#today/ops/learn/today/word", { version: 1, items: { x: { noteTitle: "가", noteStatus: "added", noteDate: "2026-12-25" } } }, []).V.viewOpsLearn();
  ok(/오늘 넣은 낱말이 아직 없어요/.test(h), "낱말 — 조사");
});
t("13 연결 업무 3개 초과 — 「외 n」 대신 나머지를 펼쳐 봄(기본 접힘)", () => {
  const items = {}, board = [];
  for (let i = 0; i < 6; i++) { items["w" + i] = { words: [{ term: "공통말", meaning: "뜻", status: "added", date: "2026-12-25" }] }; board.push({ id: "w" + i, title: "가상 일 " + i, project: "", kind: "task" }); }
  const h = mkView("#today/ops/learn/today", { version: 1, items }, board).V.viewOpsLearn();
  ok(!/외 \d/.test(h) && /연결된 업무 6개/.test(h) && /연결 업무 3개 더/.test(h), "앞 3개 · 나머지 3개 펼치기");
  ok(["w0", "w1", "w2", "w3", "w4", "w5"].every(id => h.includes('href="#today/ops/' + id + '"')), "여섯 일 모두 링크(나머지는 접힌 칸 속)");
  ok(/data-k="lrnL:v:w:공통말"/.test(h) && !/class="fold open" data-k="lrnL/.test(h), "접힌 칸 열쇠 · 기본 접힘");
  const d = mkView("#today/ops/w0", { version: 1, items }, board).V.opsLearnHtml({ id: "w0" });
  ok(/같은 자료가 붙은 다른 일 5개/.test(d) && /연결 업무 2개 더/.test(d), "자세히 — 지금 일 빼고 5개 중 3개 + 2개 더");
});
t("14 폰 찾기 줄 📒 단추 · 판 있을 때만 머리 줄 폰 숨김 표지", () => {
  const m = mkView("#today/ops", DOC, BOARD_ITEMS);
  const b = m.V.learnGoBtn();
  ok(/class="btn ops-btn lrn-gob" href="#today\/ops\/learn\/today"/.test(b) && /오늘 넣음 2 · 이번 주 4/.test(b) && /<span class="num">2<\/span>/.test(b), "단추 — 오늘 수 · 풀이");
  ok(/lrn-go lrn-go-ph/.test(m.V.learnGoHtml()), "판 있음 — 폰은 머리 줄 숨김");
  ok(!/lrn-go-ph/.test(mkView("#today/ops", DOC, null).V.learnGoHtml()), "판 없음 — 머리 줄 그대로(찾기 줄이 없음)");
});

console.log("\n" + pass + "/" + (pass + fail) + " 통과");
process.exit(fail ? 1 : 0);
