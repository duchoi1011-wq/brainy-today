#!/usr/bin/env node
/* 🗂 부서별 조직도 계산 시험 (src/org-dept.js) — 꾸민 이름만. 돌리기: node tests/home/orgdept.cjs */
const assert = require("assert"), D = require("../../src/org-dept.js"), HUB = require("../../src/talk-hub.js"), KINDS = require("../../src/work-kinds.json");
const groups = {rules: [
  {hubs:["기획"],any:["사과","홍옥"],to:"a/x",multiTo:"a/common"},
  {hubs:["기획"],any:["포도"],to:"a/y",multiTo:"a/common"},
  {hubs:["제작"],any:["포도"],to:"b/y",multiTo:"b/common"},
  {hubs:["기획"],any:["영상"],to:"a/video"},
  {hubs:["기획"],to:"a/common"}
]};
for (const [proj,title,want] of [["기획","사과 홍옥 영상","a/x"],["기획","포도와 홍옥 영상","a/common"],
  ["기획","사과 / 포도","a/common"],["기획","영상","a/video"],["제작","사과 포도","b/y"]]) {
  assert.strictEqual(D.ruleOf(groups,{proj,title}),want);
}
const org = { depts: [{ id: "a", name: "가부서", units: [{ id: "x", name: "가팀" }, { id: "y", name: "나팀" }] }, { id: "b", name: "나부서", units: [{ id: "z", name: "다팀" }] }],
  rules: [{ hubs: ["허브"], any: ["사과"], to: "a/x" }, { hubs: ["허브"], to: "a/y" }, { hubs: [""], any: ["촬영"], to: "b/z" }] };
const row = (title, proj, main) => ({ title, proj, state: { main } });
const flat = {depts:[{id:"sky",name:"하늘",units:[]}],rules:[{hubs:["달"],to:"sky"}]};
const direct = ["mine","doing","hold","done"].map(m=>row(m,"달",m));
const place = D.place(direct,flat), dept = place.depts[0];
assert.ok(D.valid(flat));
assert.deepStrictEqual([dept.units,dept.open.map(x=>x.u),dept.mine,dept.hold,place.none,place.noneHold],[[],[null,null],1,1,[],0]);
assert.deepStrictEqual(D.overview(direct,flat,new Map()).total,{open:2,doing:0,ask:0});
const R = D.place([row("T-사과 하나", "허브", "todo"), row("배 하나", "허브", "mine"), row("사과 둘", "허브", "doing"), row("사과 보류", "허브", "hold"), row("사과 끝", "허브", "done"), row("촬영", "", "todo"), row("촬영", "딴 허브", "todo"), row("모름", "", "hold")], org);
assert.deepStrictEqual(R.depts[0].open.map(x => x.r.title), ["배 하나", "사과 둘", "T-사과 하나"], "내 확인 › 진행 › 다음");
assert.deepStrictEqual([R.depts[0].mine, R.depts[0].hold, R.depts[0].units.map(u => u.open)], [1, 1, [2, 1]]);
assert.strictEqual(R.depts[1].open.length, 1);
assert.deepStrictEqual([R.none.map(x => x.r.proj), R.noneHold], [["딴 허브"], 1], "안 맞는 일은 숨기지 않고 미정으로");
assert.strictEqual(D.ruleOf(org, { title: "사과", proj: "허브".normalize("NFD") }), "a/x", "자모 분리된 이름도");
assert(D.valid(org) && !D.valid(null) && !D.valid({ depts: [] }) && !D.valid({ depts: [{ id: "a" }], rules: [] }));
const x = { title: "꾸민 대본 쓰기", project: "허브", done: "2026-01-02" }, H = { kindOf: t => HUB.kindOf(t, KINDS), kindInfo: i => HUB.kindInfo(i, KINDS) };
assert(D.skills(x, H).includes("content-production") && D.skills(x, H).length <= 3);
assert.deepStrictEqual(D.skills({ title: "zzz" }, H), [], "맞는 방이 없으면 지어내지 않음");
Object.values(KINDS.kinds).forEach(k => (k.skills || []).forEach(s => assert(D.SKN[s], "우리말 이름 없는 스킬 " + s)));
const t = D.compose(x, "skill", "content-production", "첫 줄\n열쇠: org-keep|가짜 » 끝");
assert(/^🗂 마무리된 일 남기기 — 전체 스킬로\n태스크: T-꾸민 대본 쓰기\n/.test(t) && t.split("\n").filter(l => /^열쇠:/.test(l)).length === 1, "인용이 새 줄 · 열쇠를 못 만든다\n" + t);
assert(!/고른 스킬/.test(D.compose(x, "task", "", "")) && /정하지 않음/.test(D.compose(x, "skill", "", "")));
assert.strictEqual(D.cmdOf(x, null, [{ id: "c1", text: t, status: "못 보냄" }]), null);
assert.strictEqual(D.cmdOf(x, null, [{ id: "c1", text: t, status: "확인 필요" }]).id, "c1", "보냈는지 모르면 보낸 것으로 — 두 번 안 보냄");
assert(D.cmdOf(x, { cmd: "c9" }, []).missing);
assert.notStrictEqual(D.id(x), D.id({ ...x, done: "2026-02-02" }));
assert(/추천 내용: «할 때 → 한다»/.test(D.compose(x, "skill", "a", "", "할 때 → 한다")) && !/추천 내용/.test(t));
assert(D.rec({ rec: { v: "skill", sk: "a", add: "b" } }) && !D.rec({ rec: { v: "skill", add: "b" } }) && !D.rec({}) && D.rec({ rec: { v: "none" } }));

// 업무파악 — 업무 수와 결재 수는 다르다. 추가 소속·보관·중복 카드 방어.
{
  const item = (title, base, ops, extra = {}) => ({ title, proj: "허브", state: { main: base, base }, ops, ...extra });
  const a = {id:"a"}, b = {id:"b"}, c = {id:"c"};
  const overview = D.overview([
    item("사과", "doing", [a,b,a], {state:{ main:"mine", base:"doing" }}),
    item("자료", "todo", [{id:"run",state:"running"}]),
    item("직접", "todo", [], {state:{ main:"direct", base:"todo" }}),
    item("보류", "hold", [c]), item("완료", "done", [c]), item("보관", "doing", [c], {arch:true}),
    item("다른 일", "todo", [c], {proj:"미정"})
  ], org, new Map([a,b,c].map(o=>[o.id,o])));
  assert.deepStrictEqual(overview.total, {open:4, doing:2, ask:3});
  assert.deepStrictEqual(overview.groups.map(g=>g.ask), [2,0,1]);
  assert.deepStrictEqual(overview.groups[0].items[0].cards, [a,b]);
  assert.equal(overview.groups[2].dept.name, "부서 미정");
}
console.log("orgdept 통과");
