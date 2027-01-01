/* 부서 스킬 — 실제 조직도·네트워크 없이 소속, 대화 경계, 승인과 요청 문구 확인 */
const assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm");
const src = name => fs.readFileSync(__dirname + "/../../src/" + name, "utf8");
const org = {
  depts: [{id:"d", name:"제작", skills:["shared"], units:[
    {id:"parent", name:"기획", skills:["plan"]}, {id:"a", name:"팀 하나", parent:"parent", skills:["script","wrong"]},
    {id:"b", name:"팀 둘", skills:["script"]}, {id:"c", name:"빈 팀"}]}],
  rules:[{any:["실습"],to:"d/a"}], skillSt:{v:1,common:["shared","script"],teams:{"d/a":["local","script"],"d/b":["wrong"]}}
};
const state = new Map(), windows = {}, ctx = {
  addEventListener(){},document:{addEventListener(){}, querySelector(){return null;}}, WT:{slot(id,cfg){windows[id]=cfg;}},
  BRAINY:{fetch: async path => { assert.equal(path,"snapshot/main"); return {org}; }},
  localStorage:{getItem:k=>state.get(k)}, window:{}
};
ctx.window = ctx;
const ps = vm.runInNewContext(["common.js","org-dept.js","talk-open.js","skill-make.js","practice-skill.js"].map(src).join("\n")+"\nPracticeSkill", ctx);
const pick = (path,skill) => ps.target(org,{path,skill});
for (const id of ["wrong","absent",null,"?","<input>"]) assert.equal(pick("d/a",id),null);
assert.equal(pick("d/a","shared").mark,"common");
assert.equal(pick("d/a","plan").mark,"missing");
assert.equal(pick("d/a","script").mark,"team");
assert.equal(pick("d/b","script").mark,"common");
assert.equal(pick("d/a","local").mark,"team");
assert.equal(pick("d/b","local"),null);
assert.equal(pick("d/c","").fresh,true);
assert.equal(pick("d/missing",""),null);
assert.equal(pick("d","shared").mark,"common");
assert.equal(ps.target(null,{path:"d",skill:""}),null);
const fresh = pick("d/c",""), old = pick("d/a","local");
assert.match(ps.request({title:"실습"},fresh,"한 줄"),/한 줄/);
assert.match(ps.request({title:"실습"},old,""),/기존 스킬 「local」/);
assert.match(ps.rule({},fresh),/SKILL.md/);
assert.match(ps.rule({},null),/상위 절차.*다른 부서.*새 자동화/);
assert.match(ps.rule({},old),/명시적으로 승인/);
assert.match(ps.rule({room:true},old),/초안까지만/);
assert.match(ps.rule({},null,true),/적용하지 않는다/);
const lesson = {scope:"ad.talk/C3",linkedTask:()=>[],lesson:"C3",taskName:"실습"};
const link = {same:"ad:C3",name:"실습",proj:"프로젝트"};
const matched = {...org, rules:[{hubs:["프로젝트"],any:["실습"],to:"d/a"}]};
assert.equal(ps.recommend(matched, lesson, [link]), "d/a");
assert.equal(ps.recommend(matched, lesson, [{...link, same:"ad:C4"}]), "");
assert.equal(ps.recommend(matched, lesson, [{...link, name:"다른 실습"}]), "");
assert.equal(ps.recommend(matched, lesson, [link, link]), "");
assert.equal(ps.recommend(matched, {scope:"ad.talk/C3",title:"실습",proj:"프로젝트"}), "d/a");
const save = (scope,pick) => state.set("practice-skill:1:"+scope,JSON.stringify(pick));
const wrap = (id,scope) => ps.slot(id,{head:()=>"진행",rules:to=>"기존 규칙 "+to},{scope});
save("ad.talk/C3",{path:"d/a",skill:"local"});
wrap("C3","ad.talk/C3");wrap("ad.talk/C3","ad.talk/C3");wrap("other","pw.talk/C3");
setImmediate(()=>{
  for (const id of ["C3","ad.talk/C3"]) {
    assert.match(windows[id].head(),/팀 하나/);
    assert.match(windows[id].rules("A"),/기존 규칙 A[\s\S]+d\/a[\s\S]+local/);
  }
  assert.doesNotMatch(windows.other.rules(),/d\/a|local/);
  // 광고 과의 첫 선택은 예전 수동 스킬과 독립적이며, 지정 없이도 규칙이 만들어진다.
  const lessonCtx = {scope:"ad.talk/C3", teamOnly:true};
  ps.slot("lesson",{head:()=>"진행",rules:()=>"과 자동 추천"},lessonCtx);
  assert.match(windows.lesson.head(),/부서 · 팀/);
  assert.doesNotMatch(windows.lesson.rules(),/local|이번 대화의 부서 스킬/);
  assert.match(windows.lesson.rules(),/과 자동 추천/);
  state.set("practice-team:1:ad.talk/C3", JSON.stringify({path:"d/a"}));
  assert.equal(ps.teamChoice(lessonCtx.scope).path,"d/a");
  assert.match(windows.lesson.head(),/팀 하나/);
  assert.equal(ps.teamChoice("ad.talk/C4"),null);
  assert.match(windows.C3.rules(),/local/);
  state.set("practice-team:1:ad.talk/C3", JSON.stringify({path:"d/missing"}));
  assert.equal(ps.teamChoice(lessonCtx.scope),null);
  assert.doesNotMatch(windows.lesson.rules(),/local|새 스킬 설계/);
  save("ad.talk/C3",{path:"d/b",skill:"local"});
  assert.doesNotMatch(windows.C3.rules(),/d\/a|local/);
  for (const name of ["ad.html","course-detail.js","course-book.js","course-now.js","pw.html"]) {
    assert.match(src(name),/PracticeSkill\.slot\(/);
    assert.doesNotMatch(src(name),/\bWT\.slot\(/);
  }
  console.log("PASS practice-skill");
});
