  // 과·업무방의 비공개 미리보기만 사용한다. 과 완료 여부는 광고 상태가 아니다.
  const adWorkLog = (() => {
    const capture = "- [이 실습에서 한 일] 실제 광고 화면을 작업할 때 미리보기·변경 전후·게시 결과·막힌 지점마다 해당 광고 이름과 상태가 보이는 영역만 즉시 캡처해 지정된 결과 폴더에 ‘시각 광고명 단계.png’로 남긴다. 다른 창, 로그인·인증·결제, 계정·고객 정보는 제외한다. 안전한 부분만 저장할 수 없거나 화면 없는 조회면 캡처를 생략하고 확인 시각·근거·이유를 글로 남긴다. 캡처 때문에 변경·게시를 다시 하지 않는다. 이번에 직접 한 일만 report.done에 단계별 {part,what,files}로 남긴다. what은 실제 조치와 확인 결과, files는 이 단계의 캡처·글 파일명만 쓴다. 제안·아직 할 일·사용자가 한 일은 직접 한 일로 쓰지 않는다.";
    const rule = capture + "\n- 과 대화에서 캡처는 과정.md steps의 해당 단계 files에 연결하고 각 단계에 by(Brainy 또는 동욱), box, time, page, result를 정확히 적는다. 사용자가 결정한 내용과 내가 적용한 결과를 따로 쓴다. 광고 준비·변경·점검 때 과정.md 최상위 ads 배열에 광고별 최신 상태를 갱신한다. 형식 {name:광고명,state:준비 중|심사 중|게시 확인|노출 확인|중지|반려|미확인,time:한국 YYYY-MM-DD HH:MM,result:소재·실제 확인값 한 문장,file:상태 증거 파일명,verified:true,images:[같은 광고 소재 또는 캡처 파일명]}. 모두 이 과 폴더 바로 아래 파일. 다른 광고·과거 steps와 checks는 보존한다. 상태가 다르면 광고별로 나눈다. 매체에서 해당 광고를 재조회한 화면이나 조회 보고서가 있어야 verified:true. 게시 완료가 명시된 경우만 게시 확인, 실제 노출 실적은 기간을 적고 노출 확인, 게재 가능·저장·승인·업무 완료는 노출이 아니다. 초안은 준비 중, 확인 못 하면 미확인과 verified:false. 실습 기록은 게시 승인이 아니다.";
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
    function attachments(files, key) {
      const available = [...new Set(files)].filter(f => f && (safeImage(f) || (f.k === "md" && (f.x || f.t)) ||
        (["html","pdf","vid"].includes(f.k) && /^https:\/\//i.test(f.url))));
      if (!available.length) return "";
      const id = "proof|" + key;
      WM.lists[id] = available;
      return '<div class="ae-files">' + available.map((f,i) =>
        '<button type="button" data-lb="' + esc(id) + '|' + i + '">' +
        (f.k === "img" ? '<img loading="lazy" decoding="async" src="' + esc(f.url) + '" alt="">' : '') +
        '<span>' + esc(WM.nameOf(f)) + ' 보기</span></button>').join("") + '</div>';
    }
    function disclosure(key, title, body, cls, preview="") {
      return '<details class="' + cls + '" data-fold-key="' + esc(key) + '"><summary>' +
        '<span class="ae-label">' + esc(title) + '</span>' +
        '<span class="ae-toggle" aria-hidden="true"><span>펼치기</span><span>접기</span></span>' +
        (preview ? '<small>' + esc(preview) + '</small>' : '') + '</summary>' + body + '</details>';
    }
    function entry(row, media, key, folder, compact=true) {
      const base = nfc(folder);
      const relative = p => nfc(p).startsWith(base) ? nfc(p).slice(base.length) : nfc(p);
      const wanted = paths(row);
      const files = wanted.map(p => media.find(f => relative(f.p) === relative(p))).filter(Boolean);
      const stamp = row.time && (/^\d{4}-\d\d-\d\d$/.test(row.time) ? row.time : date(row.time));
      const status = ({blocked:"막힘",waiting:"확인 대기",planned:"예정",pending:"대기",done:"완료"})[row.status] || row.status;
      const meta = [stamp,row.by,status].filter(Boolean).join(" · ");
      const proof = attachments(files,key);
      const longText = compact && !row.title && row.result?.length > 40;
      const title = row.title || (longText ? row.result.slice(0,36)+"…" : row.result) || "관련 자료";
      const detail = (meta ? '<small>' + esc(meta) + '</small>' : '') +
        (row.page ? '<div class="ae-page">' + esc(row.page) + '</div>' : '') +
        ((row.title || longText) && row.result ? '<p>' + esc(row.result) + '</p>' : '') + proof +
        (wanted.length && (!proof || files.length < wanted.length) ? '<small>아직 열 수 없는 자료가 있어요.</small>' : '');
      const item = compact && detail ? disclosure(key, title, detail, "ae-item") : '<b>' + esc(title) + '</b>' + detail;
      return '<li>' + item + '</li>';
    }
    function fold(key,title,body,preview) {
      return disclosure(key,title,body,"ad-ref",preview);
    }
    function turn(report,media,key,time,recent=[],folder) {
      const rows = array(report?.done).filter(Boolean).map(d => ({
        title:d.part, result:typeof d === "string" ? d : d.what, files:d.files
      })).filter(r=>r.title || r.result || paths(r).length);
      const linked = rows.some(r => paths(r).length);
      const extra = linked ? "" : attachments(recent.filter(f=>nfc(f.p)!==AD_TRACE),key+"|recent");
      if (!rows.length && !extra) return "";
      const body = rows.map((r,i)=>entry(r,media,key+"|"+i,folder,rows.length > 1)).join("");
      return fold("reply|"+key,rows.length ? "이번에 한 일 " + rows.length + "건" : "같은 시간에 저장된 자료",
        '<small>' + esc(date(time)) + '</small><ol>' + body + '</ol>' +
        (extra && rows.length ? '<small>같은 시간에 저장된 자료</small>' : "") + extra);
    }
    function timeline(t,rows,key) {
      const media = adMedia(t);
      const items = rows.map(row => entry(row,media,key+"|row|"+(row.editKey || adRecordKey(row)), "", rows.length > 1));
      return '<ol>' + items.slice(0,3).join("") + '</ol>' +
        (items.length > 3 ? disclosure(key+"|old","이전 기록 "+(items.length-3)+"건","<ol>"+items.slice(3).join("")+"</ol>","ae-old") : "");
    }
    function section(t,box,rows) {
      const key = "step|"+t.id+"|"+box;
      rows = rows.filter(r => r.status !== "planned");
      if (!rows.length) return "";
      return fold(key,(box === "other" ? "기타 작업 " : "이 단계에서 한 일 ") + rows.length + "건",
        timeline(t,rows.slice().reverse().sort(byTime),key) + '<button type="button" class="btn ae-replay" data-ad-map="' + esc(t.id) + '" data-ref="' + esc(box) + '">단계별 재생·기록 수정</button>');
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
    function lesson(t, popup=false) {
      const rows = adTraceRows(t).map(r=>adRecord(t,r)).filter(r=>r.status !== "planned").reverse().sort(byTime);
      const ads = records(t).sort(byTime);
      const key = (popup?"unit|":"lesson|")+t.id;
      const summary = ads.map(a => {
        const id = key+"|ad|"+a.title;
        const body = '<small>' + esc(date(a.time)) + '</small><p>' +
          esc(a.state==="미확인" ? "게시 여부를 확인할 근거가 부족해요." : a.result) + '</p>' +
          attachments([...a.pics,a.proof],id);
        return disclosure(id, a.state+" · "+a.title, body, "ae-item ae-ad");
      }).join("");
      const notice = [lastSync,saver ? "절약 중에는 새 캡처 업로드가 멈춰요." : ""].filter(Boolean).join(" · ");
      const latest = rows[0];
      const preview = ads.length ? ads[0].state+" · "+ads[0].title+(ads.length>1 ? " 외 "+(ads.length-1)+"건" : "") : latest?.title;
      const body = (notice ? '<small>' + esc(notice) + '</small>' : '') + summary +
        (rows.length ? timeline(t,rows,key) : '<p>아직 단계별 작업 기록이 없어요.</p>');
      if (popup) return '<div class="ad-ref">'+body+'</div>';
      return fold(key,"이 실습에서 한 일" + (rows.length ? " "+rows.length+"건" : ""),body,preview);
    }
    // 마지막 답은 입력칸에 가려지기 쉽다. 사용자가 펼친 칸 안에서만 필요한 만큼 옮긴다.
    document.addEventListener("click", e => {
      const detail = e.target.closest(".ad-ref summary")?.parentElement;
      const box = detail?.closest("#wt-msgs,#wt-side");
      if (!box || detail.open) return;
      requestAnimationFrame(() => {
        if (!detail.open || !detail.isConnected) return;
        const b = box.getBoundingClientRect(), d = detail.getBoundingClientRect();
        if (d.bottom > b.bottom && d.top > b.top + 4)
          box.scrollTop += Math.min(d.top-b.top-4, d.bottom-b.bottom+8);
      });
    });
    document.addEventListener("error",e=>{
      const b = e.target.tagName === "IMG" && e.target.closest(".ae-files button");
      if (b) { b.disabled=true; b.textContent="사진을 불러오지 못했어요. 새로고침해 주세요."; }
    },true);
    return {turn,section,lesson,sync,capture,rule};
  })();
