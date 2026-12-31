/* node tests/ct/shoot.cjs — 저장이나 외부 연결 없이 묶음, 버튼 대상, 주소를 확인한다. */
const vm = require("node:vm"), fs = require("node:fs"), assert = require("node:assert/strict");
const src = name => fs.readFileSync(__dirname + "/../../src/content-" + name + ".js","utf8");
const env = {cur:"sample",location:{hash:"#shoot"},history:{pushState(_,__,hash){env.location.hash=hash}},
  isGone:(t,id)=>id==="gone",isArch:id=>id==="arch",isLongRec:x=>x.format!=="숏폼",
  render(){},scKey:x=>x.rec,esc:s=>String(s).replaceAll('"',"&quot;"),txt:String,scriptFmt:String,
  SETS_LIVE:true,ui:{},dfConf:()=>({}),dfLocked:()=>false,dfPend:()=>null,dfFind:()=>[{}],tplLinked:()=>true,pastOn:()=>false};
vm.createContext(env);
vm.runInContext(src("profile")+"\n"+src("shoot"),env);
let b={concepts:[{id:"c",title:"새 이름"},{id:"b",title:"두 번째",on:false}]};
let a={id:"a",title:"제안",conceptId:"c",concept:"처음 이름"};
let g=env.shootGroups(b,[{items:[a,{...a,title:"이전 제안"}]},{items:[a,{id:"z",bank:"두 번째"},{id:"gone"},{id:"short",format:"숏폼"}]}],
 ["one","two","arch","gone"].map(rec=>({rec,concept:"새 이름"})).concat([{rec:"old",concept:"이전 이름"},{rec:"empty"}]));
assert.deepEqual(Array.from(g,x=>[x.name,x.scripts.length,x.recs.length]),[["전체",4,3],["새 이름",2,2],["두 번째",0,1],["이전 이름",1,0],["미분류",1,0]]);
env.shootFilter("예전 / 이름");assert.equal(env.shootSelected(),"예전 / 이름");env.shootFilter("");assert.equal(env.shootSelected(),"");
const row=rec=>env.shootScriptRow({data:{rec,title:"제목",script:"본문"}},false);
assert.match(row("two"),/data-act="confirm" data-id="[^"]*two/);
env.dfFind=()=>[{},{}];assert.doesNotMatch(row("two"),/data-act="confirm"/);
env.SETS_LIVE=false;assert.match(row("one"),/확인 중/);assert.doesNotMatch(row("one"),/data-act="confirm"/);
assert.doesNotMatch(env.shootRecRow({data:{officialUrl:"javascript:void(0)"}},false),/href=/);
console.log("촬영 컨셉 묶음 · 컨펌 대상 · 기록 대기 · 주소 · 링크 통과");
