export function departmentBoard() {
  function card(id, task, q) {
    return {id, title:"꾸민 부서 일 " + task, project:"다 프로젝트 따로", kind:"task", state:"review", step:"방향 결정", rev:"rev"+id, updatedAt:Date.now(),
      flow:{kind:"direction",why:"방향을 정해요",next:"검토"},
      ask:{v:1,kind:"decide",ok:true,look:"시안",body:["첫 번째 안"],rec:"첫 번째 안",q}};
  }
  const missing = card("missing", 2, "아직 준비 중"); missing.ask.ok = false;
  return {version:1, updatedAt:Date.now(), caps:["ask"], acks:{}, items:[
    card("one",4,"이 방향으로 진행할까요?"), card("two",4,"두 번째 항목도 승인할까요?"),
    card("hold",5,"보류된 일"), missing, {...card("done",1,"끝"),state:"accepted"},
    {...card("human",3,"직접 할 일"),flow:{kind:"human",why:"직접 확인",next:"직접 할 일"},ask:null}
  ]};
}

export async function checkOverview({ev, click, waitFor, ok, device, sleep}) {
  const on = sel => waitFor('document.querySelector('+JSON.stringify(sel)+')',5000,sel);
  const nav = async (path,sel) => {
    await ev('(location.hash='+JSON.stringify(path)+',true)');
    await on(sel); await sleep(200);
  };
  await waitFor(`document.querySelector('.dbo-tabs a[href="#work/dept/ask"] b')?.textContent === "2"`,5000,"결재 2건");
  for(const width of [320,390,1280]) {
    await device(width<700?"iphone":"desk",width);
    for(const mode of ["doing","ask","open"]) {
      await click('.dbo-tabs a[href="#work/dept/'+mode+'"]');
      await on('.dbo-tabs a[aria-current="page"]');
      await sleep(180);
      if(mode==="open") {
        await ev(`document.querySelectorAll('.dbo-group:not(.open) > .fhead').forEach(b=>b.click()),true`);
        await sleep(100);
      }
      const m = await ev(`(() => {
        const q=s=>[...document.querySelectorAll(".dbo "+s)].filter(e=>e.getClientRects().length);
        return {hash:location.hash, over:document.documentElement.scrollWidth-innerWidth, jobs:q(".dbo-job").length,
          bad:q(":is(button,a)").filter(a=>a.offsetHeight<44 || a.getBoundingClientRect().right>innerWidth+1).map(a=>a.innerText),
          links:q(".dbo-card").map(a=>a.hash), apps:q(".specialist").map(a=>[a.getAttribute("href"), a.target, a.rel])};
      })()`);
      ok(m.hash==="#work/dept/"+mode && m.over<=0 && !m.bad.length,width+" "+JSON.stringify(m));
      ok(m.links.sort().join()==="#today/ops/one,#today/ops/two", "실제 결재만 두 건 "+JSON.stringify(m));
      if(mode==="ask") ok(m.jobs===1 && m.apps.length===1, "업무 한 건과 앱 한 개 "+JSON.stringify(m));
      if(mode==="open") ok(m.apps.some(a=>a[0].endsWith("/ad/#book/C1")) && m.apps.every(a=>a[1]==="_blank" && a[2].includes("noopener")), "해당 과를 새 탭에서 "+JSON.stringify(m));
    }
    await nav("#work",".dbo-summary");
  }
  await click('.dbo-tabs a[href="#work/dept/ask"]'); await on('.dbo-card[href="#today/ops/two"]');
  await click('.dbo-card[href="#today/ops/two"]'); await on("#ops-i-two");
  ok(await ev(`location.hash==="#today/ops/two" && document.body.innerText.includes("두 번째 항목도 승인할까요?") && !Object.keys(__fakeDocs()).some(k=>k.startsWith("ops.cmd/"))`),"이동만, 승인 없음");
  await nav("#work/dept/ask",".dbo-card");
  await ev(`(() => {const b=__fakeDocs()["ops.board/main"].data; b.items.forEach(x=>x.state="accepted"); window.__fakeRemoteSet("ops.board/main",b);return true;})()`);
  await waitFor(`document.querySelector(".dbo").innerText.includes("지금 결재할 업무 카드가 없어요") && !document.querySelector(".dbo-card")`,5000,"승인 뒤 남은 결재 없음");
  await ev(`window.__fakeRemoteSet("ops.board/main",{version:99}),true`);
  await waitFor(`document.querySelector('.dbo-tabs a[aria-current] b').textContent==="—"`,5000,"모르는 판은 0으로 보이지 않음");
}
