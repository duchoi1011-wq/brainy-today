  // 한 번의 화면 갱신에서 목차·과 머리·집계가 같은 실제 작업 기록을 읽는다.
  const adRecent = new Map();
  function adLatest(t) {
    if (!adRecent.has(t.id)) {
      let latest;
      for (const raw of adTraceRows(t)) {
        const row = adRecord(t,raw);
        if (adWorkLog.excluded(row) || /^(planned|계획|예정|미시작)$/i.test(row.status)) continue;
        if (!latest || adTime(row.time) >= adTime(latest.time)) latest = row;
      }
      adRecent.set(t.id,latest);
    }
    return adRecent.get(t.id);
  }
  function adRunning(t) {
    if (WT.cur() === t.id && WT.busy()) return true;
    const last = adTalk(t.id)?.turns?.at(-1);
    return !!last?.wait && adSt(t).k === "run";
  }
  function adStarted(t) {
    if (adRunning(t)) return true;
    const work = tw(t.id), reset = adTime(work?.adResetAt);
    if ((t.crit || []).some(k => critDone(t.id,k) && (!reset || adTime(work.adChecks?.[k.box]?.at) > reset))) return true;
    const last = adLatest(t);
    return !!last && (!reset || adTime(last.time) > reset);
  }
  // 단계완료는 과 전체의 재개 조건이다. 날짜는 한국 시간, 선행 과는 검증된 완료만 쓴다.
  let adWakeAt = Infinity;
  function adWaiting(t,st) {
    if (t.archived || adRunning(t) || canFinishLesson(t)) return;
    if (st === "할일" && tw(t.id)?.adResetAt) return;
    const f = t.followUp, now = Date.now(), chat = adSt(t);
    // 단계완료 전에 남은 일반 질문은 검수 목록에만 둔다. 승인은 항상 우선한다.
    if (chat.k === "mine") {
      const last = t.log?.at(-1) || "";
      const asked = adTime(chat.ai?.at || chat.at);
      if (chat.ap || !asked || !f?.start || !last.startsWith("["+f.start+"] 단계완료 | ") ||
          asked >= adTime(f.start+" 00:00")+86400000 || asked > adTime(t.stageAt || DATA_AT)) return;
    }
    if (f?.action && adTime(f.start+" 00:00") && now >= adTime(f.start+" 00:00")) {
      if (f.waitFor) return {when:f.waitFor+" 후에 확인해요.",todo:f.action};
      if (f.on) {
        const at = adTime(f.on+" 00:00");
        if (at > now) {
          adWakeAt = Math.min(adWakeAt,at);
          return {when:Number(f.on.slice(5,7))+"월 "+Number(f.on.slice(8))+"일부터 확인해요.",todo:f.action};
        }
      } else if (Array.isArray(f.after) && f.after.length && f.after.every(id=>id!==t.id && taskBy(id)?.exists)) {
        const left = f.after.filter(id=>adBaseState(id)!=="완료");
        if (left.length) return {when:left.join(" · ")+" 완료 후에 확인해요.",todo:f.action};
      }
    }
    // 개별 기준만 대기라면 지금 할 수 있는 기준이 하나라도 있는 과는 진행을 유지한다.
    const trace = adTrace(t);
    const active = (t.crit || []).filter(k=>!critDone(t.id,k) && !adHold(t,k,trace));
    if (!active.length) return;
    const items = active.map(k=>adOpenItem(t,k,trace));
    if (!items.every(adIsWaiting)) return;
    const first = items.sort((a,b)=>(adTime(a.until)||Infinity)-(adTime(b.until)||Infinity))[0];
    if (first.until) adWakeAt = Math.min(adWakeAt,adTime(first.until));
    return {when:first.until ? first.until+"부터 확인해요." : first.lack,todo:first.todo};
  }
  // 기록과 링크는 그대로 둔다. 글쓴이가 표시한 핵심을 먼저 쓰고, 기존 글은 짧은 구절만 고른다.
  function adTocText(value, cls, limit) {
    const plain = adPlainLabel(value).replace(/\s+/g," ").trim();
    const marker = /(?<![\w=])==([^=\s](?:[^=]{0,42}[^=\s])?)==(?!=)/;
    const authored = /`|https?:\/\//.test(value) ? null : marker.exec(plain);
    const text = authored ? plain.replace(new RegExp(marker.source,"g"),"$1") : plain;
    let focus = authored?.[1];
    if (!focus && cls) {
      const clauses = text.split(/(?:[.!?。]|지만|했고|이고|도록|하면|에서|뒤에|후에|후|,)\s+/).filter(Boolean);
      const issue = /아직|못했|미정|미확인|없어|없다|않았|필요|남았|대기|막혔|전이에요|멈췄|실패|보류|거절|오류|중단|불가/;
      const part = cls === "toc-warn" ? clauses.find(x=>issue.test(x)) : clauses.at(-1);
      if (!part) return esc(adClip(text,limit));
      focus = part.replace(/[.!?。]+$/,"").trim();
      if (focus.length > 30) {
        const words = focus.split(" ");
        while (words.length > 1 && words.join(" ").length > 30) {
          if (/아직|미확인|미정|승인|못|안$|않|금지|없|제외|보류|\d/.test(words[0])) break;
          words.shift();
        }
        focus = words.join(" ");
      }
    }
    const start = focus ? (authored ? authored.index : text.lastIndexOf(focus)) : -1;
    if (start < 0 || focus.length > limit-2) return esc(adClip(text,limit));
    const end = start + focus.length;
    // 짧은 화면에서도 판단할 구절은 말줄임표로 잘리지 않게 한다.
    const from = Math.max(0,end-limit+2);
    const before = (from ? "…" : "") + text.slice(from,start);
    const room = limit-before.length-focus.length;
    const after = text.length-end > room ? text.slice(end,end+room-1)+"…" : text.slice(end);
    return esc(before)+"<mark>"+esc(focus)+"</mark>"+esc(after);
  }
  function adTocSummary(t) {
    const status = stateOf(t.id), all = t.crit || [], left = all.filter(k=>!critDone(t.id,k));
    const trace = adTrace(t), active = left.filter(k=>!adHold(t,k,trace));
    const ready = active.filter(item=>!adIsWaiting(adOpenItem(t,item,trace)));
    const k = ready.find(item=>adOpenItem(t,item,trace)) || ready[0] || active[0] || left[0];
    const open = k && adOpenItem(t,k,trace), recent = adLatest(t), chat = adSt(t);
    const limit = innerHeight < 480 ? 38 : innerWidth < 400 ? 85 : 120;
    const line = (label,value,cls="") => value ? '<div class="'+cls+'"><b>'+label+'</b><span>'+adTocText(value,cls,limit)+'</span></div>' : "";
    const flag = status !== "진행" ? "" : chat.k === "stop" ? "대화 멈춤" :
      !active.length && left.length ? "보류 중" : open ? ({me:"내 차례",wait:adIsWaiting(open)?"기다림":"확인 필요",ai:"확인 필요"})[adWho(open)] :
      chat.k === "mine" ? "내 차례" : /^(blocked|막힘)$/.test(recent?.status) && k && k.box === recent.box ? "막힘" : "";
    let html = '<header><strong>'+esc(t.id)+' · '+esc(status)+'</strong>'+
      (flag ? '<em>'+flag+'</em>' : '')+
      (all.length ? '<span>완료 기준 '+(all.length-left.length)+' / '+all.length+'</span>' : '')+'</header>';
    if (adRunning(t)) html += line("지금",adLive(t.id)?.doing || chat.ai?.live?.doing || "답변을 준비하고 있어요.");
    else if (recent) html += line("최근",recent.title);
    if (status === "완료") return html + line("결과","완료 기준을 모두 확인했어요.");
    if (status === "기다림") {
      const wait = adWaiting(t,adBaseState(t.id));
      if (wait) return html + line("재개 조건",wait.when,"toc-warn") + line("다음",wait.todo,"toc-next");
    }
    if (chat.k === "stop") html += line("대화 멈춤",chat.why,"toc-warn");
    if (status === "보류" || (left.length && !active.length)) {
      return html + line("보류",open?.lack || "다시 시작할 때까지 기다려요.","toc-warn") + line("재개 조건",open?.todo,"toc-next");
    }
    if (open) {
      html += line(adIsWaiting(open) ? "기다림" : "막힌 부분",open.lack,"toc-warn");
      html += line(adWho(open)==="me" ? "내 차례" : "다음",open.todo,"toc-next");
    } else if (chat.k === "mine") {
      html += line("내 차례",chat.ap ? "승인할 내용을 확인해 주세요." : chat.dec[0]?.q,"toc-warn");
    } else if (k) {
      if (/^(blocked|막힘)$/.test(recent?.status) && recent.box === k.box) html += line("막힌 부분",recent.result,"toc-warn");
      html += line("다음",adCheckText(t,k),"toc-next");
    } else html += line("확인",all.length ? "기준을 모두 확인했어요. 완료 여부를 정해 주세요." : "아직 완료 기준이 없어요.");
    return html;
  }

  const adToc = (() => {
    const nav = $("toc"), marks = new Map(), tip = document.createElement("aside");
    tip.id = "ad-toc-tip";
    tip.setAttribute("role","tooltip");
    tip.hidden = true;
    document.body.append(tip);
    let anchor;
    function hide() {
      if (!anchor) return;
      anchor.removeAttribute("aria-describedby");
      if (anchor.tagName === "BUTTON") anchor.setAttribute("aria-expanded","false");
      tip.hidden = true;
      anchor = null;
    }
    function show(el) {
      const row = el.closest(".ad-toc-row"), t = taskBy(row.dataset.unit);
      if (!t || !row.getClientRects().length) return hide();
      if (anchor !== el) hide();
      anchor = el;
      tip.innerHTML = adTocSummary(t);
      tip.hidden = false;
      el.setAttribute("aria-describedby",tip.id);
      if (el.tagName === "BUTTON") el.setAttribute("aria-expanded","true");
      const r = row.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      const clamp = (x,max) => Math.max(10,Math.min(x,max-10));
      const side = r.right + 14 + w <= innerWidth - 10;
      const above = !side && r.bottom + 12 + h > innerHeight - 10 && r.top > innerHeight-r.bottom;
      const x = side ? r.right+14 : clamp(r.left,innerWidth-w);
      const y = clamp(side ? (r.top+r.bottom-h)/2 : above ? r.top-h-12 : r.bottom+12,innerHeight-h);
      tip.dataset.arrow = side ? "left" : above ? "bottom" : "top";
      tip.style.left = x+"px";
      tip.style.top = y+"px";
      const a = el.getBoundingClientRect();
      tip.style.setProperty("--point", (side ? clamp((a.top+a.bottom)/2-y,h) : clamp((a.left+a.right)/2-x,w))+"px");
    }
    function mark(id,st) {
      const el = marks.get(id);
      const blocked = adUnit.warning(id);
      if (!el || (el.dataset.state === st && el.dataset.obstacle === blocked)) return;
      el.dataset.obstacle = blocked;
      if (el.closest("a")) el.closest("a").href = blocked || "#book/" + encodeURIComponent(id);
      el.dataset.state = st;
      el.className = "state-mark "+st;
      el.textContent = blocked ? "⚠ 막힘" : st === "할일" ? "" : st;
      if (anchor && el.closest(".ad-toc-row").contains(anchor)) show(anchor);
    }
    function sync() {
      marks.clear();
      for (const row of nav.querySelectorAll(".ad-toc-row")) {
        const id = row.dataset.unit;
        marks.set(id,row.querySelector(".state-mark"));
        mark(id,stateOf(id));
      }
      if (anchor) show(anchor);
    }
    nav.addEventListener("pointerover",e=>{
      const a = e.target.closest(".ad-toc-row a");
      if (a && e.pointerType !== "touch" && !a.contains(e.relatedTarget)) show(a);
    });
    nav.addEventListener("pointerout",e=>{
      if (anchor?.tagName === "A" && !anchor.contains(e.relatedTarget)) hide();
    });
    nav.addEventListener("focusin",e=>{
      if (e.target.matches(".ad-toc-row a:focus-visible")) show(e.target);
    });
    nav.addEventListener("focusout",hide);
    nav.addEventListener("click",e=>{
      const b = e.target.closest(".ad-toc-row button");
      if (b && anchor !== b) show(b); else hide();
    });
    document.addEventListener("pointerdown",e=>{ if (!anchor?.contains(e.target)) hide(); },true);
    document.addEventListener("keydown",e=>{ if (e.key === "Escape") hide(); });
    window.addEventListener("scroll",e=>{
      if (!anchor || !(e.target === document || e.target.contains?.(anchor))) return;
      if (anchor.matches("a:focus-visible")) show(anchor); else hide();
    },true);
    window.addEventListener("resize",hide);
    window.addEventListener("hashchange",hide);
    return {sync,hide,mark};
  })();
