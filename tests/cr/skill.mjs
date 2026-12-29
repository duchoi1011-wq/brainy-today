/* 업무스킬 대화(src/course-skill.js) — 브라우저 없이 node. 가짜 자료만(실명 · 브랜드 · 번호 없음). 실행: node tests/cr/skill.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const src = readFileSync(new URL("../../src/course-skill.js", import.meta.url), "utf8");
/* WT.hid 는 work-talk.js 와 같은 FNV 해시 */
const hid = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
const ctx = vm.createContext({ WT: { hid }, console }); ctx.window = ctx;
vm.runInContext(src + ";window.CRSK=CRSK;", ctx);
const K = ctx.CRSK;
const cA = { id: "lec-a", name: "가상 강의 A" }, cB = { id: "lec-b", name: "가상 강의 B" };
const x1 = { key: "p1", title: "가상 칸 1" }, x2 = { key: "p2", title: "가상 칸 2" };
let n = 0; const ok = (f, m) => { f(); n++; };
// 1 키 — 칸 하나에 업무 키 하나 · 강의 · 칸이 다르면 다르다 · 목적 · 방 인자는 키를 안 바꾼다 · 빈 값이면 null · 원래 칸 대화(<강의>-c<칸>)와 다르다
ok(() => { const k = K.key(cA, x1); assert.equal(k, "lec-a-wk-p1-job");
  assert.notEqual(K.key(cB, x1), k); assert.notEqual(K.key(cA, x2), k); assert.equal(K.key(cA, x1, "check"), k);
  assert.equal(K.key(cA, x1, "../evil"), k); assert.equal(K.key({}, x1), null); assert.notEqual(k, "lec-a-c" + hid("p1"));
  assert.equal(K.oldKey(cA, x1, "check"), "lec-a-wk-p1-check"); assert.equal(K.oldKey(cA, x1, "../evil"), null);
  /* 새 키 · 예전 방 키가 다른 칸과 겹치지 않는다 — 칸 「p1-skill」의 새 키 ≠ 칸 「p1」의 예전 skill 방 · 「wk」 마디 섞인 id */
  assert.ok(!K.isWk(K.key(cA, { key: "p1-skill" }), cA, x1)); assert.ok(!K.isWk(K.oldKey(cA, x1, "skill"), cA, { key: "p1-skill" }));
  assert.notEqual(K.key({ id: "a-wk-b" }, { key: "c" }), K.key({ id: "a" }, { key: "b-wk-c" }));
  assert.ok(!/-wk-.*-wk-/.test(K.key({ id: "a-wk-b" }, { key: "wk" }))); });
// 2 한글 · 긴 id 가 잘림 · 제거로 겹치지 않는다
ok(() => { const a = K.key({ id: "강의가" }, { key: "1-1 칸" }), b = K.key({ id: "강의나" }, { key: "1-1 칸" }), c2 = K.key({ id: "강의가" }, { key: "1-1 칸 둘" });
  assert.match(a, /^[a-z0-9-]+$/); assert.notEqual(a, b); assert.notEqual(a, c2);
  const L = "x".repeat(41); assert.notEqual(K.key({ id: L + "a" }, x1), K.key({ id: L + "b" }, x1));
  assert.notEqual(K.key({ id: "Lec-A" }, x1), K.key({ id: "lec-a" }, x1)); });
// 3 어디인지 한 줄 — 프로젝트 · 강의 · 과 · 칸 · 현재 담당
ok(() => { const w = K.where(cA, x1, "가상 과 2", K.oldKey(cA, x1, "check"));
  for (const s of ["프로젝트 「강의 실습 · 가상 강의 A」", "강의 「가상 강의 A」", "과 「가상 과 2」", "칸 「가상 칸 1」", "목적 「결과 검수」"]) assert.ok(w.includes(s), s); });
// 4 발화 나누기 — 반복 · 이번만 · 취소 · 부정 · 인용 · 명령, 내 말만
const T = [{ role: "user", content: "매번 표로 정리해 줘" }, { role: "assistant", content: "매번 할게요" }, { role: "user", content: "이번만 짧게" },
  { role: "user", content: "앞으로도 표 기본으로" }, { role: "user", content: "「매번 보고서 써」라고 책에 있었어" }, { role: "user", content: "그건 하지 마" },
  { role: "user", content: "요약 만들어 줘" }, { role: "user", content: "음" }];
ok(() => { const s = K.sortTurns(T);
  assert.deepEqual([s.rep.length, s.once.length, s.cancel.length, s.neg.length, s.quote.length, s.cmd.length, s.weak.length], [2, 1, 0, 1, 1, 1, 1]); });
ok(() => { const s = K.sortTurns(T.concat([{ role: "user", content: "방금 거 취소" }])); assert.equal(s.rep.length, 1); assert.equal(s.cancel.length, 1); });
ok(() => { const s = K.sortTurns([{ role: "user", content: "요약 정리해 줘" }, { role: "user", content: "요약 정리해 줘" }]); assert.equal(s.rep.length, 2); assert.equal(s.cmd.length, 0); });
// 5 후보 — 반복 2 → 보완, 1 → 보완, 0 → 없음(이번만 · 취소 이유)
ok(() => { assert.equal(JSON.stringify(K.propose(K.sortTurns(T)).map(o => o.kind)), JSON.stringify(["fix"]));
  assert.equal(JSON.stringify(K.propose({ rep: ["a"], once: [], cancel: [], neg: [] }).map(o => o.kind)), JSON.stringify(["fix"]));
  assert.match(K.propose({ rep: [], once: ["이번만"], cancel: [], neg: [] })[0].why, /이번만/);
  assert.match(K.propose({ rep: [], once: [], cancel: ["취소"], neg: [] })[0].why, /취소/); });
ok(() => { for (const [content,k] of [["이번만 수정","wait"],["새 업무스킬 만들어","new"],["취소","wait"]]) assert.equal(K.propose(K.sortTurns([...T, {role:"user",content}]))[0].kind,k); });
ok(() => assert.equal(K.sortTurns([{role:"user",content:"계속 해줘"}]).rep.length,0));
ok(() => { const x = {key: "abcdefghijklmno-가-a"}; assert.match(K.oldKey(cA, x, "check"), /abcdefghijklmno--h/); });
// 6 기본 대화 고르기 — 새 키 먼저 · 없고 예전 방이 단 하나면 그 방 · 여럿이면 새 키(예전 방은 따로 열기) · 다른 강의/칸 것은 안 고름
const OTHER = ["lec-b-wk-p1-skill", "lec-a-wk-p2-skill", "lec-a-wk-p2-job", "lec-b-wk-p1-job", "lec-a-wk-p1-x-skill"];
ok(() => { const pk = k => ({ ...K.pick(cA, x1, k) });
  assert.deepEqual(pk(OTHER.concat(["lec-a-wk-p1-check"])), { id: "lec-a-wk-p1-check", exists: true });
  assert.deepEqual(pk(OTHER.concat(["lec-a-wk-p1-check", "lec-a-wk-p1-plan"])), { id: "lec-a-wk-p1-job", exists: true });
  assert.deepEqual(pk(OTHER.concat(["lec-a-wk-p1-check", "lec-a-wk-p1-job"])), { id: "lec-a-wk-p1-job", exists: true });
  assert.deepEqual(pk(OTHER), { id: "lec-a-wk-p1-job", exists: false }); });
// 6-2 다른 업무 대화 통로 — 이 칸 기본 대화 + 예전 방만, 지금 대화 빼고 · 다른 강의/칸 것은 절대 안 섞임
ok(() => { const known = OTHER.concat(["lec-a-wk-p1-check", "lec-a-wk-p1-plan"]);
  assert.deepEqual([...K.others(cA, x1, known, "lec-a-wk-p1-job")], ["lec-a-wk-p1-plan", "lec-a-wk-p1-check"]);
  assert.deepEqual([...K.others(cA, x1, known, "lec-a-wk-p1-plan")], ["lec-a-wk-p1-job", "lec-a-wk-p1-check"]);
  assert.deepEqual([...K.others(cA, x1, OTHER.concat(["lec-a-wk-p1-check"]), "lec-a-wk-p1-check")], []);   // 단 하나면 그게 기본 — 새 갈래 안 만듦
  assert.equal(K.label("lec-a-wk-p1-plan"), "지난 「설계」 대화"); assert.equal(K.label("lec-a-wk-p1-job"), "기본 업무 대화"); });
// 6-3 목적 바꾸기 — 키 · 목표 그대로, 목적만 바뀐다 · 모르는 목적은 무시 · 예전 방은 그 방에 맞는 목적으로 시작
ok(() => { const id = K.key(cA, x2); K.setGoal(id, "가상 목표 둘");
  assert.equal(K.aimOf(id), "review"); assert.equal(K.setAim(id, "improve"), "improve"); assert.equal(K.aimOf(id), "improve");
  assert.equal(K.setAim(id, "approve"), "improve"); assert.equal(K.goalOf(id), "가상 목표 둘"); assert.equal(K.key(cA, x2), id);
  assert.equal(K.aimOf(K.oldKey(cA, x2, "check")), "review"); assert.equal(K.aimOf(K.oldKey(cA, x2, "skill")), "improve"); assert.equal(K.aimOf(K.oldKey(cA, x2, "plan")), "plan");
  const o = { c: cA, x: x2, part: "가상 과", id, turns: T, crit: ["요구 하나"] };
  assert.match(K.rule(o), /목적: 스킬 개선/); K.setAim(id, "review"); const r = K.rule(o);
  assert.match(r, /목적: 결과 검수/); assert.match(r, /목표: 가상 목표 둘/); assert.match(r, /목적 「결과 검수」/);
  /* 승인 · 체크 불가는 목적과 상관없이 늘 */
  for (const a of ["review", "improve", "plan"]) { K.setAim(id, a); const ra = K.rule(o);
    assert.match(ra, /승인 · 요구 체크 · 칸 끝 · 결정은 원래 칸 화면에서만/); assert.match(ra, /저장 · 승인 · 자동 공유 없음/); assert.ok(!/data-tog|data-ok|data-approve/.test(K.box(o) + K.bar(true, id, []))); } });
// 7 맥락 상자 · 규칙 — 같은 맥락(목표 · 왜 추천 · 검수 기준), 이스케이프, 체크 없음
ok(() => { const id = K.key(cA, x1); K.setGoal(id, "가상 목표 <b>");
  const o = { c: cA, x: x1, part: "가상 과", id, turns: T, crit: ["요구 하나", "확인 · 질문 하나"] };
  const h = K.box(o), r = K.rule(o);
  assert.ok(h.includes("&lt;b&gt;") && !h.includes("<b>가상")); assert.match(h, /검수 기준/); assert.match(h, /요구 하나/); assert.match(h, /기존 스킬 보완 후보/); assert.ok(!/data-tog/.test(h));
  for (const s of ["프로젝트 「강의 실습 · 가상 강의 A」", "목적 「결과 검수」", "목적: 결과 검수 —", "목표: 가상 목표 <b>", "왜 추천: 기존 스킬 보완 후보", "검수 기준(원래 칸의 교안 요구 · 확인): 요구 하나 / 확인 · 질문 하나", "반복 2 · 이번만 1"]) assert.ok(r.includes(s), s);
  assert.match(r, /원래 칸 화면에서만/); assert.match(r, /저장 · 승인 · 자동 공유 없음/); });
// 8 띠 — 닫힘 단추 하나 · 열림은 목적 셋 + 돌아가기(방 키 바꾸기 단추 없음) · 다른 업무 대화는 있을 때만 접어서
ok(() => { assert.match(K.bar(false), /data-crsk="open"/); const b = K.bar(true, "lec-a-wk-p1-check");
  assert.match(b, /data-aim="review" aria-pressed="true"/); assert.match(b, /원래 실습/); assert.ok(!/data-room|crsk-old/.test(b));
  const b2 = K.bar(true, "lec-a-wk-p1-job", ["lec-a-wk-p1-job", "lec-a-wk-p1-plan"]);
  assert.match(b2, /<details class="crsk-old"><summary>다른 업무 대화 1<\/summary>/); assert.match(b2, /data-crsk="old" data-id="lec-a-wk-p1-plan"/); });
// 9 CSS — 폰 넘침 방지
ok(() => { const css = readFileSync(new URL("../../src/course-flow.css", import.meta.url), "utf8");
  assert.match(css, /\.crsk\{[^}]*min-width:0[^}]*max-width:100%/); assert.match(css, /min-height:44px/); assert.match(css, /\.crsk-old summary\{min-height:44px/); });
console.log("cr/skill ok — " + n);
