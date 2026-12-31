// 광고 실습과 사업 관제에서 같은 원본·정정·동기화 대기·보류를 판정한다.
  function adTime(s) {
    if (!s) return 0;
    return Date.parse(/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d$/.test(s) ? s.replace(" ","T")+":00+09:00" : s) || 0;
  }
  function adRecordKey(r) {
    return r.id ? JSON.stringify(["step",r.id,r.box]) : JSON.stringify(["step",r.time || "",r.box ?? "",r.title,r.time ? "" : r.files || []]);
  }
  function adChecked(k, work, dataAt) {
    const mark = work?.adChecks?.[k.box], step = work?.synced===false ? work.steps?.[k.box] : undefined;
    if (typeof step === "boolean") return step;
    // 맥이 보낸 새 노트가 도착할 때까지만 내 체크를 먼저 보여 준다.
    if (mark && adTime(dataAt) <= adTime(mark.sourceAt || mark.at)) return mark.done;
    return !!k.done;
  }
  function adCurrentOpen(k,trace,edit,fileTime) {
    const rows = trace.open;
    const x = (Array.isArray(rows) ? rows : []).filter(o => o && o.box === k.box &&
      (!o.criterion || o.criterion === k.t || o.criterion === edit?.text) &&
      ["lack","todo"].every(f => typeof o[f] === "string" && o[f].trim())).sort((a,b)=>adTime(a.at)-adTime(b.at)).pop();
    // 뒤에 정리한 과정에서 이 기준을 뺐다면 이전에 고친 안내를 되살리지 않는다.
    if (!x && Array.isArray(rows) && edit?.open?.hadSource &&
        adTime(fileTime()) > adTime(edit.open.at)) return;
    const current = edit?.open && adTime(edit.open.at) >= adTime(x?.at) ? edit.open : x;
    // 닫힌 옛 기준이나 시각 없는 메모는 보류 근거로 쓰지 않는다.
    if ((current?.decision || current?.status) === "보류" &&
        (!adTime(current.at) || current.criterion !== (edit?.text || k.t))) return;
    return current;
  }
