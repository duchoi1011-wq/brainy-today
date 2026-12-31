/* Real shim receipt code, no credentials or external calls. */
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const code=fs.readFileSync('shim.js','utf8');
let Result, error=false, db=[];
class Box {
  constructor(){this.dataset={};this.style={};this.children=[]}
  appendChild(n){this.children.push(n)}
  replaceChildren(){this.children=[]}
  setAttribute(){}
  html(){return (this.textContent||'')+this.children.map(c=>c.html()).join(' ')}
}
const customElements={get(){},define(_,ctor){Result=ctor}};
const query={select(){return this},eq(){return this},order(){return this},limit(){return {data:db,error}}};
const ctx={uid:1,acct:1,APP:{key:'ad'},HTMLElement:Box,customElements,window:{customElements,addEventListener(){}},
 document:{createElement:()=>new Box(),addEventListener(){}},sb:{from:()=>query}};
vm.runInNewContext(code.slice(code.indexOf('  var workResults ='),code.indexOf('  function subscribe()')),ctx);
const flush=()=>new Promise(r=>setImmediate(r));
const room='a'.repeat(32),doc='ad.talk/M2', el=new Result();
function row(i,mods={}){let id='e123456789'+i;return {id,data:{id,room,doc,app:'ad',at:1111,status:'검사 중',action:'진행',...mods}}}
(async()=>{
 el.dataset.room=room;el.workDoc=doc;db=[row(1)];el.connectedCallback();await flush();
 assert.match(el.html(),/검사 중/);
 const emit=(n,patch)=>ctx.workResults.event(row(n,patch));
 emit(1,{status:'멈춤',at:2222});emit(1,{status:'이전',at:1122});
 emit(2,{app:'vocal',status:'다른 앱'});emit(3,{doc:'ad.talk/G1',status:'다른 과'});emit(4,{room:'b'.repeat(32),status:'다른 방'});
 assert.doesNotMatch(el.html(),/다른|이전/); assert.match(el.html(),/멈춤/);
 emit(5,{app:'home',status:'홈 공동',started:3333,at:3333});
 emit(1,{status:'늦은 결과',started:1111,at:4444});
 assert.ok(el.html().includes('홈 공동')&&el.html().indexOf('홈 공동')<el.html().indexOf('늦은 결과'));
 error=true;ctx.workResults.refresh();await flush();assert.match(el.html(),/다시 확인/);
 error=false;ctx.workResults.refresh();await flush();assert.doesNotMatch(el.html(),/다시 확인/);
 ctx.workResults.reset();assert.equal(el.html(),'');
 el.disconnectedCallback();console.log('✓ 재조회, 과·앱·방 구분, 공동 화면, 알림 순서, 계정 초기화');
})().catch(e=>{console.error(e);process.exitCode=1});
