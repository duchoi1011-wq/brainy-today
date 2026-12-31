const fs=require('node:fs'), assert=require('node:assert/strict'), vm=require('node:vm')
let snap, t=10000000, writes=[], handlers={}
const ctx={ S:{}, Date:{now:()=>t}, document:{hidden:false,addEventListener:(k,v)=>handlers[k]=v},
 softRender(){}, esc:s=>s.replaceAll('<','&lt;'),tkey:s=>s,wtAddButton:()=>'<button>담기</button>' }
vm.runInNewContext(fs.readFileSync('src/home-replies.js','utf8'),ctx)
ctx.connectReplies({doc:path=>({onSnapshot:f=>{assert.equal(path,'snapshot/replies');snap=f},set:d=>{assert.equal(path,'mac/reply-request');writes.push(d.kind);return Promise.resolve()}})})
const ig={channel:'ig',url:'https://www.instagram.com/direct/t/13/',status:'done',title:'reply',checked:'2026-12-31T11:00:00+09:00'}
const km={channel:'km',url:'https://kmong.com/inboxes?inbox_group_id=1&partner_id=2',status:'waiting',title:'<pending>'}
function read(fromCache,items=[km,ig]){snap({exists:true,metadata:{fromCache},data:()=>({items,saver:true})})}
read(true);assert.deepEqual(writes,[])
read(false);read(false);assert.deepEqual(writes,['open'])
const R={list:[{key:'reply'},{key:'other'}]}, out=ctx.wtReplies(R)
assert.match(out,/답장 도착/);assert.match(out,/기다리는 중/);assert.match(out,/&lt;pending>/)
assert.ok(out.indexOf('답장 도착')<out.indexOf('기다리는 중'))
assert.match(out,/담기/);assert.deepEqual(R.list,[{key:'other'}])
read(false,[{...ig,url:'javascript:alert(1)'},{...ig,status:'paused'}])
assert.doesNotMatch(ctx.wtReplies(R),/javascript:|담기/);assert.match(ctx.wtReplies(R),/확인 중단/)
read(false,[]);assert.match(ctx.wtReplies(R),/등록된 문의가 없어요/)
t+=300000;handlers.visibilitychange();assert.deepEqual(writes,['open'])
t+=1500000;ctx.document.hidden=true;handlers.visibilitychange();assert.deepEqual(writes,['open'])
ctx.document.hidden=false;handlers.visibilitychange()
const sync=()=>handlers.click({target:{closest:q=>q==='#bsync'}})
sync();sync();assert.deepEqual(writes,['open','open','sync'])
console.log('home replies OK')
read(false,[{...ig,status:'reply'}]);ctx.S.replies.startError=true
const partial=ctx.wtReplies(R)
assert.match(partial,/맥에서 확인을 시작하지 못했어요/)
assert.match(partial,/후속 할 일을 아직 만들지 못했어요/)
assert.match(partial,/답장 열기/);assert.match(partial,/도착 1/)
