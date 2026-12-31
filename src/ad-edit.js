  // 맥이 다시 만드는 main/media는 그대로 두고 정정한 칸만 과별로 보관한다.
  let adDataReady = false;
  const adEdits = new Map();
  function adEdit(t, key) {
    const item = adEdits.get(t.id)?.items?.[key];
    if (item?.sourceText && !t.crit?.some(k => key === "box-"+k.box && k.t === item.sourceText)) return;
    return item;
  }
  function adEditWatch(db) {
    db.collection("ad.data").onSnapshot(q => {
      let changed = false;
      q.docs.forEach(doc => {
        if (!doc.id.startsWith("edit-")) return;
        const id = doc.id.slice(5), d = doc.data();
        if (d?.items && d.rev > (adEdits.get(id)?.rev || 0)) {
          adEdits.set(id, d);
          changed = true;
        }
      });
      if (!q.metadata?.fromCache) adDataReady = true;
      if (PLAN && adDataReady) adApplyProofs();
      if (changed && PLAN) adRepaint();
    }, () => adToast("정정한 기록을 불러오지 못했어요."));
  }
  function adRepaint() {
    const side = $("wt-side"), y = side?.scrollTop, mapY = adMap?.scrollTop;
    const chat = $("wt-msgs"), chatY = chat?.scrollTop;
    refresh();
    adRefreshOpenMap();
    adUnit.fromLink();
    adUnit.refresh();
    if (side && side === $("wt-side")) side.scrollTop = y;
    if (chat && chat === $("wt-msgs") && chat._pin === false) chat.scrollTop = chatY;
    if (adMap?.open) adMap.scrollTop = mapY;
  }
  function adEditButton(t,key,label) {
    return '<button type="button" class="btn ad-edit" data-ad-edit="' + esc(key) + '" data-lesson="' + esc(t.id) + '">' + label + '</button>';
  }
  // 문장 선택과 완료 체크는 서로 다른 동작이다. 텍스트는 버튼 밖에 둔다.
  function adSelectable(t,box,html) {
    return '<span class="ad-select" data-lesson="'+esc(t.id)+'" data-edit-box="'+esc(box)+'" tabindex="0" aria-keyshortcuts="F2" title="글을 선택하거나 F2를 눌러 수정">'+html+'</span>';
  }
  function adCheckRow(t,k,done,cls,off,automatic=false,detail="") {
    const text = adCheckText(t,k), held = adHold(t,k);
    const label = '<span class="ct">'+adCheckLabel(t,k)+(automatic ? '<small class="muted"> · 근거 확인</small>' : "")+'</span>';
    const content = detail ? '<details class="ad-step" data-fold-key="criterion-'+esc(t.id)+'-'+k.box+'"><summary>'+label+'</summary>'+detail+'</details>' : label;
    return '<div class="ad-check-row"><button type="button" data-crit="'+esc(t.id)+'" data-box="'+k.box+
      '" aria-pressed="'+done+'" aria-label="'+esc(adPlainLabel(text))+(held?' 보류 중':' 완료')+'" class="'+cls+'"'+off+'><span class="box" aria-hidden="true">'+(done?"✓":"")+
      '</span></button>'+content+'</div>';
  }
  // 기준을 드래그해 인용하거나 수정할 때는 펼침 상태를 유지한다.
  document.addEventListener("click",e=>{
    const summary = e.target.closest(".ad-step > summary");
    const selection = summary && window.getSelection();
    if (e.detail && selection?.rangeCount && !selection.isCollapsed && selection.getRangeAt(0).intersectsNode(summary)) e.preventDefault();
  });
  (() => {
    const action = document.createElement("button");
    action.className = "btn primary ad-select-edit";
    action.type = "button";
    action.textContent = "수정";
    const bar = document.createElement("div"), quote = document.createElement("button");
    bar.className="ad-selection";
    bar.setAttribute("role","group");
    bar.setAttribute("aria-label","선택한 글");
    quote.type="button";
    quote.className="btn primary ad-quote";
    quote.textContent="인용해서 대화하기";
    let target, selected = "", source, lesson;
    function hide() { bar.remove(); target = null; }
    // 선택한 한 구절마다 제목을 붙인다. 같은 과의 다른 노트와 섞이지 않게 한다.
    function study(vocab) {
      const t=taskBy(lesson);
      if (!target?.isConnected || !t || !selected || !source) return hide();
      const lines=selected.split(/\n+/).map(x=>x.trim()).filter(Boolean);
      const info={ t:t.id+" · "+(lines.find(x=>x.endsWith("?")) || lines[0]).slice(0,48), src:t.id+" · "+name(t)+" · "+source };
      if (target.closest("#ad-unit")) info.link=adUnit.link();
      hide();
      window.getSelection()?.removeAllRanges();
      if (vocab) LN.vsheet({...info,txt:selected,f:"콘텐츠·마케팅"});
      else LN.sheet({...info,flow:lines,full:selected,key:"ad|"+info.src+"|"+selected});
    }
    const learn=document.createElement("button"), vocab=document.createElement("button");
    for (const b of [learn,vocab]) {
      b.type="button";
      b.className="btn";
      b.textContent=b===learn ? "학습 노트로" : "단어장으로";
      b.addEventListener("click",()=>study(b===vocab));
    }
    const rewrites = [["px-easy","쉽게 설명하기"],["px-visual","그림으로 보기"]].map(([key,label])=>{
      const b=document.createElement("button");
      b.type="button";
      b.className="btn";
      b.dataset.adRewrite=key;
      b.textContent=label;
      b.addEventListener("click",()=>{
        const t=curLesson(), sel=window.getSelection();
        if (!target?.isConnected || !source || !t || lesson!==t.id || view()!=="book" || !sel?.rangeCount || sel.isCollapsed) return hide();
        const range=sel.getRangeAt(0).cloneRange();
        if (!target.contains(range.commonAncestorContainer)) return hide();
        const run=adPickActions.get(key);
        hide();
        if (!run) return adToast("설명 기능을 불러오지 못했어요. 새로고침해 주세요.");
        run({txt:selected, title:t.id+" · "+name(t)+" · "+source, range});
      });
      return b;
    });
    function quoteIntoChat() {
      const t=curLesson();
      if (!target?.isConnected || !source || !t || lesson!==t.id || WT.cur()!==t.id || view()!=="book") return hide();
      const text = "[단원 인용 · "+t.id+" · "+name(t)+" · "+source+"]\n> "+selected.replace(/\r?\n/g,"\n> ")+"\n\n";
      hide();
      window.getSelection()?.removeAllRanges();
      adUnit.makeRoom();
      WT.fill(t.id,text,{append:true});
      const input=$("wt-in");
      if (input.disabled) { adToast("인용을 넣었어요. 답이 끝나면 질문을 이어 쓰세요."); return; }
      input.focus({preventScroll:true});
      input.setSelectionRange(input.value.length,input.value.length);
      input.scrollTop=input.scrollHeight;
      if (matchMedia("(max-width:760px)").matches) {
        $("wt-form").scrollIntoView({block:"center",behavior:"instant"});
      }
    }
    quote.addEventListener("click",quoteIntoChat);
    function open(el,text) {
      hide();
      if (!el?.isConnected) return;
      window.getSelection()?.removeAllRanges();
      adEditForm(taskBy(el.dataset.lesson), "box-"+el.dataset.editBox, text);
    }
    // 그림과 설명을 한꺼번에 고를 때, 사이의 단계 단추와 숨은 이름은 빼고 본문을 줄별로 읽는다.
    function reading(range) {
      const copy=range.cloneContents();
      if (copy.querySelector("textarea,input,select,[contenteditable],[data-private]")) return "";
      copy.querySelectorAll(".au-arrow").forEach(x=>{
        const arrow=x.querySelector("b")?.textContent || "";
        x.querySelector("b")?.remove();
        x.replaceWith(" "+x.textContent+" "+arrow+" ");
      });
      copy.querySelectorAll("button,summary,svg,a[data-learnskip],.wt-sr,[aria-hidden=true], [hidden],details:not([open])").forEach(x=>x.remove());
      copy.querySelectorAll(".au-node strong").forEach(x=>{ if (x.nextElementSibling) x.append(" · "); });
      copy.querySelectorAll(".au-current b").forEach(x=>x.append(" "));
      copy.querySelectorAll("div,h3,p,li,.ad-ref small,.ad-ref b").forEach(x=>x.append("\n"));
      return copy.textContent.split(/\n+/).map(x=>x.trim()).filter(Boolean).join("\n");
    }
    function show() {
      const selection = window.getSelection();
      if (!selection?.rangeCount || selection.isCollapsed || !selection.toString().trim()) return hide();
      const range = selection.getRangeAt(0);
      const node = range.commonAncestorContainer;
      const root = node.nodeType===1 ? node : node.parentElement;
      const edit = root?.closest(".ad-select");
      const area = root?.closest(adPickAreas);
      const blocked = "textarea,input,select,button,[contenteditable],[data-private],.ad-selection";
      if ((!edit && !area) || !root?.isConnected || root.closest(blocked)) return hide();
      const popup=area?.matches(".au-body");
      if (popup) {
        const insideControl=n=>(n.nodeType===1?n:n.parentElement)?.closest(blocked+",summary,a[data-learnskip]");
        if (insideControl(range.startContainer) || insideControl(range.endContainer)) return hide();
      } else if (range.cloneContents().querySelector(blocked)) return hide();
      lesson = view()==="book" ? curLesson()?.id : null;
      const step = root.closest("[data-ad-criterion]")?.dataset.adCriterion || root.closest("[data-ad-action]")?.dataset.adAction;
      source = area && lesson && (popup || WT.cur()===lesson) ? adUnit.quoteSource(root) ||
        (step ? "완료 기준 "+step : "단원 진행") : "";
      if (!edit && !source) return hide();
      const r = range.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight) return hide();
      target = edit || area;
      selected = popup ? reading(range) : selection.toString().trim();
      if (!selected) return hide();
      const host = root.closest("dialog") || document.body;
      if (bar.parentNode !== host) host.append(bar);
      if (source && WT.cur()===lesson) { if (quote.parentNode!==bar) bar.prepend(quote); }
      else quote.remove();
      if (source && learn.parentNode!==bar) bar.append(...rewrites,learn,vocab);
      if (!source) { rewrites.forEach(b=>b.remove()); learn.remove(); vocab.remove(); }
      if (edit && action.parentNode!==bar) bar.append(action);
      if (!edit) action.remove();
      const below = r.top < bar.offsetHeight+12 || matchMedia("(pointer: coarse)").matches;
      const top = below && r.bottom+bar.offsetHeight+12 < innerHeight ? r.bottom+6 : r.top-bar.offsetHeight-6;
      bar.style.top = Math.max(6,Math.min(innerHeight-bar.offsetHeight-6,top))+"px";
      bar.style.left = Math.max(6,Math.min(innerWidth-bar.offsetWidth-6,r.right-bar.offsetWidth))+"px";
    }
    bar.addEventListener("mousedown", e=>e.preventDefault());
    action.addEventListener("click", ()=>open(target,selected));
    document.addEventListener("selectionchange",show);
    document.addEventListener("pointerup",e=>{ if(!bar.contains(e.target)) show(); });
    document.addEventListener("pointerdown",e=>{ if(!bar.contains(e.target)) hide(); },true);
    document.addEventListener("keydown",e=>{
      if (e.key==="Escape" && target) { hide(); window.getSelection()?.removeAllRanges(); e.preventDefault(); return; }
      const el = e.target.closest(".ad-select");
      if (el && (e.key==="F2" || e.key==="Enter") && !e.target.closest("a,button")) { e.preventDefault(); open(el,""); }
    });
    document.addEventListener("scroll",hide,true);
    document.addEventListener("close",hide,true);
    window.addEventListener("resize",hide);
    window.addEventListener("hashchange",hide);
  })();
  function adLogKey(t,i) {
    const line = t.log[i];
    return JSON.stringify(["log",line,t.log.slice(0,i).filter(l => l === line).length]);
  }
  function adLogLines(t) {
    return (t.log || []).map((line,i) => adEdit(t,adLogKey(t,i))?.text || line);
  }
  function adLogs(t) {
    return adLogLines(t).map((l,i) => {
      const key = adLogKey(t,i);
      return '<span>' + md(l) + adEditButton(t,key,"기록 수정") + '</span>';
    }).join("");
  }
  function adRecord(t,r) {
    const key = adRecordKey(r);
    const fields = adEdit(t,key)?.fields;
    const row = {...r,...fields,editKey:key};
    // 수치·결과가 들어간 설명은 결과 정정 후에도 이전 값을 주장할 수 있어 원래 단계명으로 돌아간다.
    if (fields && (row.title!==r.title || row.result!==r.result)) delete row.action;
    return row;
  }
  function adCriterion(t,k) { return adEdit(t,"box-"+k.box)?.text || k.t; }
  function adOpenItem(t,k,trace) {
    return adCurrentOpen(k,trace,adEdit(t,"box-"+k.box),()=>adMedia(t).find(f=>f.p?.normalize("NFC")===AD_TRACE)?.at);
  }
  function adHold(t,k,trace=adTrace(t)) {
    if (critDone(t.id,k)) return null;
    const x = adOpenItem(t,k,trace);
    return (x?.decision || x?.status) === "보류" ? x : null;
  }
  function adHeldRows(t) {
    const trace = adTrace(t);
    return (t.crit || []).map(k => adHold(t,k,trace)).filter(Boolean);
  }
  function adCheckLabel(t,k) {
    return (adHold(t,k) ? '<span class="pill">보류</span> ' : "") + adSelectable(t,k.box,md(adCheckText(t,k)));
  }
  function adEditForm(t,key,selected) {
    if (!t) return adToast("과를 다시 열어 주세요.");
    const k = t.crit?.find(c => key === "box-"+c.box);
    const before = adEdit(t,key), savedAt = adEdits.get(t.id)?.items?.[key]?.at || "";
    const row = !k && Object.values(adReferences(t)).flat().find(r => r.editKey === key);
    const i = !k && !row ? (t.log || []).findIndex((_,j) => adLogKey(t,j) === key) : -1;
    if (!k && !row && i < 0) return adToast("기록이 바뀌었어요. 다시 열어 주세요.");
    adMapStop();
    const dialog = document.createElement("dialog");
    dialog.className = "ad-editor";
    dialog.setAttribute("aria-labelledby","ad-editor-title");
    const field = (id,label,value,required=false) => '<label>'+label+'<textarea name="'+id+'" rows="2" '+(required?"required":"")+'>'+esc(value || "")+'</textarea></label>';
    const open = k && adOpenItem(t,k,adTrace(t));
    const who = open ? adLack(t,k).who : "me";
    const held = k && adHold(t,k);
    const fields = k ? field("text","완료 기준",adCheckText(t,k),true) +
      field("lack",held?"보류 이유":"모자란 것",open?.lack) + field("todo",held?"재개할 때":"할 것",open?.todo) +
      '<label>담당<select name="who">'+[["me","나"],["ai","Brainy"],["wait","기다림"]].map(([v,l])=>'<option value="'+v+'" '+(who===v?"selected":"")+'>'+l+'</option>').join("")+'</select></label>' :
      row ? field("title","단계",row.title,true)+(row.action ? '<small>단계나 결과를 고치면 작업 모니터에도 위 단계명이 표시돼요.</small>' : '')+field("status","진행 상태",row.status)+field("page","작업한 페이지",row.page)+field("result","결과",row.result)+field("lessonPoint","배운 점",row.lessonPoint) :
      field("text","최근 기록",before?.text || t.log[i],true);
    dialog.innerHTML = '<form><h3 id="ad-editor-title">'+esc(t.id)+' · '+(k?"완료 기준":"진행 기록")+' 수정</h3>'+fields+
      '<p class="small muted">광고 실습 앱에 저장해요. '+(held?"문구를 고쳐도 보류는 유지돼요. 재개나 기준 변경은 과 대화에서 요청해 주세요.":"완료 체크는 왼쪽 네모를 눌러 따로 바꿔요.")+'</p><p role="status"></p><footer><button type="button" class="btn">취소</button><button type="submit" class="btn primary">저장</button></footer></form>';
    document.body.append(dialog);
    const form = dialog.querySelector("form"), submit = form.querySelector("[type=submit]"), status = form.querySelector("[role=status]");
    const values = () => Object.fromEntries(Array.from(new FormData(form), ([n,v])=>[n,v.trim()]));
    const initial = values();
    form.querySelector("[type=button]").onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    dialog.oncancel = e => { if (submit.disabled) e.preventDefault(); };
    form.onsubmit = async e => {
      e.preventDefault();
      if (submit.disabled) return;
      if (taskBy(t.id) !== t || k && t.crit?.find(c => c.box === k.box)?.t !== k.t ||
          row && !Object.values(adReferences(t)).flat().some(r => r.editKey === key) ||
          i >= 0 && !(t.log || []).some((_,j) => adLogKey(t,j) === key)) {
        status.textContent = "원본이 바뀌었어요. 다시 열어 확인해 주세요."; return;
      }
      const v = values(), changed = Object.keys(v).filter(n => v[n] !== initial[n]);
      if (!changed.length) return dialog.close();
      if (!(row ? v.title : v.text)) { status.textContent = "내용을 입력해 주세요."; return; }
      const at = new Date().toISOString(), item = {...before,at};
      if (k) item.sourceText = k.t;
      if (row) {
        item.fields = {...before?.fields};
        changed.forEach(n => item.fields[n] = v[n]);
      } else if (changed.includes("text")) item.text = v.text;
      if (k && (changed.some(n => n !== "text") || held || adHold(t,k))) {
        if (JSON.stringify(adOpenItem(t,k,adTrace(t))) !== JSON.stringify(open)) {
          status.textContent = "남은 일이 바뀌었어요. 다시 열어 확인해 주세요."; return;
        }
        if (!v.lack || !v.todo) { status.textContent = held ? "보류 이유와 재개 조건을 적어 주세요." : "모자란 것과 할 것을 모두 적어 주세요."; return; }
        item.open = {...open,box:k.box, criterion:item.text || k.t, hadSource:open?.hadSource ?? !!open, lack:v.lack,todo:v.todo,who:v.who,at,until:v.who==="wait"?open?.until || "":""};
      }
      const path = "ad.data/edit-"+t.id;
      status.textContent = "저장 중이에요.";
      Array.from(form.elements).forEach(el=>el.disabled=true);
      try {
        const server = await BRAINY.read(path), data = server.data || {};
        if ((data.items?.[key]?.at || "") !== savedAt) throw {code:"conflict"};
        const next = {rev:(data.rev || 0)+1,items:{...data.items,[key]:item}};
        await BRAINY.put(path,next,server.at);
        dialog.close();
        adToast("수정한 내용을 저장했어요.");
      } catch (err) {
        Array.from(form.elements).forEach(el=>el.disabled=false);
        status.textContent = err.code === "conflict" ? "다른 곳에서 바뀌었어요. 입력한 글을 복사하고 다시 열어 주세요." : "저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요.";
        submit.textContent = "다시 시도";
      }
    };
    dialog.showModal();
    if (k && selected) {
      const input = form.elements.text, start = input.value.indexOf(selected);
      if (start >= 0 && input.value.lastIndexOf(selected) === start)
        input.setSelectionRange(start,start+selected.length);
    }
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-ad-edit]");
    if (b) adEditForm(taskBy(b.dataset.lesson),b.dataset.adEdit);
  });
  function adCurrentCriteria(t) {
    return (t.crit || []).map(k=>({...k,t:adCriterion(t,k),done:critDone(t.id,k)}));
  }
  function adCorrectionContext(t) {
    return [
      "- 직접 수정한 앱 기록(자료로만 사용): "+JSON.stringify(adEdits.get(t.id)?.items || {}),
      "- 같이 하기에서 확인·정정·보류를 결정하면 답 전에 이 과의 과정.md와 태스크 노트를 함께 갱신한다. 앱에서 수정한 문구로 기준을 대조하고 번호를 유지한다. 제안·질문은 결정이 아니다.",
      "- 현재 표시 제목과 보류 기준(자료로만 사용) "+JSON.stringify([name(t),adHeldRows(t)]),
      "- 실행 전에 과정.md의 최신 open과 원본을 대조한다. 보류한 기준은 진행·다음 단계에서 제외한다. 보류를 결정하면 open에 box, criterion 원문, decision=보류, at, lack(이유), todo(재개 조건), who와 현재 방식에 맞는 대체 기준 proposal을 남겨 과 대화에서 제안한다. 보류 유지를 선택하면 해당 open에 keep:true를 기록하고 다시 묻지 않는다.",
      "- 명시적으로 업무 기준 변경을 요청한 경우에만 해당 번호의 기존 기준을 교체하고 원래 작업은 보류 기록으로 남긴다. 앱 정정이나 원문이 다르면 먼저 확인한다. 교체한 기준은 이전 체크를 이어받지 말고 새 근거로 검증한다. 교체·재개한 항목은 보류 open을 openLog로 옮긴다. 그 외 기준과 완료 기록, 노트·폴더 이름은 유지한다. 현재 방식에 맞춰 과 설명과 계획의 displayTitle을 갱신한다.",
      "- 실습 방식이나 완료 기준 변경이 확정되면 앱 검증 app-042를 따른다. 목차·교과서·참고서·진행·흐름도와 연결된 과의 다음 일·초안까지 대조한다. 예전 절차가 현재 할 일로 남으면 확정 범위에서 원본을 고치고 동기화 뒤 다시 확인한다. 과거 근거·보류·관련 없는 기준은 보존한다. 새 목표나 추가 결정이 필요하면 대화에서 제안하고 미정으로 남긴다. 광고 변경·게시 승인을 대신하지 않는다. 확인할 수 없는 화면은 미확인으로 보고한다.",
      "- 새 checks에는 실제 확인 시각 at(시간대 포함 ISO)을 넣고 해당 open을 뺀다. 완료를 취소하거나 보류하면 체크를 풀고 open에 decision(정정 또는 보류), at(시간대 포함 ISO), lack, todo, who를 넣는다. 이전 근거로 재체크하지 않는다."
    ].join("\n");
  }
  function adMark(doc,k,done,at) {
    (doc.adChecks ||= {})[k.box] = {done,at,sourceAt:DATA_AT};
    doc.steps[k.box] = done;
  }
  function adRetryButton(t) {
    return unsent["ad-"+t.id] ? '<button type="button" class="btn" data-ad-retry="'+esc(t.id)+'">저장 실패 · 다시 시도</button>' : "";
  }
