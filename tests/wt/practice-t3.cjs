// node tests/wt/practice-t3.cjs — 가상 실습만. 앱이나 T3에는 전송하지 않는다.
const assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm");
const ctx = {
  esc: s => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;"),
  document: { addEventListener() {} },
  PracticeSkill: { selected: scope => scope === "cr.talk/c-b" ? { team: {path:"팀 B"}, skill:"test" } : null,
    teamChoice: () => ({path:"팀 A"}) },
  WT: { cur: () => "c-b", busy: () => false, turns: () => [{content:"가상 대화 원문"}], state: () => ({ k: "done" }) }
};
vm.runInNewContext(fs.readFileSync(__dirname+"/../../src/practice-t3.js","utf8"), ctx);
const ad = {app:"ad", id:"A1", title:'예시 & "하나" #? + 🧵', source:"T-예시", path:"결과/A1", hash:"#book/A1"};
function read(x, label="T3에서 진행") {
  const html = ctx.practiceT3(x);
  assert.ok(html.includes(label));
  const link = new URL(html.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"));
  assert.equal(link.protocol, "t3code:");
  assert.equal(link.hostname, "new");
  assert.equal(link.searchParams.get("repo"), "duchoi1011-wq/brainy-handoff");
  const text = link.searchParams.get("prompt");
  assert.ok(text.includes("/"+x.app+"/"+x.hash) && !text.includes("가상 대화 원문"));
  return [JSON.parse(text.split("\n")[2]),text];
}
const [a,t] = read(ad);
assert.equal(a.실습, ad.title);
assert.equal(a.담당,"팀 A");
assert.equal(a.대화번호,"ad.talk/A1");
assert.match(t,/\/log 후보/);
const [b,r] = read({...ad,room:"검토",id:"wk-A1-test",hash:"#book/A1/wk/test"});
assert.equal(b.대화번호,"ad.talk/wk-A1-test");
assert.equal(b.담당, undefined);
assert.match(r,/초안과 검토만/);
const c = {app:"course", id:"c-b", title:"두 번째 칸", source:{지도:"지도.md",칸:"b"}, path:"결과/두번째", hash:"#cell/c/b"};
const [d,s] = read(c);
assert.equal(d.대화번호,"cr.talk/c-b");
assert.equal(d.스킬,"test");
assert.equal(d.원본.칸,"b");
assert.ok(!s.includes("A1"));
for (const status of ["기다림","완료","보류","넘김","합침"]) {
  assert.match(read({...c,status},"T3에서 상황 확인")[1], /새 작업은 시작하지 마/);
}
for (const state of ["busy","remote"]) {
  ctx.WT.busy = () => state === "busy";
  ctx.WT.state = () => ({k:state === "remote" ? "run" : "none"});
  assert.match(read(ad)[1], /남은 단계부터/);
  const text=read(c,"T3에서 상황 확인")[1];
  assert.match(text,/새 작업은 시작하지 마/);
  assert.doesNotMatch(text,/남은 단계부터/);
}
assert.doesNotMatch(ctx.practiceT3({...ad,title:"가".repeat(8000)}),/href=/);
