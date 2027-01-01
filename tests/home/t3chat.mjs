/* node tests/home/t3all.mjs [6~12] · 기존 화면 시험의 격리된 서버와 크롬을 함께 쓴다. */
import talk from "../../src/talk-hub.js";
export async function run({test,size,open,home,ev,waitFor,ok,shot,P,sleep,SEED,TODAY,A}) {
  const seed = structuredClone(SEED), run = "rn-" + "a".repeat(20), part = run + "-" + "b".repeat(24);
  const t = seed["pw.data/main"].tasks.find(x => x.name === A);
  t.project = "다 프로젝트 따로";
  const wk = talk.handKey({proj:t.project, title:A}), revision = "c".repeat(24);
  Object.assign(seed["day/" + TODAY].items[0], {pickWk:wk,pickDay:TODAY});
  const at = new Date().toISOString(), first = "d".repeat(24), second = "e".repeat(24);
  t.t3 = {wk,run,env:"aaaaaaaa-bbbb-cccc",th:"thread-test1",at,st:"end",pick:TODAY,runVerified:true,revision,
    decide:[{q:"이 문단을 넣을까요?",why:"지금은 주제와 거리가 있어요.",rec:"넣지 않기"},{q:"다음에는 어떤 이야기를 쓸까요?",why:"아직 정해지지 않았어요."},{q:"언제 다시 볼까요?"}]};
  seed["t3.signal/main"] = {revision};
  seed["t3.part/" + part] = {[first]:{role:"user",content:"지금 쓴 초안 보여 줘."},[second]:{role:"assistant",content:"도입은 짧게 다듬었어요.\n\n두 번째 문단은 어떻게 할까요?\n```report\n숨길 내용\n```"}};
  seed["t3.view/" + run] = {wk,at,state:"답변 대기",order:[[part,first],[part,second]]};
  await P.send("Page.addScriptToEvaluateOnNewDocument",{source:"window.__SEED = "+JSON.stringify(seed)});
  const selector = s => 'document.querySelector('+JSON.stringify(s)+')';
  const click = s => ev(selector(s)+".click()");
  const input = (s,txt) => ev('(()=>{const e='+selector(s)+';e.focus();e.value='+JSON.stringify(txt)+';e.dispatchEvent(new Event("input",{bubbles:true}));})()');
  const chat = "#tc-dialog", field = chat+" textarea", send = chat+" .primary", req = 'Object.keys(__fakeDocs()).filter(x=>x.startsWith("t3.req/s"))';
  const check = async s => {
    const a = await ev('(()=>{const e='+selector(s)+';return [e.scrollWidth,e.clientWidth,[...e.querySelectorAll("button,a,textarea")].filter(b=>b.getClientRects().length&&Math.min(b.offsetWidth,b.offsetHeight)<44).map(b=>b.outerHTML.slice(0,80))]})()');
    ok(a[0]<=a[1]+1&&!a[2].length,JSON.stringify(a));
  };
  for (const [no,w] of [[6,390],[7,320],[8,1280]]) await test(no,w+" 대화창 · 조합 · 응답 · 뒤로",async()=>{
    await size(w, w>700?900:800,w<700); await open();
    await waitFor(selector(".tc-day a[data-tc]")); await check(".tc-day"); await click(".tc-day a[data-tc]");
    await waitFor(selector(chat+" .bub.ai")); await sleep(200);
    ok(await ev('location.hash==="#t3chat/'+run+'"&&!'+selector(chat)+'.textContent.includes("숨길 내용")'),"주소 또는 기계용 글");
    await check(chat); await shot("chat-"+w);
    await input(field,"새로 ㅆ"); await ev('window.inputBefore='+selector(field)+';inputBefore.dispatchEvent(new CompositionEvent("compositionstart",{bubbles:true}));true');
    await ev('window.__fakeRemoteSet("t3.view/'+run+'",{...__fakeDocs()["t3.view/'+run+'"].data,state:"실행 중",at:new Date().toISOString()})');
    await waitFor(selector(".tc-meta")+'.textContent.includes("실행 중")');
    ok(await ev('inputBefore==='+selector(field)+'&&inputBefore.value==="새로 ㅆ"&&'+selector(send)+'.disabled'),"한글 조합이 끊김");
    await ev('inputBefore.dispatchEvent(new CompositionEvent("compositionend",{bubbles:true}))');
    if (w===390) {
      await input(field,"  이어서 써 줘.\n한 줄 더  ");
      await ev('localStorage.setItem("__fail",JSON.stringify({insert:"t3.req/s"}))'); await click(send);
      await waitFor(selector(chat)+'.textContent.includes("저장하지 못했어요")');
      ok(await ev(selector(field)+'.value.includes("한 줄 더")'),"실패한 글 사라짐");
      await ev('localStorage.removeItem("__fail")'); await click(send); await waitFor(req+".length===1");
      ok(await ev('__fakeDocs()['+req+'[0]].data.text')==="  이어서 써 줘.\n한 줄 더  ","보낸 글이 달라짐");
      await ev('__fakeRemoteSet('+req+'[0],{status:"확인",run:"'+run+'",wk:"'+wk+'"})');
      await waitFor(selector(chat)+'.textContent.includes("T3에 들어감")');
      await ev('(()=>{const k="f".repeat(24),p="'+run+'-"+k,h="t3.view/'+run+'";__fakeRemoteSet("t3.part/"+p,{[k]:{role:"assistant",content:"새 답이 도착했어요."}});const d=__fakeDocs()[h].data;__fakeRemoteSet(h,{...d,at:new Date().toISOString(),order:d.order.concat([[p,k]])})})()');
      await waitFor(selector(chat)+'.textContent.includes("새 답이 도착했어요.")');
    }
    await size(w,380,w<700); await sleep(100);
    ok(await ev('(()=>{const r='+selector(field)+'.getBoundingClientRect();return r.bottom<=visualViewport.height+1&&r.top>'+selector(chat+" .bar")+'.getBoundingClientRect().bottom})()'),"입력칸 가림");
    await click(chat+" .bar button"); await waitFor('location.hash==="#today/run"&&'+selector(".dq-t3-l")+'&&!'+selector(chat));
    await waitFor('Object.entries(__fakeDocs()).some(([k,v])=>k.startsWith("t3.req/v")&&v.data.status==="닫기")');
  });
  for (const [no,w] of [[9,390],[10,320],[11,1280]]) await test(no,w+" 추천과 직접 답 묶기 · 확인 전후 · 질문 변경",async()=>{
    await size(w, w>700?900:800,w<700); await home("#work/now");
    await waitFor(selector(".tc-form"));
    ok(await ev('document.querySelectorAll("[data-choice=rec]").length===1'),"추천 없는 질문");
    await click("[data-choice=rec]"); await click('.tc-q[data-i="1"] [data-choice=own]');
    await input('.tc-q[data-i="1"] textarea',"다음에는 작년 이야기를 적어요.");
    const preview = await ev(selector(".tc-review .tc-copy")+".textContent");
    ok(preview.includes("넣지 않기")&&preview.includes("작년")&&!preview.includes("언제"),"일부 질문 답");
    await check(".wt-decisions"); await ev(selector(".tc-review")+'.scrollIntoView({block:"end"})'); await sleep(150); await shot("decision-"+w);
    const change = '(()=>{const d=__fakeDocs()["pw.data/main"].data,l=d.tasks.find(t=>t.t3).t3;l.revision="a".repeat(24);__fakeRemoteSet("pw.data/main",d);})()';
    if (w===320) {
      await ev(change); await click("[data-tc-send]");
      await waitFor(selector(".tc-form")+'.textContent.includes("바뀌")');
      ok(!(await ev(req+".length")),"바뀐 질문을 보냄"); return;
    }
    await click("[data-tc-send]"); await click("[data-tc-send]");
    await waitFor(req+".length===1");
    ok(await ev('__fakeDocs()['+req+'[0]].data.text')===preview,"미리 보기와 다름");
    const count=selector("#wt-d-title .num")+".textContent";
    ok(await ev(count)==="3","확인 전 질문 수");
    if(w===1280) {
      await ev('__fakeRemoteSet('+req+'[0],{status:"막힘"})');
      await waitFor(selector(".tc-form")+'.textContent.includes("보내지 못했어요")');
      ok(await ev(count)==="3"&&await ev(selector(".tc-review .tc-copy")+".textContent")===preview,"실패 후 보존"); return;
    }
    await ev('__fakeRemoteSet('+req+'[0],'+JSON.stringify({status:"확인",run,wk,revision,indexes:[0,1]})+')');
    await waitFor(count+'==="1"'); ok(await ev(selector(".tc-form")+'.textContent.includes("답 보냄")'),"확인한 답");
    /* 서버의 작업실 자료가 아직 옛것이어도 남은 질문에 바로 이어 답한다 */
    await click('.tc-q[data-i="2"] [data-choice=own]'); await input('.tc-q[data-i="2"] textarea',"다음 주 월요일");
    ok(!(await ev(selector(".tc-form [data-tc-status]")+".textContent")),"지난 결과 문구가 남음");
    await click("[data-tc-send]"); await waitFor(req+".length===2");
    await ev(change); await ev('__fakeRemoteSet("t3.signal/main",{revision:"a".repeat(24)})');
    await waitFor(count+'==="3"');
  });
  await test(12,"대화 고유 주소로 다시 열기 · 긴 말 · 답한 질문 다른 기기에서 읽기",async()=>{
    await size(320,720,true); await home("#work/now");
    await waitFor(selector(".tc-form"));
    await ev('(()=>{const d=__fakeDocs()["pw.data/main"].data;d.tasks.find(t=>t.t3).t3.decide[0].sent=true;__fakeRemoteSet("pw.data/main",d);})()');
    await P.send("Page.reload",{ignoreCache:true});
    await waitFor(selector("#wt-d-title .num")+'.textContent==="2"');
    await click(".wt-decisions [data-tc]");
    await waitFor(selector(chat+" .bub.me"));
    await P.send("Page.reload",{ignoreCache:true});
    await waitFor(selector(chat+" .bub.me"));
    await ev('(()=>{const k="f".repeat(24),p="'+run+'-"+k,h="t3.view/'+run+'";__fakeRemoteSet("t3.part/"+p,{[k]:{role:"assistant",content:"여러줄".repeat(1200),cut:true}});const d=__fakeDocs()[h].data;__fakeRemoteSet(h,{...d,at:new Date().toISOString(),order:d.order.concat([[p,k]])})})()');
    await waitFor(selector(chat)+'.textContent.includes("뒷부분 생략")');
    await check(chat);
    ok(await ev('(()=>{const b=document.querySelector("#tc-dialog .msgs"),i=document.querySelector("#tc-dialog textarea");return b.scrollHeight>b.clientHeight&&b.getBoundingClientRect().bottom<=i.getBoundingClientRect().top&&!b.querySelector(".clamp")})()'),"긴 대화가 입력칸을 가리거나 접힘");
    await click(chat+" .bar button"); await waitFor('location.hash==="#work/now"&&!'+selector(chat));
  });
}
