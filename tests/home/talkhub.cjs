#!/usr/bin/env node
/* 💬 업무 대화 계산 시험 (src/talk-hub.js · src/work-kinds.json) — 브라우저 없이. 돌리기: node tests/home/talkhub.cjs */
const assert = require("node:assert/strict");
const H = require("../../src/talk-hub.js");
let n = 0, bad = 0;
function t(name, f) { n++; try { f(); console.log("✓ " + name); } catch (e) { bad++; console.log("✗ " + name + "\n  " + e.message); } }

const BR = "가브랜드";   /* 꾸민 브랜드 — 같은 브랜드 이름이 붙은 세 일 */
const rows = [
  { key: "a", title: BR + " 3편 대본 쓰기", proj: "콘텐츠 채널 운영", group: "콘텐츠 채널 운영", st: "doing", ops: [] },
  { key: "b", title: BR + " 문의·계약 기록표 만들기", proj: "광고 3채널 실습", group: "광고 3채널 실습", st: "todo", ops: [{ id: "o1", lane: "decide", state: "review" }] },
  { key: "c", title: BR + " 실제 문의 한 건의 요구와 견적 조건 기록하기", proj: "고객 응대 체계", group: "고객 응대 체계", st: "hold", ops: [] },
  { key: "d", title: "광고 소재 영상 편집", proj: "광고 3채널 실습", group: "광고 3채널 실습", st: "todo", direct: true, ops: [] },
  { key: "e", title: "끝난 일 하나", proj: "", group: "단독 태스크", st: "done", ops: [{ id: "o2", lane: "decide" }] },
  { key: "f", title: "보관 허브의 열린 일", proj: "옛 허브", group: "옛 허브", arch: true, st: "todo", ops: [] },
  { key: "g", title: "업무판에만 있는 강의 칸", proj: "", group: "업무판에만 있는 일", st: "todo", src: "ops", ops: [{ id: "o3", lane: "do" }] },
  { key: "h", title: "Partner 미팅 정리", proj: "", group: "단독 태스크", st: "todo", ops: [] }
];

t("세 동명 일은 서로 다른 전문방 · 다른 줄 (이름이 비슷해도 잇지 않음)", () => {
  assert.equal(H.kindOf(rows[0]).id, "script");
  assert.equal(H.kindOf(rows[1]).id, "plan");
  assert.equal(H.kindOf(rows[2]).id, "sales");
  assert.equal(H.sameWork(rows[1], rows[2]), false);
  assert.equal(H.sameWork(rows[0], { title: BR + "  3편 대본 쓰기", proj: "콘텐츠 채널 운영" }), true);
  assert.equal(H.sameWork(rows[0], { title: BR + " 3편 대본 쓰기", proj: "다른 프로젝트" }), false);
});
t("한글 조합(NFD)이 달라도 같은 열쇠", () => {
  assert.equal(H.key("대본 쓰기".normalize("NFD")), H.key("대본 쓰기"));
});
t("영문 낱말은 경계로 — Partner 가 강의(Part)로 가지 않음", () => {
  assert.notEqual(H.kindOf(rows[7]).id, "practice");
  assert.equal(H.kindOf({ title: "Part 3 실습" }).id, "practice");
});
t("같은 일이 두 방에 걸리면 주 방 + 다른 방에 같은 줄(대화는 하나)", () => {
  const k = H.kindOf(rows[3]);
  assert.equal(k.id, "ads"); /* 더 길게 맞은 말(광고 소재)이 주 방 */
  assert.ok(k.also.includes("shoot"));
  const B = H.build(rows);
  const P = B.projects.find(p => p.name === "광고 3채널 실습");
  const ed = P.kinds.find(K => K.id === "shoot");
  assert.ok(ed.also.some(r => r.key === "d"));
  assert.ok(!ed.rows.some(r => r.key === "d"));
});
t("숨은 일 없음 — 끝 · 보류 · 보관 · 단독 · 업무판에만 모두 한 번씩", () => {
  const B = H.build(rows);
  assert.equal(B.total, rows.length);
  const seen = [];
  B.projects.forEach(P => P.kinds.forEach(K => K.rows.forEach(r => seen.push(r.key))));
  assert.deepEqual(seen.sort(), rows.map(r => r.key).sort());
  assert.equal(B.projects[B.projects.length - 1].arch, true); /* 보관 허브는 맨 뒤 */
});
t("상태 — 내 확인 › 직접 › 진행 › 다음 › 보류 › 끝, 끝난 일은 내 확인으로 안 올림", () => {
  assert.equal(H.stateOf(rows[1]).main, "mine");
  assert.equal(H.stateOf(rows[3]).main, "direct");
  assert.equal(H.stateOf(rows[0]).main, "doing");
  assert.equal(H.stateOf(rows[2]).main, "hold");
  assert.equal(H.stateOf(rows[4]).main, "done");
  assert.equal(H.stateOf(rows[4]).mine, 0);
  assert.equal(H.stateOf(rows[6]).main, "direct");
});
t("거르기 칩 수 = 눌렀을 때 보이는 수", () => {
  const B = H.build(rows), c = H.counts(B, "");
  ["all", "mine", "direct", "doing", "todo", "hold", "done"].forEach(f => assert.equal(c[f], H.view(B, f, "").n, f));
  assert.equal(c.all, rows.length);
});
t("찾기 — 낱말 모두 · 전문방 이름 · 조합 차이", () => {
  const B = H.build(rows);
  assert.equal(H.view(B, "all", BR + " 문의").n, 2);
  assert.equal(H.view(B, "all", "고객 응대").n, 1);
  assert.equal(H.view(B, "all", "대본".normalize("NFD")).n, 1);
  assert.equal(H.view(B, "all", "없는말").n, 0);
});
t("맥락 줄 — 자리 · 상태 · 스킬 · 팀 지침 · 검수(보기는 승인 아님) · 같은 일 번호", () => {
  const L = H.ctxLines(Object.assign({}, rows[0], { kindId: "script", review: { label: "콘텐츠 기획 대본", href: "../content/" } })).join("\n");
  assert.match(L, /콘텐츠 채널 운영 > 대본 · 기획 > /);
  assert.match(L, /content-production/);
  assert.match(L, /부서\/마케팅팀\/TEAM\.md/);
  assert.match(L, /보기는 승인이 아님/);
  assert.match(L, /같은 일 번호: wk-[0-9a-f]{8}/);
  assert.equal(H.handKey(rows[0]), H.handKey({ title: BR + "  3편 대본 쓰기".normalize("NFD"), proj: "콘텐츠 채널 운영" }));
  assert.notEqual(H.handKey(rows[1]), H.handKey(rows[2]));
});
t("/log 제안 — 만들지 않는다는 말 · 근거 · 기존 기록 보존", () => {
  const s = H.logDraft({ text: "문의 답장 틀 만들기", proj: "광고 3채널 실습", kindLabel: "영업 · 고객 응대", from: "광고 실습 C3 대화 12/28" });
  assert.match(s, /^\/log/);
  assert.match(s, /만들거나 완료로 적지 말아/);
  assert.match(s, /근거: 광고 실습 C3/);
  assert.match(H.logDraft({ text: "매주 점검", way: true }), /반복할 업무 방식 후보/);
});
t("분류표 — 차례에 있는 종류마다 이름 · 팀 지침, 프로젝트 이름 없음", () => {
  const T = H.table();
  T.order.forEach(id => { assert.ok(T.kinds[id], id); assert.ok(T.kinds[id].label, id); assert.ok(T.kinds[id].team, id); });
  /* 실제 프로젝트 · 브랜드 이름은 공개 저장소에 적지 않는다 — 맥에서 돌릴 때 PRIVATE_NAMES(쉼표로 나눔)를 주면 그 이름들이 분류표에 없는지도 본다 */
  const raw = JSON.stringify(H.table());
  String(process.env.PRIVATE_NAMES || "").split(",").map(x => x.trim()).filter(Boolean).forEach(n => assert.ok(raw.indexOf(n) < 0, "분류표에 비공개 이름"));
  assert.ok(!/\d{2,4}-\d{3,4}-\d{4}|@[a-z0-9-]+\.[a-z]/i.test(raw), "분류표에 연락처");
});
t("보류 · 끝 — 업무판 결정 · 직접 칸이 남아도 내 확인 · 직접 거르기에 안 나옴(다시 여는 것처럼 보이지 않게)", () => {
  const hold = { title: "멈춘 일", proj: "가", st: "hold", direct: true, ops: [{ id: "x1", lane: "decide" }, { id: "x2", lane: "do" }] };
  const done = { title: "끝낸 일", proj: "가", st: "done", direct: true, ops: [{ id: "x3", lane: "decide" }] };
  [hold, done].forEach(r => { const s = H.stateOf(r); assert.equal(s.mine, 0); assert.equal(s.direct, false); assert.ok(!H.pass(r, "mine") && !H.pass(r, "direct"), r.title); });
  assert.ok(H.pass(hold, "hold") && H.pass(done, "done"));
  const B = H.build([hold, done]), c = H.counts(B, "");
  assert.equal(c.mine, 0); assert.equal(c.direct, 0); assert.equal(c.hold, 1); assert.equal(c.done, 1);
});
t("진행 중 + 직접 몫 — 「진행」 · 「직접 할 일」 두 거르기에서 다 찾힘 · 진행 중 + 내 확인도 「진행」에서", () => {
  const a = { title: "직접 하는 진행 일", proj: "가", st: "doing", direct: true, ops: [] }, b = { title: "결정 기다리는 진행 일", proj: "가", st: "doing", ops: [{ id: "y", lane: "decide" }] };
  assert.equal(H.stateOf(a).main, "direct"); assert.ok(H.pass(a, "direct") && H.pass(a, "doing") && !H.pass(a, "todo"));
  assert.equal(H.stateOf(b).main, "mine"); assert.ok(H.pass(b, "mine") && H.pass(b, "doing"));
  const c = H.counts(H.build([a, b]), ""); assert.equal(c.doing, 2); assert.equal(c.direct, 1); assert.equal(c.mine, 1);
});
t("/log 제안 — 설계 줄 · 반복 방식은 기존 스킬에 붙이라는 말", () => {
  const s = H.logDraft({ text: "문의가 들어올 때마다 계약 결과를 남기자", way: true, plan: ["언제 시작 · 입력: 문의가 들어올 때", "기존 스킬 대조: email-ops"] });
  assert.match(s, /반복 설계\(정하고 나서 실행\):\n  · 언제 시작 · 입력: 문의가 들어올 때\n  · 기존 스킬 대조: email-ops/);
  assert.match(s, /기존 스킬 · 카드 · 지침이 있으면 새로 만들지 말고/);
  assert.match(H.logDraft({ text: "표 한 장", plan: ["결과물 · 완료 기준: 표"] }), /할 일 정하기:/);
});
t("분류표 — 사람 이름 없음 · 듀엣은 손으로 적용(자동 연동 아님) · 방 15개", () => {
  const raw = require("node:fs").readFileSync(require("node:path").join(__dirname, "../../src/work-kinds.json"), "utf8"), T = JSON.parse(raw);
  String(process.env.PRIVATE_NAMES || "").split(",").map(x => x.trim()).filter(Boolean).forEach(n => assert.ok(raw.indexOf(n) < 0, "분류표에 비공개 이름"));   /* 실제 이름은 공개 저장소에 적지 않는다 — 맥에서 PRIVATE_NAMES 로 */
  assert.match(T.duet.how, /자동 연동이 아니다/);
  assert.equal(T.duet.rooms.reduce((n, r) => n + (/두 브랜드/.test(r.per) ? 2 : 1), 0), 15);
  T.duet.rooms.forEach(r => assert.ok(T.kinds[r.kind], r.room));
});
/* 2026-12-29 정정(스킬을 갖춘 전문방 단위 먼저) — 전문방 먼저 · 승인 · 막힘 · 열린 일 · 범위 줄 */
const wkRows = rows.map(r => Object.assign({}, r, { wk: H.handKey(r) }));
t("전문방 묶음 — 분류표 순서 전부(빈 방 포함) · 방 안은 프로젝트 › 태스크 · 수는 거른 뒤 / 전체", () => {
  const B = H.build(wkRows), V = H.view(B, "open", ""), R = H.rooms(V, B), T = H.table();
  assert.deepEqual(R.map(k => k.id), T.order);
  const sc = R.find(k => k.id === "script"); assert.equal(sc.n, 1); assert.equal(sc.projects[0].name, "콘텐츠 채널 운영");
  for (const id of ["subtitle", "voice", "shorts"]) { const k = R.find(x => x.id === id); assert.equal(k.n, 0, id); assert.ok(k.skills.length && k.in && k.out && k.how, id + " 흐름"); }
  const sales = R.find(k => k.id === "sales"); assert.equal(sales.n, 0, "보류는 열린 일에서 빠짐"); assert.equal(sales.all, 1, "전체 수엔 있음");
});
t("열린 일(open) 거르기 · 일 번호(wk-)로 찾기", () => {
  const B = H.build(wkRows), c = H.counts(B, "");
  assert.equal(c.open, wkRows.filter(r => r.st !== "hold" && r.st !== "done").length);
  const V = H.view(B, "open", ""), titles = []; V.projects.forEach(P => P.kinds.forEach(K => K.rows.forEach(r => titles.push(r.title))));
  assert.ok(!titles.some(x => /끝난 일|견적 조건/.test(x)), "보류 · 끝이 열린 일에");
  const w = H.handKey(rows[3]), F = H.view(B, "all", w), got = []; F.projects.forEach(P => P.kinds.forEach(K => K.rows.forEach(r => got.push(r.title))));
  assert.deepEqual([...new Set(got)], ["광고 소재 영상 편집"]);
});
t("✋ 승인 · 막힘 — 보류 · 끝 뺌 · 결재(decide)는 승인 · error/blocked 는 막힘 · 승인 있는 줄 먼저 · 찾기", () => {
  const more = wkRows.concat([
    { key: "i", title: "막힌 일", proj: "", group: "단독 태스크", st: "todo", ops: [{ id: "o4", lane: "do", state: "blocked" }] },
    { key: "j", title: "보류인데 막힘", proj: "", group: "단독 태스크", st: "hold", ops: [{ id: "o5", lane: "decide", state: "error" }] }]).map(r => Object.assign({}, r, { wk: H.handKey(r) }));
  const L = H.inbox(H.build(more), "");
  assert.deepEqual(L.map(x => x.r.title), [BR + " 문의·계약 기록표 만들기", "막힌 일"]);
  assert.equal(L[0].ok.length, 1); assert.equal(L[1].block.length, 1); assert.equal(L[1].ok.length, 0);
  assert.deepEqual(H.inbox(H.build(more), "막힌").map(x => x.r.title), ["막힌 일"]);
});
t("보내는 맥락 — 전문방 흐름(입력 → 스킬 → 결과 → 검수) · 이번 일 범위(한 건으로 전체 규칙 안 바꿈)", () => {
  const L = H.ctxLines(Object.assign({}, rows[0], { state: H.stateOf(rows[0]) })).join("\n");
  assert.match(L, /전문방 흐름: 입력 재료 .+ → 스킬 .+ → 결과 .+ → 사람이 검수: /);
  assert.match(L, /이번 일 범위: 이 태스크 「가브랜드 3편 대본 쓰기」 하나 — 같은 방의 다른 일 · 전문방 규칙 전체 · 스킬 자체는 이 대화로 바꾸지 않는다/);
  assert.match(L, /한 건으로 전체 규칙을 바꾸지 않음/);
  assert.match(H.logDraft({ text: "자막 하나", kindLabel: "자막", skills: ["subtitle-review"] }), /쓸 스킬: subtitle-review \(같은 일을 하는 스킬이 이미 있으면 새로 만들지 않아요\)[\s\S]*상위 절차[\s\S]*새 자동화/);
});
t("쇼츠 · 촬영 · 음성 — 쇼츠는 따로 방 · 촬영은 쇼츠 말을 안 가져감 · 음성은 소리 검수만(복제 · 자동 생성 없음)", () => {
  const T = H.table();
  assert.deepEqual(T.kinds.shorts.skills, ["shorts-draft", "content-check"]);
  assert.equal(H.kindOf({ title: "신제품 쇼츠 세로 영상 초안" }).id, "shorts");
  assert.equal(H.kindOf({ title: "릴스 9:16 초안 뽑기" }).id, "shorts");
  assert.equal(H.kindOf({ title: "현장 촬영 원본 편집" }).id, "shoot");
  assert.ok(!T.kinds.shoot.match.some(w => /쇼츠|릴스/.test(w)), "촬영 낱말에 쇼츠");
  assert.deepEqual(T.kinds.voice.skills, ["video-editing", "mixer"]);
  assert.match(T.kinds.voice.gate, /음성 복제 · 새 음성 자동 생성은 하지 않는다/);
  assert.ok(!T.kinds.voice.match.some(w => /TTS|복제|클론/i.test(w)), "음성 낱말에 생성");
  assert.ok(H.isKind("subtitle") && H.isKind("shorts") && !H.isKind("zzz") && !H.isKind("__proto__"));
});
/* ---------- 프로젝트가 맨 위 (2026-12-29 정정) ---------- */
t("프로젝트 묶음 — 정본 차례 그대로 · 일이 없는 프로젝트도 · 단독 · 미분류는 뒤 · 상태(열림 · 보류 · 끝 · 빈)", () => {
  const B = H.build(rows), V = H.view(B, "open", "");
  const names = [{ name: "고객 응대 체계" }, { name: "광고 3채널 실습" }, { name: "빈 꾸민 프로젝트" }, { name: "콘텐츠 채널 운영" }, { name: "옛 허브", arch: true }];
  const L = H.projects(V, B, names, n => n === "단독 태스크");
  assert.deepEqual(L.map(x => x.name), ["고객 응대 체계", "광고 3채널 실습", "빈 꾸민 프로젝트", "콘텐츠 채널 운영", "옛 허브", "단독 태스크", "업무판에만 있는 일"]);
  const by = Object.fromEntries(L.map(x => [x.name, x]));
  assert.equal(by["고객 응대 체계"].state, "hold"); assert.equal(by["고객 응대 체계"].kinds.length, 0, "열린 일만 거르면 보류 프로젝트는 보일 줄 없음(목록 아래 링크로)");
  assert.equal(by["빈 꾸민 프로젝트"].state, "empty"); assert.equal(by["광고 3채널 실습"].state, "open"); assert.equal(by["광고 3채널 실습"].open, 2);
  assert.ok(by["옛 허브"].arch); assert.ok(by["단독 태스크"].solo && !by["단독 태스크"].misc); assert.ok(by["업무판에만 있는 일"].misc);
  const ks = by["광고 3채널 실습"].kinds;
  assert.deepEqual(ks.filter(k => k.rows.length).map(k => k.id).sort(), [H.kindOf(rows[1]).id, H.kindOf(rows[3]).id].sort(), "주 방");
  assert.ok(ks.filter(k => !k.rows.length).every(k => k.also.length), "겹친 방은 ↪ 줄만");
});
t("프로젝트 묶음 — NFC 같은 이름만 한 프로젝트 · 비슷한 이름 · 같은 제목 다른 프로젝트는 안 섞임", () => {
  const R2 = rows.concat([{ key: "x", title: BR + " 3편 대본 쓰기", proj: "콘텐츠 채널 운영 2", group: "콘텐츠 채널 운영 2", st: "todo", ops: [] }]);
  const B = H.build(R2), V = H.view(B, "all", "");
  const L = H.projects(V, B, [{ name: "콘텐츠 채널 운영".normalize("NFD") }, { name: "콘텐츠 채널 운영 2" }]);
  const a = L.find(x => H.nfc(x.name) === "콘텐츠 채널 운영"), b = L.find(x => x.name === "콘텐츠 채널 운영 2");
  assert.equal(L.filter(x => H.nfc(x.name) === "콘텐츠 채널 운영").length, 1, "NFD 이름은 같은 프로젝트 하나");
  const keys = P => P.kinds.flatMap(k => k.rows.map(r => r.key));
  assert.deepEqual(keys(a), ["a"]); assert.deepEqual(keys(b), ["x"]);
  assert.notEqual(H.handKey(rows[0]), H.handKey(R2[R2.length - 1]), "같은 제목 · 다른 프로젝트는 다른 일 번호");
});
console.log((bad ? "✗ " : "✓ ") + (n - bad) + "/" + n);
process.exit(bad ? 1 : 0);
