// node tests/prompt/actions.cjs — 앱 전체에서 실행 전 같은 응답 검증을 거친다.
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const source = readFileSync("src/prompt-actions.js","utf8");
const root = { nodeType:1, closest:()=>null, matches:()=>false, querySelectorAll:()=>[] };
const sandbox = { window:{}, document:{body:root,head:{append(){}},createElement:()=>({})},
  MutationObserver:class {observe(){}} };
vm.runInNewContext(source,sandbox);
const { tier,changes } = sandbox.window.BrainyPrompt;
assert.equal(tier("대본과 연출 조합","훅만 질문으로 바꿔 줘",3200,14),"quick");
assert.equal(tier("회의","안건을 정리해 줘",85,3),"default");
assert.equal(tier("연출","훅은 질문으로, 본론은 제품 위주로, 끝은 요약",20,1),"complex");
assert.equal(tier("자료","요약해 줘",9500,1),"complex");
const f = { empty:{value:""}, sec:{value:2.35,check:()=>false}, text:{value:"a",max:2}, select:{choices:{a:"A"}} };
assert.deepEqual({...changes(f,{empty:"",sec:"2.35",text:"b",select:"a"})},{text:"b",select:"a"});
for (const bad of [{text:""},{text:"abc"},{sec:3},{select:"b"},{select:"constructor"},{script:1},JSON.parse('{"__proto__":"x"}')]) {
  assert.throws(()=>changes(f,bad));
}
console.log("성능 자동 선택 · 변경값 검증 통과");
