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
  function adStoryPaint() {
    var box = $("ad-story"); if (!box) return;
    if (!STORYD || !PLAN) { box.hidden = true; return; }
    if (!storyV) storyV = STORY.mount(box, { title: "한 일 이야기", go: "과로 가기", note: "위 「내 검수」는 답이나 승인을 기다리는 대화만 세고, 여기는 남은 기준에서 내가 할 것을 모두 보여 줘요.", href: function (c) { return taskBy(c) ? "#book/" + encodeURIComponent(c) : ""; } });
    box.hidden = !storyV.set(adStoryData());
  }
