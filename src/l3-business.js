// 사업 탭 전용. 문의 기록표를 준비한 일과 실제로 거래한 곳 수는 별개다.
const BIZ = (() => {
  function summary(data, work, edits, trace) {
    const t = Array.isArray(data?.tasks) && data.tasks.find(x => x?.id === "C5");
    if (!t || !Array.isArray(t.products) || !t.products.includes("event") || !Array.isArray(t.crit)) return null;
    const notes = data.plan?.systemNotes || {};
    const checks = t.crit.filter(k => k && Number.isInteger(k.box) && k.box >= 0 && typeof k.t === "string").map(k => {
      const item = edits?.items?.["box-"+k.box];
      const edit = !item?.sourceText || item.sourceText === k.t ? item : null;
      const done = adChecked(k,work,data.updatedAt);
      const x = !done && trace && adCurrentOpen(k,trace,edit,()=>trace.fileTime);
      const label = done ? "✓ 완료" : (x?.decision || x?.status)==="보류" ? "보류" : trace ? "확인 필요" : "상태 확인 중";
      return {box:k.box,t:edit?.text || k.t,done,label};
    });
    return { name:data.plan?.products?.event?.name || "C5", checks, inbox: notes.inbox, sheet: notes.sheet };
  }
  function traceOf(data, lesson="C5") {
    const files = data?.works?.[lesson];
    const file = Array.isArray(files) && files.find(f => f?.k === "md" && String(f.p || "").normalize("NFC") === "과정.md");
    const block = file && /^\s*```json\s*\n([\s\S]*?)\n```\s*$/m.exec(file.x || "");
    if (!block) return null;
    let trace;
    try { trace = JSON.parse(block[1]); } catch { return null; }
    if (trace?.version !== 1 || trace.lesson !== lesson || !Array.isArray(trace.steps)) return null;
    return {steps:trace.steps,open:trace.open,fileTime:file.at};
  }
  // 원본 작업 모니터처럼 예정은 빼고, 정정한 내용까지 반영한다.
  function history(trace, edits) {
    return trace.steps.filter(r => r && typeof r.title === "string" && r.title.trim())
      .map(r=>({...r,...edits?.items?.[adRecordKey(r)]?.fields}))
      .filter(r=>r.status!=="planned" && !/^(cancelled|canceled|취소|제외)$/i.test(r.status || "")).reverse().sort((a,b)=>adTime(b.time)-adTime(a.time));
  }
  function role(data,edits) {
    const trace=traceOf(data,"M1");
    const agreed=trace && history(trace,edits).find(x=>x.box===0 && x.businessRole==="inquiryHandling");
    return agreed?.status==="done" && typeof agreed.result==="string" ? agreed.result.trim() : "";
  }
  return {summary,traceOf,history,role};
})();
