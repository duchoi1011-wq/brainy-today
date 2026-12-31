  // 과·업무방의 비공개 미리보기만 사용한다. 과 완료 여부는 광고 상태가 아니다.
  const adWorkLog = (() => {
    const capture = "- [이 실습에서 한 일] 광고 실습에서 설정·조회·비교·저장 전후·게시 결과·막힌 지점마다 판단에 필요한 항목 이름과 상태·수치가 함께 읽히는 부분만 즉시 캡처해 지정된 결과 폴더에 ‘시각 작업 화면 단계.png’로 남긴다. 소재 사진은 구분한다. 표나 보고서 등 확인할 서면 자료는 앱에서 바로 읽도록 핵심 수치·기간·판단할 내용을 담은 .md도 저장한다. 다른 창, 로그인·인증·결제, 계정·고객 정보는 제외한다. 안전한 부분만 저장할 수 없거나 화면 없는 조회면 캡처를 생략하고 확인 시각·근거·이유를 글로 남긴다. 캡처 때문에 변경·게시를 다시 하지 않는다. 이번에 직접 한 일만 report.done에 단계별 {part,what,files}로 남긴다. part에는 어디서 무엇을 했는지 쉬운 말로 한 문장만 쓴다. what은 캡처나 자료에서 무엇을 확인하면 되는지 쉬운 한 문장으로 쓴다. files는 이 단계의 캡처·글 파일명만 쓴다. 제안·아직 할 일·사용자가 한 일은 직접 한 일로 쓰지 않는다.";
    const rule = capture + "\n- 과 대화에서 핵심 화면과 확인할 문서를 작업 직후 과정.md steps의 같은 단계 files에 연결한다. 핵심 캡처 파일명은 그 단계 screens 배열에도 우선순위대로 적는다(소재 사진 제외). 파일을 열어 실제 내용과 연결을 대조한다. 업로드 대기 중에도 결과를 알 수 있게 각 단계에 by(Brainy 또는 동욱), box, time, page, result를 정확히 적는다. 작업 모니터에서 캡처 바로 위에 보이는 action에는 실제 한 일을 쉬운 한 문장으로 쓴다. 예를 들어 「캠페인 이름과 하루 예산을 입력했어요」처럼 대상과 행동이 드러나게 쓴다. 입력·저장·게시·조회는 구분하고, result에는 그 자료로 확인한 결과를 적는다. 이전 작업을 다시 정리할 때 기존 캡처와 파일을 사용하고 없는 화면을 지어내지 않는다. 지난 답에 뒤늦게 근거를 붙일 때에는 그 답과 작업을 직접 대조하고 해당 단계에 replyAt(원래 답의 at 원문), replyPart(그 답의 done.part 원문)를 함께 적는다. 확인하지 못하면 추측해서 넣지 않는다. 사용자가 결정한 내용과 내가 적용한 결과를 따로 쓴다. 광고 준비·변경·점검 때 과정.md 최상위 ads 배열에 광고별 최신 상태를 갱신한다. 형식 {name:광고명,state:준비 중|심사 중|게시 확인|노출 확인|중지|반려|미확인,time:한국 YYYY-MM-DD HH:MM,result:소재·실제 확인값 한 문장,file:상태 증거 파일명,verified:true,images:[같은 광고 소재 또는 캡처 파일명]}. 모두 이 과 폴더 바로 아래 파일. 다른 광고·과거 steps와 checks는 보존한다. 상태가 다르면 광고별로 나눈다. 매체에서 해당 광고를 재조회한 화면이나 조회 보고서가 있어야 verified:true. 게시 완료가 명시된 경우만 게시 확인, 실제 노출 실적은 기간을 적고 노출 확인, 게재 가능·저장·승인·업무 완료는 노출이 아니다. 초안은 준비 중, 확인 못 하면 미확인과 verified:false. 실습 기록은 게시 승인이 아니다.";
    const nfc = s => String(s || "").normalize("NFC");
    const date = value => adTime(value) ? new Date(adTime(value) + 32400000).toISOString().slice(0,16).replace("T"," ") : "시각 미확인";
    const byTime = (a,b) => adTime(b.time) - adTime(a.time);
    const safeImage = f => f?.k === "img" && /^https:\/\//i.test(f.url) &&
      !/로그인|본인 확인|인증|결제|충전|비밀번호|초대|권한 승인|사람 목록|계정 (선택|설정)/.test(nfc(f.p));
    function records(t) {
      const raw = adTrace(t).ads;
      const newest = new Map();
      for (const row of Array.isArray(raw) ? raw : []) {
        if (typeof row?.name !== "string" || !row.name.trim()) continue;
        const key = nfc(row.name.trim());
        if (adTime(newest.get(key)?.time) > adTime(row.time)) continue;
        const file = adTraceFile(t,row.file);
        const proof = file && (safeImage(file) || (file.k === "md" && (file.x || file.t || "").trim() && !WM.isLog(file)));
        const verified = !!(proof && row.verified === true && typeof row.result === "string" && row.result.trim() &&
          /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(row.time) && adTime(row.time) && date(row.time) === row.time && adTime(row.time) <= Date.now());
        const state = row.state === "준비 중" || (verified && ["심사 중","게시 확인","노출 확인","중지","반려"].includes(row.state)) ? row.state : "미확인";
        const pics = (Array.isArray(row.images) ? row.images : []).map(p => adTraceFile(t,p)).filter(safeImage);
        if (safeImage(file) && !pics.includes(file)) pics.push(file);
        newest.set(key,{t,title:key,state,time:row.time,result:row.result,proof:proof ? file : null,pics});
      }
      return [...newest.values()];
    }
    // 완료 기준이나 답에 적힌 경로만 쓴다. 다른 과·업무방이나 비슷한 이름의 파일로 대체하지 않는다.
    const array = v => Array.isArray(v) ? v : [];
    const paths = row => array(row.files).filter(f => typeof f === "string" && f && !/(^|\/)(과정|진행)\.md$/.test(nfc(f)));
    // 한 일과 상태는 항상 보인다. 근거가 있는 경우만 사진·자료와 설명을 한 번에 연다.
    function readable(f) {
      return f && (safeImage(f) || (f.k === "md" && (f.x || f.t)?.trim()) ||
        (["html","pdf","vid"].includes(f.k) && /^https:\/\//i.test(f.url)));
    }
    function evidence(files, key, description, missing=false, optional=false, direct=false, subject="") {
      const available = [...new Set(files)].filter(readable);
      const note = missing || available.length < new Set(files.filter(Boolean)).size ?
        '<small>아직 열 수 없는 자료가 있어요.'+(direct && saver ? ' 데이터 절약 중에는 새 캡처와 문서가 늦게 도착할 수 있어요.' : '')+'</small>' : "";
      const caption = description ? '<p>'+esc(description)+'</p>' : "";
      if (!available.length && (optional || !caption)) return optional ? "" : note;
      const id = "proof|" + key;
      WM.lists[id] = direct && subject ? available.map(f=>labelled(f,subject)) : available;
      const pics = available.filter(f=>f.k==="img").length, docs = available.length-pics;
      const label = [pics && "캡처·사진 "+pics+"장",docs && "자료 "+docs+"개"].filter(Boolean).join(" · ") || "짧은 설명";
      const media = available.map((f,i) =>
        '<button type="button" data-lb="' + esc(id) + '|' + i + '">' +
        (f.k === "img" ? '<img loading="lazy" decoding="async" src="' + esc(f.url) + '" alt="">' : '') +
        '<span>' + esc(WM.nameOf(f)) + ' 보기</span></button>').join("");
      if (direct) return '<div class="ae-direct" data-fold-key="'+esc(id)+'">'+caption+
        (media ? '<div class="ae-files">'+media+'</div>' : '')+note+'</div>';
      return '<details class="ae-proof" data-fold-key="'+esc(id)+'"><summary><span>'+esc(label)+'</span>'+
        '<span class="ae-toggle" aria-hidden="true"><span>펼치기</span><span>접기</span></span></summary>'+
        caption+(media ? '<div class="ae-files">'+media+'</div>' : '')+note+'</details>';
    }
    const excluded = row => /^(cancelled|canceled|취소|제외)$/i.test(row.status || "");
    const stamp = time => time && (/^\d{4}-\d\d-\d\d$/.test(time) ? time : date(time));
    function pageLink(page) {
      if (typeof page!=="string" || !/^https:\/\/[^\s]+$/i.test(page)) return "";
      try {
        const url = new URL(page);
        if (url.username || url.password || url.protocol!=="https:") return "";
        return '<a class="ae-origin" href="'+esc(url.href)+'" target="_blank" rel="noopener noreferrer">'+esc(url.hostname)+'에서 원래 페이지 열기 ↗</a>';
      } catch { return ""; }
    }
    function action(row) {
      return (typeof row.action==="string" && row.action.trim()) || row.title || row.result || "관련 자료";
    }
    const labelled = (file, title) => ({...file,n:title+" · "+WM.nameOf(file)});
    const actor = row => row.by==="동욱" ? "내가 한 일" : row.by || "한 일";
    const subject = row => actor(row)+" · "+action(row);
    function heading(row) {
      const meta = [actor(row),stamp(row.time)].filter(Boolean).join(" · ");
      return '<small>'+esc(meta)+'</small><h3>'+esc(action(row))+'</h3>';
    }
    function entry(row, media, key, folder, direct=false) {
      const base = nfc(folder);
      const relative = p => nfc(p).startsWith(base) ? nfc(p).slice(base.length) : nfc(p);
      const wanted = paths(row);
      const files = wanted.map(p => media.find(f => relative(f.p) === relative(p))).filter(Boolean);
      const origin = direct && !excluded(row) ? pageLink(row.page) : "";
      const status = excluded(row) ? "제외" : ({blocked:"막힘",waiting:"확인 대기",pending:"대기",done:"완료"})[row.status] || row.status;
      const meta = [stamp(row.time),direct && row.by ? actor(row) : row.by,status,origin ? "" : row.page].filter(Boolean).join(" · ");
      return '<li><b>'+esc(direct ? action(row) : row.title || row.result || "관련 자료")+'</b>'+
        (meta ? '<small>'+esc(meta)+'</small>' : '') +
        evidence(files,key,row.title && row.result,files.length < wanted.length,false,direct,subject(row))+origin+'</li>';
    }
    function turn(report,media,key,time,recent=[],folder,steps=[]) {
      const rows = array(report?.done).filter(Boolean).map(d => {
        // 지난 답에 나중에 연결한 증거는 시각과 작업명이 모두 일치해야 한다.
        const linked = d.part ? array(steps).filter(r=>r?.replyAt && r.replyAt===time && r.replyPart===d.part) : [];
        return {title:d.part,result:typeof d==="string" ? d : d.what,
          files:[...new Set([...paths(d),...linked.flatMap(paths)])]};
      }).filter(r=>r.title || r.result || paths(r).length);
      const extra = rows.some(r=>r.files.length) ? "" : evidence(recent.filter(f=>nfc(f.p)!==AD_TRACE),key+"|recent","같은 시간에 저장된 자료예요.",false,true);
      if (!rows.length && !extra) return "";
      return '<div class="ad-ref ae-reply">'+(rows.length ? '<ol>'+
        rows.map((r,i)=>entry(r,media,key+"|"+i,folder)).join("")+'</ol>' : '')+extra+'</div>';
    }
    function timeline(t,rows,key,direct=false) {
      const media = adMedia(t);
      return '<ol>'+rows.map(row=>entry(row,media,key+"|row|"+(row.editKey || adRecordKey(row)),undefined,direct)).join("")+'</ol>';
    }
    function history(t,rows,key,label,direct=false) {
      const work = rows.filter(r=>!excluded(r)), removed = rows.filter(excluded);
      const current = work.length ? (label ? '<small>'+label+' '+work.length+'건</small>' : '')+timeline(t,work,key,direct) : '';
      return current+(removed.length ? '<details><summary>제외한 기록 '+removed.length+'건</summary>'+timeline(t,removed,key,direct)+'</details>' : '');
    }
    function section(t,box,rows) {
      const key = "step|"+t.id+"|"+box;
      rows = rows.filter(r => r.status !== "planned");
      if (!rows.length) return "";
      return '<div class="ad-ref">'+history(t,rows.slice().reverse().sort(byTime),key,box==="other"?"기타 작업":"이 단계에서 한 일")+
        '<button type="button" class="btn ae-replay" data-ad-map="' + esc(t.id) + '" data-ref="' + esc(box) + '">단계별 재생·기록 수정</button></div>';
    }
    let lastSync = "", saver = false;
    function sync(at,cache,error) {
      lastSync = error ? "동기화 실패 · 이전 기록일 수 있어요." : (cache ? "지난 화면 · " : "") + (at ? "자료 동기화 " + date(at) : "");
      if (error && PLAN) { WT.paint(); if (typeof adUnit!=="undefined") adUnit.refresh(); }
    }
    window.BRAINY?.saver?.onChange(st => {
      if (saver === st.on) return;
      saver = st.on;
      if (PLAN) { WT.paint(); if (typeof adUnit!=="undefined") adUnit.refresh(); }
    });
    // 글이 새로 쌓여도 선택한 기준의 최근 화면과 서면 자료를 먼저 찾을 수 있게 한다.
    function highlights(t, rows, key, ads) {
      const media = new Map(adMedia(t).map(f=>[nfc(f.p),f]));
      const assets = new Set(ads.flatMap(a=>a.pics));
      const shots = new Map();
      let docRow, latest;
      const docs = new Map();
      for (const r of rows) {
        if (excluded(r)) continue;
        latest ||= r;
        const files = paths(r).map(p=>media.get(nfc(p))).filter(readable);
        const doc = files.find(f=>f.k==="md");
        if (doc) { docs.set(r,doc); docRow ||= r; }
        // 새 기록은 지정한 화면만, 이전 기록은 소재를 제외한 연결 사진만 사용한다.
        const screens = Array.isArray(r.screens) ? r.screens.map(p=>media.get(nfc(p))).filter(f=>files.includes(f)) :
          files.filter(f=>/작업 화면|캡처/.test(nfc(f.p)) || (!assets.has(f) && !/소재|대표 사진|초안/.test(nfc(f.p))));
        for (const f of screens) if (safeImage(f) && !shots.has(f)) shots.set(f,r);
      }
      if (!latest) return "";
      const list = [...shots.keys()], first = list[0], row = shots.get(first) || latest;
      const id = "focus|"+key;
      // 확대 창에서도 넘긴 사진에 맞는 행동을 읽는다. 공유 미리보기 원본은 유지한다.
      WM.lists[id] = list.map(f=>labelled(f,subject(shots.get(f))));
      function documentButton(r) {
        const file = docs.get(r);
        if (!file) return "";
        const name = id+(r===row ? "|related" : "|doc");
        WM.lists[name] = [labelled(file,subject(r))];
        return '<button type="button" class="ae-doc" data-lb="'+esc(name)+'|0">'+esc(WM.nameOf(file))+' 읽기</button>';
      }
      const preview = first ? '<button type="button" class="ae-screen" data-lb="'+esc(id)+'|0">'+
        '<img decoding="async" src="'+esc(first.url)+'" alt=""><span>'+esc(WM.nameOf(first))+' · 크게 보기'+
        (list.length>1 ? ' (이 기준 전체 '+list.length+'장)' : '')+'</span></button>' : "";
      const result = row.result && row.result!==action(row) ? '<p>'+esc(row.result)+'</p>' : "";
      return '<section class="ad-ref ae-focus">'+heading(row)+preview+result+
        (docRow!==row && docs.get(row)===docs.get(docRow) ? "" : documentButton(row))+
        (!first ? '<small>이 기준에서 볼 수 있는 작업 화면이 아직 없어요.</small>' : '')+
        (docRow && docRow!==row ? '<div class="ae-also">'+heading(docRow)+documentButton(docRow)+'</div>' : '')+'</section>';
    }
    function lesson(t, popup=false, box, detail="") {
      const groups = popup && box!=null ? adReferences(t) : null;
      const recent = list => (list || []).filter(r=>!/^(planned|계획|예정|미시작)$/i.test(r.status)).reverse().sort(byTime);
      const rows = !popup ? [] : recent(groups ? groups[box] : adTraceRows(t).map(r=>adRecord(t,r)));
      const other = recent(groups?.other);
      const ads = records(t).sort(byTime);
      const key = (popup?"unit|":"lesson|")+t.id;
      const summary = ads.map(a => {
        const id = key+"|ad|"+a.title;
        const description = a.state==="미확인" ? "게시 여부를 확인할 근거가 부족해요." : a.result;
        return '<div class="ae-ad"><b>'+esc(a.state+" · "+a.title)+'</b><small>'+esc(date(a.time))+
          '</small>'+evidence([...a.pics,a.proof],id,description,false,false,popup,a.title)+'</div>';
      }).join("");
      const notice = [lastSync,saver ? "절약 중에는 새 캡처 업로드가 멈춰요." : ""].filter(Boolean).join(" · ");
      // 진행 칸의 작업은 아래 완료 기준별로 한 번만 그린다.
      if (!popup && !summary) return notice ? '<small class="muted">'+esc(notice)+'</small>' : "";
      const syncText = notice ? '<small>'+esc(notice)+'</small>' : "";
      if (!popup) return '<div class="ad-ref">'+summary+syncText+'</div>';
      const related = rows.length ? history(t,rows,groups ? key+"|"+box : key,"",true) : '<p>아직 단계별 작업 기록이 없어요.</p>';
      return highlights(t,rows,key+"|"+box,ads)+detail+'<h3>'+(groups?"이 기준에서 한 일과 근거":"단원에서 한 일과 근거")+'</h3><div class="ad-ref">'+related+'</div>'+
        '<div class="au-wide ad-ref">'+(summary ? '<h3>단원 전체 광고 상태</h3>'+summary : '')+
        (other.length ? '<h3>기준이 지정되지 않은 기록</h3>'+history(t,other,key+"|other","",true) : '')+syncText+'</div>';
    }
    // 마지막 답은 입력칸에 가려지기 쉽다. 사용자가 펼친 칸 안에서만 필요한 만큼 옮긴다.
    document.addEventListener("click", e => {
      const detail = e.target.closest(".ad-ref summary")?.parentElement;
      const box = detail?.closest(".ad-ref>ol,#wt-msgs,#wt-side");
      if (!box || detail.open) return;
      requestAnimationFrame(() => {
        if (!detail.open || !detail.isConnected) return;
        const panes = new Set([box,detail.closest("#wt-msgs,#wt-side")]);
        for (const pane of panes) {
          if (!pane || pane.scrollHeight<=pane.clientHeight) continue;
          const b = pane.getBoundingClientRect(), d = detail.getBoundingClientRect();
          if (d.bottom > b.bottom && d.top > b.top + 4)
            pane.scrollTop += Math.min(d.top-b.top-4, d.bottom-b.bottom+8);
        }
      });
    });
    document.addEventListener("error",e=>{
      const b = e.target.tagName === "IMG" && e.target.closest(".ae-files button,.ae-screen");
      if (b) { b.disabled=true; b.textContent="사진을 불러오지 못했어요. 새로고침해 주세요."; }
    },true);
    return {turn,section,lesson,sync,capture,rule,excluded};
  })();
