  // 일의 연결 구조만 공개한다. 실제 점검 결과는 로그인 뒤 계획에서 날짜와 함께 읽는다.
  const adSystem = (() => {
    const root = $("ad-system");
    const glyphs = {
      page:'<rect x="3" y="5" width="26" height="22" rx="4"/><path d="M3 11h26M8 8h.1M12 8h.1M8 16h7v6H8zM19 16h5m-5 5h4"/>',
      click:'<path d="M12 3v4M3 12h4M5 5l3 3m8 0 3-3M5 19l3-3"/><path fill="currentColor" fill-opacity=".14" d="m12 12 16 6-7 2 6 6-3 3-6-7-2 6Z"/>',
      chart:'<path d="M4 4v23h24M9 22v-4m7 4V12m7 10v-7M8 12l8-7 6 5 6-6"/>',
      meta:'<path stroke-width="3.5" d="M16 15C9 3 4 10 3 19s6 9 13-4 12-4 13 4-6 10-13-4Z"/>',
      tag:'<path d="M3 6v10l12 12 13-13L17 4H5Z"/><circle cx="10" cy="11" r="2"/><path d="m15 17 3 3 5-6"/>',
      mail:'<rect x="3" y="6" width="26" height="20" rx="4"/><path d="m4 8 12 9L28 8M4 24l8-9m8 0 8 9"/>',
      table:'<rect x="4" y="4" width="24" height="24" rx="3"/><path d="M4 11h24M4 19h24M13 11v17M21 11v17"/>',
      contract:'<path d="M6 3h14l6 6v20H6ZM19 3v7h7M11 14h6m-6 6 4 4 7-7"/>',
      store:'<path d="M4 14v14h24V14M6 4h20l4 8q-3 7-9 1-5 6-10 0-6 6-9-1ZM9 28v-8h6v8m5-8h3"/>',
      bag:'<path d="M6 10h20l2 18H4ZM11 13V8a5 5 0 0 1 10 0v5M12 21l3 3 6-7"/>',
      ad:'<path d="M4 11h7l13-6v20l-13-6H4ZM11 11v8m-5 0 3 8h5l-3-8m17-9q4 5 0 10"/>',
      mac:'<rect x="5" y="5" width="22" height="17" rx="2"/><path d="m5 22-3 5h28l-3-5M12 13l3 3 6-6"/>',
      db:'<ellipse cx="16" cy="7" rx="11" ry="4"/><path d="M5 7v18c0 5 22 5 22 0V7M5 16c0 5 22 5 22 0"/>',
      talk:'<path d="M4 5h24v17H15l-8 6v-6H4ZM10 11h12m-12 5h8"/>',
      folder:'<path d="M3 7h10l3 4h13v15H3ZM4 15h24m-17 5h8"/>',
      app:'<rect x="7" y="2" width="18" height="28" rx="4"/><path d="M13 6h6M14 26h4M10 18l4-4 3 2 5-6"/>'
    };
    function icon(k) {
      return '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">'+glyphs[k]+'</svg>';
    }
    // 단추 하나에 프로그램과 그곳을 오가는 정보 한 가지. 경로 순서대로 키보드로 이동한다.
    const N = (icon,name,data,info,lesson,key) => ({icon,name,data,info,lesson,key});
    const maps = {
      lead: {name:"문의·계약", rows:[
        ["한 번의 클릭을 세 곳에 각각 알려요", "fork",
          N("page","홈페이지","방문 경로","광고 링크에 붙은 출처와 소재 이름으로 어디서 방문했는지 구분해요.","C1"),
          N("click","문의 버튼","클릭 신호","앰플리튜드는 방문 경로별로 클릭을 비교해요. 메타와 구글은 각자 자기 광고의 성과를 확인할 때 이 신호를 써요. 실제 상담은 따로 세요.","C3","click"),
          N("chart","앰플리튜드","방문 경로별 클릭","홈페이지에서 ‘문의버튼_클릭’을 직접 받아요. 광고비만으로는 고객이 홈페이지에서 무엇을 눌렀는지 알 수 없어요.","C3","amp"),
          N("meta","메타 픽셀","문의 클릭","메타 이벤트 관리자에서 문의 클릭(Contact)과 시험 주소를 찾아요. 광고 안에서 받은 양식과 구분해요.","C3","meta"),
          N("tag","구글 태그","문의 클릭 전송","구글 태그가 문의 클릭을 전환으로 기록해 달라고 요청해요. 서버 응답 뒤 실제 광고 성과에 반영됐는지는 구글 광고에서 별도로 확인해요.","C3","google")],
        ["실제 메시지가 오면", "line",
          N("mail","상담 채널","메일·카톡·DM","고객이 실제로 보낸 첫 메시지와 행사 내용을 확인해요. 시험 클릭은 상담에 넣지 않아요.","C5","inbox"),
          N("table","기록표","직접 입력","담당자가 유입 경로와 문의 날짜를 엑셀에 적고, 견적과 진행 상황을 같은 줄에 갱신해요.","C5","sheet"),
          N("contract","계약·정산","계약액과 이익","계약이 성사되면 계약액과 비용을 적어요. 이 기록을 광고비와 비교해 다음 예산을 정해요.","C5")]
      ]},
      order: {name:"주문", rows:[
        ["광고를 보고 상품을 사면","line",
          N("ad","광고 링크","유입 경로","인스타그램 등에서 상품으로 직접 가는 링크에 채널별 표시를 붙여요.","C1","link"),
          N("store","스마트스토어","방문·결제","스토어에서 유입 경로별 방문과 결제를 확인해요. 날짜만 같은 주문을 특정 광고에 붙이지 않아요.","C1"),
          N("bag","주문 내역","결제일·수량","결제 날짜에 맞춰 취소와 반품을 구분한 뒤 상품별 주문 수량을 비교해요.","C4")],
        ["주문 수를 분석 도구로 옮길 때","line",
          N("store","스토어 API","주문 조회","맥이 스토어에 주문 자료를 요청해요. 접속이 막히면 주문 수를 알 수 없어요.","C4","read"),
          N("table","날짜별 합계","상품·건수","주문을 날짜와 상품별로 합쳐요. 고객 정보와 주문번호는 제외해요. 조회와 전송은 별개예요.","C4","sum"),
          N("chart","앰플리튜드","날짜별 주문 수","‘주문_완료’로 보낸 주문 건수의 합계를 스토어 원본과 대조해요. 합계 한 줄에 여러 주문이 들어갈 수 있어요.","C4","order")]
      ]},
      cost: {name:"광고비", rows:[
        ["네이버 광고비는 맥이 매일 자동 전송해요","line",
          N("ad","네이버 광고","전날 지출","네이버 검색광고에서 전날 캠페인별 비용을 읽어요.","C6"),
          N("mac","맥 예약 작업","일별 집계","맥에서 매일 오전 10시에 일별 광고비를 전송해요. 전송 기록으로 같은 날짜의 중복을 걸러요.","C6","daily"),
          N("chart","앰플리튜드","날짜별 광고비","‘광고비_일별’로 받은 날짜별 금액과 네이버 원본을 대조해요. 원본이 나중에 바뀌면 차이를 따로 확인해요.","C6","naver")],
        ["메타·구글 광고비는 연결한 계정에서 가져와요","join",
          N("meta","메타 광고","매체 비용","광고 관리자에서 집행 기간과 지출을 확인하고 연결한 계정과 비교해요.","C6","adMeta"),
          N("tag","구글 광고","매체 비용","구글 광고의 캠페인과 비용을 같은 기간으로 맞춰 수집 결과와 비교해요.","C6","adGoogle"),
          N("chart","앰플리튜드","메타·구글 광고비","계정을 연결해도 비용이 들어왔는지 따로 확인해요. 수신 기록이 없다고 지출이 0원이라는 뜻은 아니에요.","C6","import")],
        ["다음 주 광고비를 정할 때","line",
          N("chart","광고비","채널별 지출","한 주의 채널별 지출액을 모아요. 비어 있는 날짜는 원본을 확인해요.","W1"),
          N("table","주간 비교","주문·계약","같은 기간의 주문과 계약을 광고비와 비교해요. 시험 클릭은 매출에서 빼요.","W1"),
          N("contract","예산 결정","사람이 검토","비교 결과로 다음 주 예산을 제안해요. 그림을 눌러도 광고비나 입찰가는 바뀌지 않아요.","W1","weekly")]
      ]},
      app: {name:"앱 작동", rows:[
        ["과 대화에서 요청과 답이 오가는 길","reply",
          N("talk","실습 앱","대화·과 번호","보낸 요청은 과 번호별 대화에 저장돼요. 이 그림을 보는 것만으로 요청을 보내지는 않아요."),
          N("db","Supabase","대화 전달","앱과 맥이 공유하는 저장소예요. 과마다 요청과 답을 나눠 담고 변경 내용을 앱에 알려요."),
          N("mac","맥 Brainy","작업·답변","맥이 요청과 과의 기준을 읽고 작업해요. 필요한 승인은 앱으로 돌려보내고, 답변은 같은 대화에 남겨요.")],
        ["작업한 결과가 다시 보이는 길","line",
          N("folder","결과 폴더","표·캡처·과정","과별 폴더에 파일과 과정 기록을 남겨요. 진행 그림의 날짜별 장면은 별도 기록에서 읽어요."),
          N("db","맥 동기화","미리보기","맥이 결과 파일의 미리보기와 장면을 각각 만들어 Supabase에 올려요. 절약 모드에서는 새 캡처가 늦을 수 있어요."),
          N("app","실습 앱","실습별 결과","앱이 받은 자료를 과 대화와 진행 칸의 더보기에 표시해요. 기록 시각과 실제 집행 여부를 나눠 보세요.")],
        ["완료 기준을 체크하면","line",
          N("app","실습 앱","체크 변경","앱에서 바꾼 상태와 체크는 Supabase에 과별로 저장돼요."),
          N("folder","맥의 볼트","태스크 노트","동기화 프로그램이 체크를 노트에 반영해요. 이 노트가 완료 기준의 원본이에요."),
          N("db","Supabase","최신 과 목록","맥에서 노트와 실습 계획을 다시 올리면 앱의 과 목록과 체크가 갱신돼요. 날짜별 그림은 한 일 기록을 따로 읽어요.")]
      ]}
    };
    function purpose(key) {
      if (key === "order") return '<div class="af-why">어디서 온 고객이 샀는지는 <b>스토어</b>에서 확인해요. <b>앰플리튜드</b>에는 날짜별 상품 주문 수만 보내요.</div>';
      if (key === "app") return '<div class="af-why">실습 앱에서 일을 맡기면 <b>맥</b>이 처리해요. 답은 <b>과 대화</b>에서, 근거는 <b>진행 칸</b>에서 확인해요.</div>';
      return '<div class="af-why"><strong>앰플리튜드에 왜 둘 다 모을까요?</strong> 광고별로 문의 클릭 한 번에 든 돈을 같은 기준으로 비교하려고요.'+
        '<div class="af-sources"><span><b>홈페이지</b> → 광고별 문의 버튼 클릭 수</span>'+
        '<span><b>광고 매체</b> → 광고별 지출액</span></div>'+
        '<div class="af-example"><b>예시</b> 같은 광고·같은 기간에 <span>광고비 10만 원 ÷ 문의 버튼 클릭 20회</span> = <strong>문의 클릭당 5천 원</strong> <span>실제 상담은 따로 세요.</span></div></div>';
    }
    let current = "lead", selected = 1, signature = "";
    function paint() {
      if (!root || view() !== "run") return;
      const model = maps[current], notes = PLAN?.systemNotes || {};
      const sig = JSON.stringify([current,notes,!!PLAN]);
      if (signature === sig) return;
      signature = sig;
      let i = 0;
      function node(n) {
        const status = n.key && notes[n.key];
        const state = ["ok","hold","manual","test"].includes(status?.state) ? status.state : "";
        return '<button type="button" class="af-node '+state+'" data-af="'+i+++'" aria-pressed="false"><span class="af-icon '+n.icon+'">'+icon(n.icon)+'</span><b>'+n.name+'</b><span>'+n.data+'</span>'+
          (state ? '<small>'+esc(status.label)+'</small>' : '')+'</button>';
      }
      const line = nodes => '<div class="af-line">'+nodes.map(node).join('<i aria-hidden="true"></i>')+'</div>';
      const rows = model.rows.map(([title,kind,...nodes],j)=>{
        const rail = '<svg class="af-rail" viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true"><path d="M225 0v9M150 9v11M50 20v-5q0-6 6-6h188q6 0 6 6v5"/><path d="m46 17 4 4 4-4m92 0 4 4 4-4m92 0 4 4 4-4"/></svg>';
        const graph = kind==="fork" ? line(nodes.slice(0,2))+rail+'<div class="af-three">'+nodes.slice(2).map(node).join("")+'</div>' :
          kind==="join" ? '<div class="af-two">'+nodes.slice(0,2).map(node).join("")+'</div><div class="af-merge" aria-hidden="true">↘　 ↙</div>'+node(nodes[2]) : line(nodes);
        const back = kind==="reply" ? '<div class="af-back">← 같은 과 대화로 작업 결과와 승인 요청이 돌아와요</div>' : "";
        return '<section class="af-lane '+kind+'"><h3><span>0'+(j+1)+'</span>'+title+'</h3>'+graph+back+'</section>';
      }).join("");
      root.innerHTML = '<div class="af-head"><h2>광고 정보 흐름도</h2><span>그림을 눌러 보세요</span></div>'+
        '<nav class="af-nav" aria-label="정보가 오가는 경로">'+Object.keys(maps).map(k=>'<a href="#flow/'+k+'"'+(k===current?' aria-current="page"':'')+'>'+maps[k].name+'</a>').join("")+'</nav>'+
        purpose(current)+
        '<div class="af-body"><div class="af-chart">'+rows+'</div><div class="af-read" aria-live="polite"></div></div>';
      if (notes.asof && current !== "app") {
        const date = document.createElement("p");
        date.className = "af-date";
        date.textContent = notes.asof + " 점검 기록 기준 · 각 그림에서 근거 확인";
        root.querySelector(".af-chart").append(date);
      }
      explain();
    }
    function explain() {
      const nodes = maps[current].rows.flatMap(row=>row.slice(2)), n = nodes[selected], note = n.key && PLAN?.systemNotes?.[n.key];
      root.querySelectorAll("[data-af]").forEach((el,i)=>el.setAttribute("aria-pressed",String(i===selected)));
      const href = n.lesson && taskBy(n.lesson) ? '#book/'+n.lesson : '#book';
      root.querySelector(".af-read").innerHTML = '<b>'+n.name+' · '+n.data+'</b><p>'+n.info+'</p>'+
        (note?.fact ? '<p class="af-fact"><strong>'+esc(note.at)+' 확인</strong> '+esc(note.fact)+'</p>' : '')+
        '<div class="af-foot"><a href="'+href+'">'+(href==="#book"?'실습 열기':n.lesson+' 과 열기')+' ↗</a><button type="button" data-af-next>'+ (selected+1===nodes.length?'처음으로':'다음 그림')+' →</button></div>';
    }
    root.addEventListener("click",e=>{
      const b = e.target.closest("[data-af],[data-af-next]");
      if (!b) return;
      const next = b.hasAttribute("data-af-next");
      selected = next ? (selected+1)%root.querySelectorAll("[data-af]").length : +b.dataset.af;
      explain();
      if(next) root.querySelector("[data-af-next]").focus({preventScroll:true});
      if (matchMedia("(max-width:839px)").matches) {
        const read = root.querySelector(".af-read");
        if (read.getBoundingClientRect().bottom > innerHeight - 118) read.scrollIntoView({block:"nearest"});
      }
    });
    // 공통 위치 복원보다 먼저 고른 흐름도의 시작 위치를 지정한다.
    function ownPosition() {
      window.BRAINY_OWN_RESTORE = !location.hash || location.hash==="#run" || location.hash.startsWith("#flow/");
    }
    ownPosition();
    // 글 위치 복원(PX)은 모든 흐름도와 오늘을 ad|run 하나로 저장한다.
    // 첫 진입 때 이 화면의 스크롤 좌표와 글 기준점만 초기화한다. 과별 위치와 펼침 상태는 보존한다.
    if (window.BRAINY_OWN_RESTORE) {
      try {
        const positions = JSON.parse(lsGet("px.pos.ad") || "{}");
        const run = positions?.["ad|run"];
        if (run && (run.y || run.k)) {
          run.y = 0;
          delete run.t; delete run.k; delete run.dy;
          lsPut("px.pos.ad",JSON.stringify(positions));
        }
      } catch { /* 기기 저장소를 쓸 수 없어도 흐름도는 표시한다. */ }
    }
    window.addEventListener("hashchange",ownPosition,true);
    function route() {
      const key = location.hash.split("/")[1];
      if (location.hash.startsWith("#flow/") && Object.hasOwn(maps,key)) {
        current = key; selected = key==="lead"?1:key==="order"?3:key==="cost"?1:0;
        signature = "";
        paint();
        requestAnimationFrame(()=>{ if (location.hash==="#flow/"+key) root.scrollIntoView({block:"start"}); });
      } else {
        paint();
        if (window.BRAINY_OWN_RESTORE) window.scrollTo(0,0);
      }
    }
    return { paint,route,icon };
  })();
