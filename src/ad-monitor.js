  // 과·업무방의 비공개 미리보기만 사용한다. 과 완료 여부는 광고 상태가 아니다.
  const adMonitor = (() => {
    const capture = "- [광고 모니터] 실제 광고 화면을 작업할 때 미리보기·변경 전후·게시 결과·막힌 지점마다 해당 광고 이름과 상태가 보이는 영역만 즉시 캡처해 지정된 결과 폴더에 ‘시각 광고명 단계.png’로 남긴다. 다른 창, 로그인·인증·결제, 계정·고객 정보는 제외한다. 안전한 부분만 저장할 수 없거나 화면 없는 조회면 캡처를 생략하고 확인 시각·근거·이유를 글로 남긴다. 캡처 때문에 변경·게시를 다시 하지 않는다.";
    const rule = capture + "\n- 과 대화에서 캡처는 과정.md steps의 해당 files에 연결한다. 광고 준비·변경·점검 때 과정.md 최상위 ads 배열에 광고별 최신 상태를 갱신한다. 형식 {name:광고명,state:준비 중|심사 중|게시 확인|노출 확인|중지|반려|미확인,time:한국 YYYY-MM-DD HH:MM,result:소재·실제 확인값 한 문장,file:상태 증거 파일명,verified:true,images:[같은 광고 소재 또는 캡처 파일명]}. 모두 이 과 폴더 바로 아래 파일. 다른 광고·과거 steps와 checks는 보존한다. 상태가 다르면 광고별로 나눈다. 매체에서 해당 광고를 재조회한 화면이나 조회 보고서가 있어야 verified:true. 게시 완료가 명시된 경우만 게시 확인, 실제 노출 실적은 기간을 적고 노출 확인, 게재 가능·저장·승인·업무 완료는 노출이 아니다. 초안은 준비 중, 확인 못 하면 미확인과 verified:false. 모니터 기록은 게시 승인이 아니다.";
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
    const posted = a => ["게시 확인","노출 확인"].includes(a.state);
    const label = t => (PLAN.channels[t.track]?.short || track(t.track).name) + " · " + t.id;
    const link = t => '<a class="am-link" href="#monitor/' + esc(t.id) + '">광고 모니터</a>';
    function shortcut(t) {
      const ads = records(t).sort(byTime), a = ads[0];
      return '<a class="am-short" href="#monitor/' + esc(t.id) + '"><b>광고 모니터 ↗</b><span>' +
        esc(ads.length > 1 ? "광고 " + ads.length + "건 · 게시·노출 확인 " + ads.filter(posted).length : a ? a.state + " · " + a.title : "작업 화면과 전체 진행 보기") + '</span></a>';
    }
    let mode = "all", lesson = "", limit = 6, mediaReady = false, failed = false;
    const root = $("am-content");
    window.BRAINY?.saver?.onChange(st => {
      $("am-saver").hidden = !st.on;
    });
    function sync(at,cache,error) {
      failed = !!error;
      if (!error) mediaReady = true;
      $("am-sync").textContent = error ? "갱신 실패 · 마지막 기록만 보여요. 새로고침해 주세요." :
        (cache ? "지난 화면 · " : "") + "결과 폴더 동기화 " + date(at) + " · 한국 시간";
    }
    function activity(t) {
      const rows = adTraceRows(t).map(r => adRecord(t,r)).reverse().sort(byTime);
      const row = rows[0], k = firstOpenCrit(t), next = k && adOpenItem(t,k,adTrace(t));
      const state = adSt(t).k;
      return {t,row,next,state,time:row?.time,active:state === "run" || !!adLive(t.id)};
    }
    function running(t) {
      const rooms = [{key:t.id,r:null},...adRoomsOf(t)];
      return rooms.map(({key,r}) => {
        const s = r ? WT.state(adRoomTalk(key),null) : adSt(t), live = adLive(key);
        if (!live && s.k !== "run") return "";
        const last = (live?.st || s.ai?.steps || []).at(-1);
        const action = last ? WT.act(last,true,adToolName) : live?.doing || "시작 준비 중";
        return '<a href="' + go(t,r) + '"><b>작업 중 · ' + esc(t.id + " " + (r ? r.label : name(t))) + '</b><span>' + esc(action) + ' →</span></a>';
      }).join("");
    }
    function shots(t) {
      const result = [];
      for (const room of [null,...ADRV.ROOMS]) {
        const files = adMedia(t,room).filter(safeImage);
        for (const file of files) result.push({file,t,room,time:file.at});
      }
      return result;
    }
    function go(t,room) {
      return '#book/' + esc(t.id) + (room ? '/wk/' + esc(room.id) : '');
    }
    function card(a,files) {
      const {t,title,state,time,proof,pics} = a;
      const images = pics.map(f => {
        const index = files.push(f)-1;
        return '<button type="button" data-lb="am-ads|' + index + '" aria-label="' + esc(WM.nameOf(f)) + ' 크게 보기"><img loading="lazy" src="' + esc(f.url) + '" alt="' + esc(WM.nameOf(f)) + '"></button>';
      }).join("");
      const id = proof ? files.indexOf(proof) : -1;
      const detail = proof ? '<button type="button" data-lb="am-ads|' + (id < 0 ? files.push(proof)-1 : id) + '">' + (state === "미확인" ? "기록 파일 보기" : "근거 보기") + '</button>' : '<span class="muted">확인 근거 없음</span>';
      return '<article class="am-card"><div class="am-meta"><strong class="' + (posted(a) ? 'am-ok' : '') + '">' + esc(state) + '</strong>' + esc(label(t)) + '</div><h3>' + esc(title) + '</h3>' +
        (images ? '<div class="am-pics">' + images + '</div>' : '') +
        '<p>' + esc(state === "미확인" ? "게시 여부를 확인할 근거가 부족해요." : a.result) + '</p><small>' + esc(date(time)) + (images ? ' · 소재 및 화면' : ' · 캡처 없음') + '</small>' +
        '<div class="am-actions">' + detail + '<a href="' + go(t) + '">과 대화 →</a></div></article>';
    }
    function paint() {
      if (!PLAN || view() !== "monitor") return;
      const chosen = taskBy(lesson), tasks = lesson ? (chosen ? [chosen] : []) : TASKS;
      const ads = tasks.flatMap(records).sort(byTime).sort((a,b)=>Number(posted(b))-Number(posted(a)));
      const visible = ads.filter(a => mode === "all" || (mode === "posted" ? posted(a) : !posted(a)));
      const work = tasks.map(activity).sort(byTime).sort((a,b)=>Number(b.active)-Number(a.active));
      const stills = tasks.flatMap(shots).sort(byTime);
      const files = [], count = ads.filter(posted).length;
      const button = (k,text) => '<button type="button" data-am="' + k + '" aria-pressed="' + (k===mode) + '">' + text + '</button>';
      const head = lesson ? '<div class="am-scope"><a href="#monitor">← 전체 광고</a><b>' + esc(chosen ? name(chosen) : "과를 찾지 못했어요") + '</b></div>' : "";
      const tabs = '<div class="am-tabs" role="group" aria-label="광고 기록 거르기">' + button("all","전체 " + ads.length) + button("posted","게시·노출 확인 " + count) + button("other","그 외 " + (ads.length-count)) + '</div>';
      const empty = lesson && !chosen ? "전체 광고로 돌아가서 과를 다시 골라 주세요." : !mediaReady ? (failed ? "기록을 못 받았어요." : "결과 폴더를 확인하고 있어요.") :
        (mode !== "all" ? '이 상태의 기록이 없어요. <button type="button" data-am="all">전체 보기</button>' : '아직 광고별 기록이 없어요. 아래에서 과별 작업을 확인하세요.');
      const cards = visible.map(a=>card(a,files)).join("");
      const list = work.map(({t,state,active,row,next}) =>
        '<li><div class="am-meta"><b>' + esc(active ? "작업 중" : state==="mine" ? "내 차례" : "과 · " + stateOf(t.id)) + '</b>' + esc(row ? date(row.time) : "기록 없음") + '</div>' +
        '<a href="' + go(t) + '">' + esc(t.id + " " + name(t)) + ' →</a>' +
        (row ? '<p>' + esc(row.title) + '</p>' : '') + (next ? '<p class="muted">다음 · ' + esc(next.todo) + '</p>' : '') + '</li>').join("");
      const gallery = stills.slice(0,limit).map(({file,t,room,time},i) =>
        '<div><button type="button" data-lb="am-shots|' + i + '"><img loading="lazy" decoding="async" src="' + esc(file.url) + '" alt=""><b>' + esc(WM.nameOf(file)) + '</b></button>' +
        '<a href="' + go(t,room) + '">' + esc(t.id + (room ? " · "+room.label : "") + " · " + date(time)) + ' →</a></div>').join("");
      const current = tasks.map(running).join("");
      const html = head + (current ? '<div class="am-current">' + current + '</div>' : '') + '<div class="am-grid"><section><h3>광고별 마지막 확인</h3>' + tabs +
        '<p class="small muted">기록 시점의 상태예요. 현재 노출 여부는 달라질 수 있어요.</p>' +
        (cards ? '<div class="am-cards">' + cards + '</div>' : '<p class="am-empty">' + empty + '</p>') +
        '<h3>과별 진행 · ' + tasks.length + '</h3><ul class="am-work">' + list + '</ul></section>' +
        '<section><h3>작업 화면·소재 ' + stills.length + '</h3><p class="small muted">저장된 순서예요. 누르면 크게 볼 수 있어요.</p>' +
        (gallery ? '<div class="am-gallery">' + gallery + '</div>' : '<p class="am-empty">보여줄 화면이 아직 없어요.</p>') +
        (stills.length > limit ? '<button type="button" data-am="more">이전 화면 더 보기 · ' + (stills.length-limit) + '장 남음</button>' : '') + '</section></div>';
      if (root._html === html) return;
      const focus = root.contains(document.activeElement) && document.activeElement.dataset.am;
      WM.lists["am-ads"] = files;
      WM.lists["am-shots"] = stills.map(s=>s.file);
      root.innerHTML = root._html = html;
      if (focus) root.querySelector('[data-am="'+focus+'"]')?.focus({preventScroll:true});
    }
    root.addEventListener("click", e => {
      const k = e.target.closest("[data-am]")?.dataset.am;
      if (!k) return;
      if (k === "more") limit += 12; else mode = k;
      paint();
    });
    root.addEventListener("error",e=>{
      if (e.target.tagName !== "IMG") return;
      const b = e.target.closest("button");
      b.disabled = true; b.textContent = "화면을 불러오지 못했어요. 새로고침해 주세요.";
    },true);
    function route() {
      if (view() !== "monitor") return;
      lesson = location.hash.split("/")[1] || "";
      try { lesson = decodeURIComponent(lesson); } catch { /* 잘못된 주소는 없는 과 안내 */ }
      mode = "all"; limit = 6; paint();
    }
    return {route,paint,sync,rule,capture,link,shortcut};
  })();
