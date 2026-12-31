// 별도 대화상자에 입력을 유지한다. 뒤의 관제 자료가 새로 와도 작성 중인 값은 그대로 둔다.
const requestDialog=$("m1-dialog");
function requestBoard() {
  const s=bizDocs;
  if (!s) return "";
  if (!bizDB?.watch) return '<p>접수 기록에 연결할 수 없어요. 로그인 후 새로고침하세요.</p>';
  const d=REQUESTS.sheet(s.requests), rows=d?.rows;
  const role=s.roleFailed || s.mediaFailed ? "담당 순서를 읽지 못했어요." : s.role===undefined ? "담당 순서를 읽고 있어요…" : s.role || "확정된 담당 순서가 없어요.";
  const list=items=>items.slice().sort((a,b)=>b.when.localeCompare(a.when)).map(row=>{
    const l=REQUESTS.last(row);
    return `<button type="button" class="m1-row" data-case="${esc(row.id)}"><span>${esc(row.kind)} 요청${row.seq>1?" · "+row.seq+"번":""}<time>${esc(row.when.replace("T"," "))}</time></span><span>${l.hold ? "보류 · "+esc(l.hold) : REQUESTS.stages[l.step][0]} ›</span></button>`;
  }).join("");
  const open=rows?.filter(x=>REQUESTS.last(x).step && !REQUESTS.done(x)), closed=rows?.filter(REQUESTS.done);
  const excluded=rows?.filter(x=>!REQUESTS.last(x).step);
  const waiting=open?.filter(x=>REQUESTS.last(x).hold).length;
  return `<section id="m1-requests" aria-label="M1 개인정보 요청">
    <div class="biz-line"><h3>개인정보 요청</h3><a href="../ad/#book/M1/log/0">M1 실습 ↗</a></div>
    <p>${esc(role)}</p>
    ${!s.role && s.role!==undefined ? '<button data-biz-retry>담당 순서 다시 읽기</button>' : ""}
    ${s.requestError || (s.requests!==undefined && !d) ? '<p>접수 기록을 확인하지 못했어요.</p><button data-biz-retry>다시 읽기</button>' :
      !rows ? '<p>접수 기록을 읽고 있어요…</p>' :
      `<div class="m1-totals"><b>진행 ${open.length-waiting}</b><span>보류 ${waiting}</span><span>회신 완료 ${closed.length}</span></div>
      ${list(open)}${closed.length ? `<details id="m1-closed"${s.showClosed?" open":""}><summary>회신 완료 ${closed.length}건 보기</summary>${list(closed)}</details>` : ""}
      ${excluded.length ? `<details><summary>오접수 ${excluded.length}건 · 집계 제외</summary>${list(excluded)}</details>` : ""}
      <p class="muted">${rows.length ? "" : "등록한 요청이 없어요. "}Gmail에서 확인해 직접 등록한 건만 보여요.</p>
      <div class="biz-line"><a target="_blank" rel="noopener noreferrer" href="https://mail.google.com/mail/#inbox">Gmail 열기 ↗</a><button type="button" class="m1-primary" data-case="">＋ 접수 확인</button></div>`}
    <p role="status">${esc(s.requestMsg)}</p></section>`;
}
function openRequest(id) {
  const session=bizDocs;
  if (!session || session.requestError) return;
  const doc=REQUESTS.sheet(session.requests);
  if (!doc) return;
  const row=doc.rows.find(x=>x.id===id);
  if (id && !row) return;
  const r=REQUESTS, l=row && r.last(row), now=r.local(new Date().toISOString());
  const options=values=>values.map(v=>`<option>${v}</option>`).join("");
  const btn=(op,label,primary=false)=>`<button type="button" data-op="${op}" class="${primary?"m1-primary":""}">${label}</button>`;
  const timeline=row && row.log.map((x,i)=>{
    const prev=row.log[i-1];
    const label=!i?"접수 확인":!x.step?"오접수 표시":!prev.step?"오접수 해제":x.hold?"보류 · "+esc(x.hold):prev.hold?"보류 해제":x.step<prev.step?"다시 확인 · "+r.stages[x.step][0]:r.stages[x.step-1][2];
    return `<li><time>${r.local(x.at).replace("T"," ")}</time> ${label}</li>`;
  }).reverse().join("");
  const sec=row ? `<p>받은 시각 · ${row.when.replace("T"," ")} (한국)</p>
    <b>${l.hold?"보류 · "+esc(l.hold):r.stages[l.step][0]}</b>
    <p>${r.stages[l.step][1]}</p>
    ${!l.step ? btn("restore","오접수 해제",true) : l.hold ? btn("resume","보류 해제",true) :
      (r.done(row) ? "" : btn(l.step===4?"replied":"next",r.stages[l.step][2],true)+
        `<details><summary>처리 보류</summary><label>사유<select id="m1-reason">${options(r.holds)}</select></label>${btn("hold","보류 기록")}</details>
        <details><summary>잘못 등록한 경우</summary><p>이력을 남기고 진행 건수에서 제외해요.</p>${btn("exclude","오접수로 표시")}</details>`)+
      (l.step>1 ? btn("back","이전 단계로 되돌리기") : "")}
    <h3>처리 이력</h3><ol>${timeline}</ol>` :
    `<p>Gmail에서 요청 내용을 확인한 뒤 받은 시각과 유형만 기록하세요.</p>
    <label>받은 시각 (한국)<input type="datetime-local" id="m1-when" required max="${now}"></label>
    <label>요청 유형<select id="m1-kind"><option value="">선택하세요</option>${options(r.kinds)}</select></label>
    <details><summary>같은 분에 같은 유형이 여러 건이면</summary>
    <label>해당 분의 접수 순번<input id="m1-seq" type="number" min="1" max="99" value="1"></label></details>
    ${btn("new","접수 확인 기록",true)}`;
  requestDialog.innerHTML=`<div class="biz-line"><h2 id="m1-title">${row ? row.kind+" 요청"+(row.seq>1?" · "+row.seq+"번":"") : "개인정보 요청 접수"}</h2><button type="button" id="m1-close">닫기</button></div>
    <p class="muted">${esc(session.role)}</p>${sec}<p class="muted">기록만 저장해요. 메일 발송이나 자료 삭제는 하지 않아요.</p><p id="m1-msg" role="status"></p>`;
  $("m1-close").onclick=()=>requestDialog.close();
  requestDialog.onclick=async e=>{
    const op=e.target.closest("[data-op]")?.dataset.op;
    if (!op || session!==bizDocs || session.saving) return;
    const action={op,id,rev:row?.log.length,when:$("m1-when")?.value,seq:$("m1-seq")?.valueAsNumber,kind:$("m1-kind")?.value,reason:$("m1-reason")?.value};
    if (op==="new" && (!action.when || !action.kind)) { $("m1-msg").textContent="받은 시각과 요청 유형을 입력하세요."; return; }
    session.saving=true;
    const msg=$("m1-msg");
    msg.textContent="저장 중…";
    const lock=b=>requestDialog.querySelectorAll("button,select,input").forEach(el=>el.disabled=b);
    lock(true);
    try {
      const cur=await BRAINY.read(r.path);
      if (session!==bizDocs) return;
      session.requests=cur.data;
      const next=r.change(cur.data,action,new Date().toISOString());
      if (next.err) { msg.textContent=next.err; return; }
      await BRAINY.put(r.path,next.doc,cur.at);
      if (session!==bizDocs) return;
      session.requests=next.doc;
      session.requestMsg=op==="new"?"접수를 기록했어요.":"처리 이력을 저장했어요.";
      requestDialog.close();
    } catch(err) {
      msg.textContent=err?.code==="conflict" ? "다른 기기에서 바뀌어 저장하지 않았어요. 닫고 다시 확인하세요." : "저장을 확인하지 못했어요. 연결 후 기록을 다시 확인하세요.";
      session.requestError=true;
    } finally {
      session.saving=false;
      if (session===bizDocs) { lock(false); updateBusiness(); }
    }
  };
  requestDialog.showModal();
}
requestDialog.addEventListener("cancel",e=>{if (bizDocs?.saving) e.preventDefault();});
requestDialog.addEventListener("close",()=>{requestDialog.onclick=null; requestDialog.replaceChildren();});
