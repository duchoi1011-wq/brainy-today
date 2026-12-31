  /* 📖 한 일 이야기 — 광고 실습 맞춤 (2026-12-30). 그림 · 장면 · 지난 글은 ad.data/story, 지금 글은 「남은 기준 카드」와 같은 원본(과정 기록의 open → adLack)에서 읽어 두 곳이 다르게 말하지 않는다. */
  var STORYD = null, storyV = null;
  function adStoryData() {
    var D = JSON.parse(JSON.stringify(STORYD)), WHO3 = { me: "동욱", ai: "Brainy", wait: "기다림" };
    D.cards = (D.cards || []).filter(function (c) { return Array.isArray(c.v) && c.v.length; });
    D.cards.forEach(function (c) {
      var t = taskBy(c.c), k = t && (t.crit || []).filter(function (x) { return x.box === c.b; })[0], x = k && adLack(t, k), last = c.v[c.v.length - 1];
      if (!k) return;
      const mark = tw(t.id)?.adChecks?.[k.box];
      if (mark || critDone(t.id,k)) c.currentDone = critDone(t.id,k);
      if (!x.known || c.currentDone || (c.done && c.currentDone !== false)) return;
      var raw = adOpenItem(t,k,adTrace(t)) || {}, at = adStamp(raw.at).trim();
      if (adTime(raw.at) && /Z$|[+-]\d\d:\d\d$/.test(raw.at)) at = new Date(adTime(raw.at)+9*3600000).toISOString().slice(0,16).replace("T"," ");
      var same = at === last.at || !at;
      if (!same && at < last.at) return;   /* 결과 폴더 사본이 아직 옛것 — 더 새 글을 지키고 다음 갱신을 기다린다 */
      var y = raw.why && raw.why.text;
      if (!same) { c.v.push(last = { at: at, y: y ? String(y) : c.c + " 과정 기록이 새로 적혔어요.", src: c.c + " 과정 기록", by: (raw.why || {}).by || "" }); c.old = null; }
      last.l = x.lack; last.d = x.todo; last.who = WHO3[x.who]; last.u = x.until;
    });
    delete D.updatedAt;
    return D;
  }
  // 오늘은 전체 기준의 현재 상태만 그린다. 긴 날짜별 기록과 카드는 그림 탭에서 연다.
  var adPlanError = "", adStoryDisconnected = false, adStoryStatus = "진행 기록을 불러오고 있어요.";
  function adGlance(data, status) {
    const tiles = data ? data.tiles : [];
    const steps = [["ad","광고"],["page","방문"],["buy","문의·구매"],["num","측정"],["plan","예산"]];
    const last = data && data.scenes[data.scenes.length-1];
    const at = last && (last.at > data.asof ? last.at : data.asof || last.at);
    const count = rows => rows.filter(t=>t.k==="참" && t.at<=at).length;
    const art = steps.map(([key,label])=>{
      const group = tiles.filter(t=>t.s===key), n=count(group);
      return '<span class="ag-step">'+STORY.art(key)+'<b>'+label+'</b>' +
        (group.length ? '<span class="ag-gauge"><i style="width:'+100*n/group.length+'%"></i></span><span>'+n+'/'+group.length+'</span>' : '')+'</span>';
    }).join("");
    return '<span class="ag-heading"><strong>광고 진행 그림</strong><span>' +
      (last ? '확인한 기준 <b>'+count(tiles)+' / '+tiles.length+'</b>' : '기본 흐름')+'</span></span>' +
      '<span class="ag-path">'+art+'</span><span class="ag-recent">'+
      (adStoryDisconnected ? esc(status) : last ? '<b>최근</b> '+esc(last.c)+' · '+esc(last.t) : esc(status))+
      '</span><span class="ag-go">'+(last?'한 일 이야기 · 재생 보기 →':'기록 상태 보기 →')+'</span>';
  }
  function adStoryPaint() {
    const box = $("ad-story"), info = $("ad-story-status"), link = $("ad-glance");
    if (!box || !info || !link) return;
    const d = STORYD;
    const ready = d && Array.isArray(d.tiles) && d.tiles.every(Boolean) &&
      Array.isArray(d.scenes) && d.scenes.length && d.scenes.every(Boolean) &&
      Array.isArray(d.stations) && d.stations.length && d.stations.every(Boolean) &&
      (d.cards == null || (Array.isArray(d.cards) && d.cards.every(c => c && (!Array.isArray(c.v) || c.v.every(Boolean)))));
    let status = d && !ready ? "진행 기록을 표시할 수 없어요. 맥에서 기록을 다시 동기화해 주세요." :
      ready && !PLAN ? adPlanError || "광고 과 목록을 불러오고 있어요." : adStoryStatus;
    const html = adGlance(ready ? d : null,status);
    if (link._html !== html) { link.innerHTML = html; link._html = html; }
    if (view() !== "story") return;
    if (!ready || !PLAN) {
      if (storyV) storyV.stop();
      box.hidden = true; info.hidden = false; info.textContent = status;
      return;
    }
    if (!storyV) storyV = STORY.mount(box, { title: "한 일 이야기", go: "과로 가기", note: "오늘의 내 검수에는 답이나 승인을 기다리는 대화만, 여기에는 남은 기준에서 내가 할 일이 모두 나와요.", href: function (c) { return taskBy(c) ? "#book/" + encodeURIComponent(c) : ""; } });
    box.hidden = false;
    box.hidden = !storyV.set(adStoryData());
    info.hidden = !box.hidden && !adStoryDisconnected;
    if (!info.hidden) info.textContent = status;
  }
