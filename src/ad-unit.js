  function adObstacle(x,r) {
    const closed = /^(done|resolved|완료|해결|해소|보류|제외|취소|cancelled|canceled)$/i;
    const delta = adTime(r?.time)-adTime(x?.at);
    const recent = r && (!x || delta>0);
    const status = recent ? r.status : x?.status || x?.decision;
    // 같은 분에 완료한 하위 단계가 있어도 별도로 남긴 미해결 기준은 끝난 일이 아니다.
    if (closed.test(status) || (delta===0 && /^(resolved|해결|해소)$/i.test(r?.status))) return;
    if (/^(waiting|관찰|대기)$/i.test(status) || (!recent && /^(기다림|wait)$/.test(x?.who))) return;
    const reason = String((recent ? r.result : x?.lack) || "").trim();
    if (!reason || /막힘\s*없|차단\s*해제|해결됐|해결됨|해소됨|필요하지 않|필요 없|실패하지 않/.test(reason)) return;
    if (!/^(blocked|막힘|차단)$/i.test(status)) {
      if (recent || /해결|해소|정상|관찰 중|집계 중/.test(reason)) return;
      const ownerBlocked = /^(me|동욱)$/.test(x?.who) &&
        /누를 수 없|입력해야|진행할 수 없|전송할 수 없|아직 비어 있|직접 확인이 필요/.test(reason);
      if (!ownerBlocked && !/막혔|막혀|차단됨|차단됐|차단했|권한(?:이)?\s*(?:없|부족)|(?:로그인|인증|승인)(?:이|을|를)?\s*(?:필요|해야|만료|실패)|(?:접근|연결|조회|전송|접속)\s*(?:불가|실패|거부|거절|차단)/.test(reason)) return;
    }
    const action = recent ? r : x;
    const who = ({Brainy:"Brainy",ai:"Brainy",me:"내가",동욱:"내가"})[action?.who];
    return {reason,who,todo:who && action?.todo};
  }
  // 오늘의 공통 흐름과 분리한다. 여기서는 현재 과의 기준·과정·광고만 읽는다.
  const adUnit = (() => {
    // 각 행은 [그림, 시스템, 주고받는 값] 세 칸과 그 사이의 동작이다.
    const charts = {
      C1: ["광고를 보고 산 주문이 광고관리에도 잡혔을까요?",
        ["ad","네이버 광고관리","구매 전환 수"],"대조",["store","스마트스토어","검색광고 결제 수"],"비교",["table","추적 점검","누락·차이"]],
      C2: ["고객 행동 다섯 가지를 어떤 이름으로 기록할까요?",
        ["click","고객 행동","방문·문의·구매"],"정의",["table","설계표","기록 시점·이름"],"설정",["chart","앰플리튜드","프로젝트·한도"]],
      C3: ["홈페이지에서 문의를 한 번 누르면 세 곳에 같은 신호가 도착할까요?",
        ["page","홈페이지","방문 경로"],"클릭",["click","문의 버튼","시각·시험 주소"],"분기",["chart","수신 비교","세 도구"]],
      C4: ["어디에서 들어온 방문이 실제 결제로 이어졌을까요?",
        ["store","스마트스토어","직접 연결"],"분석",["chart","비즈어드바이저","경로별 방문·결제"],"대조",["table","주문 내역","날짜별 주문"]],
      C5: ["들어온 문의가 계약과 이익으로 이어졌는지 어디에 남길까요?",
        ["mail","상담 채널","메일·카톡·DM"],"입력",["table","문의 기록표","유입·견적"],"갱신",["contract","계약·정산","계약액·이익"]],
      C6: ["세 광고 계정에서 나온 비용을 어디에서 비교할까요?",
        ["ad","광고 계정","네이버·메타·구글"],"수집",["mac","비용 연결","맥 예약·계정 연동"],"대조",["chart","앰플리튜드","날짜별 광고비"]],
      N1: ["어떤 검색어의 입찰을 조정해야 노출과 클릭이 늘까요?",
        ["ad","네이버 광고","구매 검색어"],"조정",["table","입찰 설정","입찰가·도착 주소"],"비교",["chart","성과 보고서","노출·클릭 변화"]],
      N2: ["대여 검색어를 누른 사람이 행사 문의 페이지에 도착했을까요?",
        ["ad","파워링크","검색어·문안"],"클릭",["page","행사 페이지","네이버 방문"],"수집",["chart","앰플리튜드","유입 출처"]],
      N3: ["쇼핑검색 광고를 켠 뒤 상품 주문이 늘었을까요?",
        ["ad","쇼핑검색","상품 소재"],"클릭",["store","상품 페이지","상품 주문"],"비교",["table","주문 추이","집행 전·후"]],
      N4: ["어떤 검색어가 광고비에 비해 매출을 내고 있을까요?",
        ["ad","검색광고","키워드별 비용"],"대조",["store","스토어","주문·매출"],"계산",["chart","수익성","매출 대비 광고비"]],
      M1: ["메타 안의 양식과 홈페이지 중 어디에서 실제 문의가 올까요?",
        ["meta","메타 광고","두 방식"],"유입",["page","접수 경로","양식·홈페이지"],"대조",["table","문의 기록표","실제 상담 수"]],
      M2: ["상품에 직접 연결한 광고의 클릭과 주문을 어떻게 비교할까요?",
        ["meta","메타 광고","소재별 클릭"],"직접 연결",["store","스마트스토어","경로별 방문·결제"],"대조",["table","주문 내역","날짜별 합계"]],
      M3: ["행사 문의와 상품 광고에서 각각 어디까지 확인할 수 있을까요?",
        ["meta","메타 광고","노출·클릭"],"구분",["chart","행사 문의","문의 단계·재생"],"별도 비교",["store","상품 광고","경로별 방문·결제"]],
      M4: ["실제 계약과 상품 반응을 보고 어떤 광고를 바꿀까요?",
        ["meta","메타 광고","양식·페이지·소재"],"대조",["table","성과 기록","계약·상품 반응"],"판단",["ad","소재 선택","유지·교체"]],
      G1: ["구글 검색에서 들어온 사람이 문의 양식을 제출했을까요?",
        ["ad","구글 검색","검색어·광고"],"방문",["page","문의 양식","제출 신호"],"수집",["tag","구글 광고","제출 전환"]],
      G2: ["영상을 본 뒤 방문한 사람이 문의까지 했을까요?",
        ["ad","유튜브 광고","영상 시청"],"방문",["page","홈페이지","방문 경로"],"대조",["chart","문의 분석","시청 후 문의"]],
      G3: ["구글이 집계한 전환과 실제 문의가 일치할까요?",
        ["tag","구글 광고","전환·검색어"],"대조",["chart","앰플리튜드","문의·방문"],"판단",["table","운영 결정","제외어·영상 유지"]],
      W1: ["이번 주 주문과 계약을 기준으로 예산을 어떻게 나눌까요?",
        ["ad","세 광고 매체","한 주의 비용"],"대조",["table","주간 기록","주문·계약"],"비교",["chart","주간 검토","다음 주 예산"]]
    };
    const tracking = [
      [/기준선/, ["광고 전 30일 동안 어느 채널에서 얼마나 샀을까요?",["store","스토어 통계","최근 30일"],"분류",["chart","유입 채널","방문·결제"],"기록",["table","기준선","건수·결제액"]]],
      [/꼬리표 링크/, ["링크에 붙인 출처가 스토어에서도 보일까요?",["mail","유입 채널","인스타·블로그 등"],"표시",["click","꼬리표 링크","출처·방식"],"방문",["store","스토어 통계","채널 구분"]]],
      [/메타 광고/, ["스토어에 픽셀을 설치할 수 없을 때 어떻게 구분할까요?",["meta","메타 광고","계정·결제 준비"],"연결",["click","꼬리표 링크","유입 출처"],"비교",["store","스토어 통계","방문·결제"]]],
      [/구글/, ["어떤 사업에 구글 검색광고를 쓸까요?",["ad","구글 애즈","검색 수요"],"비교",["table","사업별 검토","목표·비용"],"기록",["contract","결정표","집행 범위"]]],
      [/첫 예산/, ["채널별 준비 상황을 보고 어떤 순서로 시작할까요?",["chart","추적 결과","확인한 수치"],"검토",["ad","채널 선택","준비·우선순위"],"기록",["table","결정표","순서·첫 예산"]]]
    ];
    const panel = document.createElement("aside");
    panel.id = "ad-unit";
    panel.hidden = true;
    panel.setAttribute("role","dialog");
    panel.setAttribute("aria-labelledby","au-title");
    panel.innerHTML = '<div class="au-head"><h2 id="au-title"></h2><button type="button" data-au-fold aria-expanded="true" aria-controls="au-main">접기</button><button type="button" data-au-close>닫기</button></div>'+
      '<div id="au-main"><div class="au-tabs" role="group" aria-label="단원 보기"></div><div class="au-body" tabindex="0"></div></div>';
    document.body.append(panel);
    const body = panel.querySelector(".au-body"), fold = panel.querySelector("[data-au-fold]");
    let id, mode, box, opener, last;
    const tabs = [["flow","chart","정보 흐름도"],["log","mac","작업 모니터"]];
    function buttons(t) {
      return tabs.map(([tab,ico,label])=>'<button type="button" data-unit="'+esc(t.id)+'" data-au="'+tab+'" aria-haspopup="dialog" aria-label="'+esc(t.id+' '+label)+'">'+adSystem.icon(ico)+label+'</button>').join("");
    }
    function diagram(t,k) {
      const row = t.id === "C1" && k ? tracking.find(([match])=>match.test(adStage(k)))?.[1] : null;
      const chart = row || charts[t.id];
      if (!chart) return '<p>'+esc(adPlainLabel(t.why || name(t)))+'</p>';
      const path = chart.slice(1).map((item,i)=>{
        if (i%2) return '<span class="au-arrow">'+item+'<b aria-hidden="true">'+(item==="대조"?"↔":"→")+'</b></span>';
        const [ico,label,detail] = item;
        return '<span class="au-node"><span class="af-icon '+ico+'">'+adSystem.icon(ico)+'</span><strong>'+label+'</strong><small>'+detail+'</small></span>';
      }).join("");
      return '<h3>'+chart[0]+'</h3><div class="au-path">'+path+'</div>'+
        (t.id==="C3" ? '<div class="au-fork">앰플리튜드는 방문 경로별로 문의 클릭을 비교해요. 메타 픽셀과 구글 태그도 같은 클릭을 각각 보내요.</div>' :
          t.id==="C6" ? '<div class="au-fork">네이버 광고비는 맥이 매일 자동으로 보내요. 메타·구글은 계정을 연결한 뒤 비용이 들어왔는지 확인해요. 같은 광고·같은 기간의 비용과 홈페이지 문의 클릭 수를 비교해요.</div>' : '');
    }
    // 두 탭 모두 같은 순서와 판정을 쓴다. 아이콘은 조회만 한다.
    function caption(r,i) {
      const text=r.title.replace(/^보류 · /,"");
      if (text.length<=4) return text;
      return text.match(/기준선|네이버|링크|메타|구글|예산|설계표|요금제|기록표|광고비|입찰|캠페인|소재|퍼널|유튜브|전환율|계약|주문|계정|양식|키워드|이탈|클릭|가입|방문|추적|연결|영상|기록/)?.[0] || String(i+1);
    }
    function track(rows,active) {
      return '<div class="ad-track au-steps" role="group" aria-label="완료 기준별 흐름과 기록">'+rows.map((r,i)=>{
        const label = (i+1)+". "+r.title.replace(/^보류 · /,"")+" · "+(r.done?"완료":r.status==="보류"?"보류":"확인 필요");
        const attr = 'data-au-step="'+i+'" aria-pressed="'+(active===r)+'"';
        return '<button type="button" '+attr+' title="'+esc(label)+'" aria-label="'+esc(label)+'">'+
          '<i class="'+(r.done?'done':r.status==='보류'?'held':'')+'">'+adIcon(i,i===rows.length-1)+'</i>'+
          '<span aria-hidden="true">'+esc(caption(r,i))+'</span><span class="wt-sr">'+esc(r.title)+'</span></button>';
      }).join("")+'</div>';
    }
    function flow(t,k,active) {
      return diagram(t,k)+(active ?
        '<div class="au-detail">'+(active.status==="보류"?"":'<p>'+esc(adPlainLabel(active.result || active.detail))+'</p>')+
        (!active.done ? remaining(t,k) : '')+'</div>' : '<p>등록된 완료 기준이 없어요.</p>');
    }
    // 상단과 목차에서 같은 근거를 사용한다. 미완료, 미래 관찰, 지나간 장애는 막힘이 아니다.
    const notices = new Map();
    function updateNotices(tasks) {
      notices.clear();
      for (const t of tasks) {
        if (["완료","보류","기다림"].includes(stateOf(t.id))) continue;
        const trace=adTrace(t), latest=new Map(), rows=[];
        for (const raw of Array.isArray(trace.steps) ? trace.steps : []) {
          if (!Number.isInteger(raw?.box)) continue;
          const r=adRecord(t,raw);
          if (adWorkLog.excluded(r) || /^(planned|예정|계획|미시작)$/i.test(r.status)) continue;
          if (adTime(r.time)>=adTime(latest.get(r.box)?.time)) latest.set(r.box,r);
        }
        for (const k of t.crit || []) {
          if (critDone(t.id,k) || adHold(t,k,trace)) continue;
          const x=adOpenItem(t,k,trace), r=latest.get(k.box);
          const n=adObstacle(x, r && (!r.criterion || r.criterion===adCriterion(t,k)) ? r : null);
          if (!n) continue;
          rows.push({box:k.box,title:adPlainLabel(adCriterion(t,k)),reason:adPlainLabel(n.reason),
            action:n.todo ? n.who+" · "+adPlainLabel(n.todo) : "작업 모니터에서 다음 조치를 확인해요."});
        }
        if (rows.length) notices.set(t.id,rows);
      }
    }
    function warning(id) {
      const first=notices.get(id)?.[0];
      return first ? "#book/"+encodeURIComponent(id)+"/log/"+first.box : "";
    }
    function notice(t,place) {
      const all=notices.get(t.id) || [];
      return (place==="phone" ? all.slice(0,1) : all).map(n=>{
        const heading=(place==="today" ? t.id+" · " : "")+"⚠ 막힘 · "+n.title;
        return '<a class="au-notice au-'+place+'" href="#book/'+esc(t.id)+'/log/'+n.box+'">'+
          '<strong>'+esc(heading)+'</strong><span>이유 · '+esc(n.reason)+'</span><span>'+esc(n.action)+'</span></a>';
      }).join("");
    }
    function remaining(t,k) {
      const x = adLack(t,k);
      if (adHold(t,k)) return '<p><b>보류 이유</b> '+esc(x.lack)+'</p><p><b>재개할 때</b> '+esc(x.todo)+'</p>';
      const n=notices.get(t.id)?.find(row=>row.box===k.box);
      if (n) return '<p><b>⚠ 막힘</b> '+esc(n.reason)+'</p><p>'+esc(n.action)+'</p>';
      return (x.known && x.lack ? '<p><b>막힌 부분</b> '+esc(x.lack)+'</p>' : '')+
        (x.known && x.todo ? '<p><b>다음 확인</b> '+esc(x.todo)+'</p>' : '')+
        (x.fact ? '<p><b>최근 기록</b> '+esc(x.fact)+'</p>' : '');
    }
    function monitor(t,k,active) {
      const detail = active ? '<div class="au-detail"><b>완료 기준</b><p>'+esc(adPlainLabel(adCheckText(t,k)))+'</p>'+
        (active.done ? "" : remaining(t,k))+'</div>' : "";
      return adWorkLog.lesson(t,true,active?.box,detail);
    }
    // 넓은 창에서는 대화와 보내기 버튼을 덮지 않도록 오른쪽 칸에 맞춘다.
    function position() {
      if (panel.hidden) return;
      const chat = document.querySelector("#wt .wt-chat")?.getBoundingClientRect();
      const space = chat?.width ? document.documentElement.clientWidth-chat.right : 0;
      const dock = space>=312 && innerWidth>760;
      panel.style.width = dock ? Math.min(550,space-20)+"px" : "";
      panel.style.right = dock ? Math.max(12,space-558)+"px" : "";
    }
    window.addEventListener("resize",position);
    function refresh(reset=false) {
      if (panel.hidden) return;
      const t = taskBy(id);
      if (!t || view()!=="book" || curLesson()?.id!==id) return close(false);
      position();
      const rows = adFlowRows(t);
      if (!rows.some(r=>r.box===box)) box=(rows.find(r=>!r.done && r.status!=="보류")||rows.find(r=>!r.done)||rows[0])?.box;
      $("au-title").textContent=id+" · "+name(t);
      const active = rows.find(r=>r.box===box), k=t.crit?.find(c=>c.box===box);
      const done=rows.filter(r=>r.done).length;
      const html = '<div class="au-status">'+esc(stateOf(id))+' · 완료 기준 '+done+' / '+rows.length+' · 남은 기준 '+(rows.length-done)+'개</div>'+
        track(rows,active)+(active ? '<div class="au-current" aria-live="polite"><b>'+(rows.indexOf(active)+1)+'. '+adSelectable(t,active.box,esc(active.title.replace(/^보류 · /,"")))+'</b><span>'+(active.done?'완료':active.status==='보류'?'보류':'확인 필요')+'</span></div>' : '')+
        (mode==="flow" ? flow(t,k,active) : monitor(t,k,active))+
        (id==="C5" ? '<a class="au-business" data-learnskip href="../l3/#biz/inquiry">사업 관제에서 보기 ↗</a>' : "");
      if (last===html && !reset) return;
      const scroll = reset ? 0 : body.scrollTop;
      const expanded = new Set(Array.from(body.querySelectorAll("details[open]"),el=>el.dataset.foldKey));
      const focus = document.activeElement?.dataset.auStep;
      body.dataset.pxscope = ["unit",id,mode,box].join(":");
      body.innerHTML=html; last=html;
      // 과 전체에서 같은 그림과 광고 상태는 기준을 바꿔도 그대로 보여 준다.
      const common = mode==="flow" && id!=="C1" ? ".au-status,:scope > h3,.au-path,.au-fork" : ".au-status,.au-wide";
      body.querySelectorAll(common).forEach(el=>{ el.dataset.pxscope="unit:"+id+":"+mode+":shared"; });
      const heading=body.querySelector(".au-current b");
      if (heading) heading.dataset.source=heading.textContent;
      body.querySelectorAll("details").forEach(el=>{if(expanded.has(el.dataset.foldKey)) el.open=true;});
      if (focus!=null) body.querySelectorAll("[data-au-step]")[+focus]?.focus({preventScroll:true});
      body.scrollTop=scroll;
    }
    function switchTo(tab) {
      mode = tab;
      panel.querySelectorAll("[data-au-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.auTab===mode)));
      refresh(true);
    }
    function collapse(yes) {
      $("au-main").hidden=yes;
      fold.setAttribute("aria-expanded",String(!yes));
      fold.textContent=yes?"펼치기":"접기";
    }
    function close(restore) {
      if (panel.hidden) return;
      const focus = panel.contains(document.activeElement);
      panel.hidden=true;
      body.replaceChildren(); last=null;
      if (restore && focus && opener?.isConnected) opener.focus({preventScroll:true});
    }
    panel.querySelector(".au-tabs").innerHTML=tabs.map(([tab,ico,label])=>'<button type="button" data-au-tab="'+tab+'">'+adSystem.icon(ico)+label+'</button>').join("");
    document.addEventListener("click",e=>{
      const b=e.target.closest("[data-unit][data-au]");
      if(!b || view()!=="book" || curLesson()?.id!==b.dataset.unit) return;
      const same = !panel.hidden && id===b.dataset.unit;
      opener=b; id=b.dataset.unit;
      if (!same) box=null;
      panel.hidden=false; collapse(false); switchTo(b.dataset.au);
      panel.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    });
    panel.addEventListener("click",e=>{
      const b=e.target.closest("button");
      if(!b) return;
      if (b.hasAttribute("data-au-close")) close(true);
      else if (b===fold) collapse(!$("au-main").hidden);
      else if (b.dataset.auTab) switchTo(b.dataset.auTab);
      else if (b.dataset.auStep!=null) {
        box=taskBy(id)?.crit?.[+b.dataset.auStep]?.box;
        refresh(true);
      }
    });
    document.addEventListener("keydown",e=>{
      if (e.key!=="Escape" || document.querySelector(".ad-selection") || panel.hidden || document.querySelector("#lb:not([hidden]),dialog[open]")) return;
      if (panel.contains(e.target) || e.target===document.body) { e.stopPropagation(); close(true); }
    },true);
    // 다른 화면에서 특정 기준으로 들어올 때 한 번만 연다. 자료가 뒤늦게 와도 닫은 창을 다시 열지 않는다.
    let openedHash;
    function fromLink() {
      const match = /^#book\/([^/]+)\/(flow|log)(?:\/(\d+))?$/.exec(location.hash);
      if (!PLAN || !match || openedHash===location.hash || curLesson()?.id!==match[1]) return;
      const t=taskBy(match[1]);
      if (!t) return;
      openedHash=location.hash;
      if (match[3]!=null && !t.crit?.some(k=>k.box===Number(match[3]))) {
        adToast("이 기준은 현재 목록에 없어요. 진행에서 변경된 기준을 확인하세요.");
        return;
      }
      id=t.id; box=match[3]==null ? null : Number(match[3]);
      opener=document.querySelector("#wt [data-au="+match[2]+"]");
      panel.hidden=false; collapse(false); switchTo(match[2]);
    }
    window.addEventListener("hashchange",()=>{ openedHash=null; close(false); fromLink(); });
    function quoteSource(el) {
      if (panel.hidden || !body.contains(el)) return "";
      const area = mode==="flow" ? "정보 흐름도" : "작업 모니터";
      const shared = el===body || el.closest(".au-wide,.au-status") ||
        (mode==="flow" && id!=="C1" && el.closest(".au-path,.au-fork,h3"));
      const title = shared ? "단원 공통" : body.querySelector(".au-current b")?.dataset.source;
      return [area,title].filter(Boolean).join(" · ");
    }
    function makeRoom() {
      if (!panel.hidden && (innerWidth<=760 || panel.getBoundingClientRect().left < $("wt-in").getBoundingClientRect().right)) collapse(true);
    }
    function link() {
      return location.origin+location.pathname+"#book/"+encodeURIComponent(id)+"/"+mode+(box==null ? "" : "/"+box);
    }
    document.addEventListener("click",e=>{
      const a=e.target.closest("a.au-notice,.ad-toc-row a");
      if (a && a.hash===location.hash && /\/log\/\d+$/.test(a.hash) && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
        e.preventDefault(); openedHash=null; fromLink();
      }
    });
    return {buttons,refresh,quoteSource,makeRoom,fromLink,link,notice,warning,updateNotices};
  })();
