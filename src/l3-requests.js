// M1 개인정보 요청. 이름, 주소, 메일 본문 없이 접수 시각과 처리 사실만 기록한다.
const REQUESTS = (() => {
  const path = "biz.m1/requests";
  const kinds = ["열람", "정정", "삭제", "처리정지", "기타"];
  const stages = [
    ["오접수", "잘못 등록해 집계에서 제외한 건이에요."],
    ["본인 확인 중", "본인 또는 대리 권한이 확인되기 전에는 자료를 공개하지 마세요.", "본인·대리 권한 확인했어요"],
    ["내부 확인 중", "담당자와 필요한 사항만 확인하세요. 사본 범위와 별도 보존 사유를 구분해요.", "담당자와 확인했어요"],
    ["처리 중", "실제 조치와 남은 자료를 대조하세요. 메타 원본과 상담 사본을 구분해요.", "처리 결과 확인했어요"],
    ["회신 대기", "접수한 Gmail에서 처리 결과와 남은 사항을 확인된 요청자에게 답하세요.", "Gmail 회신 완료 기록"],
    ["회신 완료", "회신까지 기록했어요."]
  ];
  const holds = ["추가 정보 대기","권한 확인 대기","담당자 답변 대기","보존 사유 검토"];
  function local(at) {
    return new Date(Date.parse(at)+32400000).toISOString().slice(0,16);
  }
  function validTime(s) {
    return typeof s==="string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s) &&
      Number.isFinite(Date.parse(s+":00+09:00")) && local(s+":00+09:00")===s;
  }
  function sheet(raw) {
    if (raw===null) return {v:1,rows:[]};
    if (raw?.v!==1 || !Array.isArray(raw.rows)) return null;
    const ids=new Set();
    for (const x of raw.rows) {
      if (!x || !validTime(x.when) || !kinds.includes(x.kind) || !Number.isInteger(x.seq) || x.seq<1 || x.seq>99 || x.id!==x.when+"-"+x.kind+"-"+x.seq || ids.has(x.id) ||
          !Array.isArray(x.log) || !x.log.length || !x.log.every(l=>l && Number.isInteger(l.step) && stages[l.step] &&
          ((l.hold===undefined || l.hold==="") || (l.step>0 && l.step<5 && holds.includes(l.hold))) && typeof l.at==="string" && /^\d{4}-/.test(l.at) && Number.isFinite(Date.parse(l.at)))) return null;
      ids.add(x.id);
    }
    return raw;
  }
  const last = row=>row.log[row.log.length-1];
  const done = row=>last(row).step===stages.length-1;
  function change(raw, action, at) {
    const doc=sheet(raw);
    if (!doc) return {err:"자료 형식을 확인할 수 없어 저장을 중단했어요."};
    const rows=doc.rows.slice();
    if (action.op==="new") {
      const {when,kind,seq=1}=action, id=when+"-"+kind+"-"+seq;
      if (!Number.isInteger(seq) || seq<1 || seq>99) return {err:"같은 시각의 순번을 확인하세요."};
      if (!kinds.includes(kind) || !validTime(when) || when>local(at)) return {err:"받은 시각과 요청 유형을 확인하세요."};
      if (rows.some(x=>x.id===id)) return {err:"이미 등록한 건이에요. 같은 분에 받은 별개의 요청이면 순번을 바꾸세요."};
      rows.unshift({id,when,kind,seq,log:[{at,step:1}]});
    } else {
      const i=rows.findIndex(x=>x.id===action.id), row=rows[i];
      if (!row || action.rev!==row.log.length) return {err:"다른 곳에서 바뀐 건이에요. 최신 기록을 확인하세요."};
      const current=last(row);
      let step=current.step, hold="";
      if (action.op==="restore" && step===0) step=row.log[row.log.length-2]?.step || 1;
      else if (step===0) return {err:"오접수 표시를 먼저 해제하세요."};
      else if (action.op==="exclude" && !current.hold && !done(row)) step=0;
      else if (action.op==="resume" && current.hold) { /* 같은 단계에서 계속 */ }
      else if (current.hold) return {err:"보류를 먼저 해제하세요."};
      else if (action.op==="hold" && holds.includes(action.reason) && !done(row)) hold=action.reason;
      else if (action.op==="back" && step>1) step--;
      else if (action.op==="next" && step>=1 && step<stages.length-2) step++;
      else if (action.op==="replied" && step===stages.length-2) step++;
      else return {err:"현재 단계에서 할 수 없는 변경이에요."};
      rows[i]={...row,log:[...row.log,{at,step,hold}]};
    }
    return {doc:{...doc,rows}};
  }
  return {path,kinds,stages,holds,local,sheet,last,done,change};
})();
