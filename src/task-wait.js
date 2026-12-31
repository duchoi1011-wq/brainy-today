/* 단계완료는 화면에서만 구분한다. 할일·진행·보류·완료 원본에는 쓰지 않는다. */
const TaskWait = (() => {
  const offset = 9 * 3600000;
  const today = () => new Date(Date.now() + offset).toISOString().slice(0, 10);
  function stage(f, day = today()) {
    if (!f?.action || !f.start || f.start > day) return null;
    if (f.on) return {start:f.start, ready:day >= f.on, why:f.on, action:f.action};
    if (!Array.isArray(f.after) || !f.after.length || typeof f.ready !== "boolean") return null;
    return {start:f.start, ready:f.ready, why:f.after.join(" · ") + " 완료 후", action:f.action};
  }
  function reason(f) {
    const s = stage(f);
    return s && !s.ready ? s.why + " · " + s.action : "";
  }
  // 절전에서 깨어날 때도 한국 날짜로 한 번만 다시 그린다.
  function watch(refresh) {
    let day = today(), timer;
    function tick() {
      clearTimeout(timer);
      timer = setTimeout(tick, 86400000 - (Date.now() + offset) % 86400000 + 100);
      const now = today();
      if (day !== now) { day = now; refresh(); }
    }
    document.addEventListener("visibilitychange", tick);
    tick();
  }
  // 이전의 일반 질문이 새 단계완료를 뒤집지 않는다. 승인과 실행은 항상 우선한다.
  function active(t, chat, updatedAt) {
    if (!chat) return false;
    if (chat.k === "run" || chat.ap) return true;
    if (chat.k !== "mine") return false;
    const start = t.followUp?.start, asked = Date.parse(chat.ai?.at || chat.at);
    return !start || !asked || (!t.stageAt && !t.log?.at(-1)?.startsWith("[" + start + "] 단계완료 | ")) ||
      asked >= Date.parse(start + "T00:00:00+09:00") + 86400000 || !(asked <= Date.parse(t.stageAt || updatedAt));
  }
  function linked(t, title, proj) {
    const link = t.t3, f = t.followUp;
    if (!link?.pick || (f && link.pick < f.start)) return f;
    const v = T3R.picked(link, {wk:TALKHUB.handKey({title, proj})});
    if (!v) return null;
    if (v.questions.length) return {decision:true, start:link.pick};
    return link.followUp || (f && link.pick === f.start ? f : null);
  }
  function doc(t) { return t.ad ? "ad.talk/" + t.ad : "pw.talk/" + t.key; }
  // 지금 추천에서 빠진 일도 새 질문은 확인한다. 기다리는 일의 대화만 읽는다.
  function readChats(tasks, refresh) {
    if (!window.BRAINY?.fetch) return;
    const docs = tasks.filter(t => t.key && !t.archived && reason(t.followUp)).map(doc);
    if (!docs.length) return;
    Promise.all(docs.map(async key => {
      try { return [key, await window.BRAINY.fetch(key)]; }
      catch { return [key, null]; }
    })).then(rows => refresh(Object.fromEntries(rows)));
  }
  return {stage, reason, watch, active, linked, doc, readChats};
})();
