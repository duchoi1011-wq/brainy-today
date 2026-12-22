/* 핀핏 길 기록 — 브라우저 기록 한 칸마다 「이 칸을 열 때 보던 화면」을 history.state 에 적어 둔다 (2026-12-22).
   전엔 지나온 주소 목록으로 짐작해서 A→B→A 를 새로 열어도 「뒤로 온 것」으로 오해했다(← 옷장인데 눌러 보면 설정).
   이제는 기록 칸마다 번호(id)와 바로 앞 칸(prev)이 붙어 있어서
   - 새로 연 칸: state 가 비어 있음 → 지금 보던 칸을 prev 로 적는다
   - 뒤로·앞으로 온 칸: state 에 번호가 있음 → 그 칸의 prev 를 그대로 믿는다(떠날 때 자리도 번호로 되찾음)
   - 그 자리에서 주소만 바뀐 칸(replace): 번호가 같음
   개인 링크(#r= 회신 · #in= 담기 · #body= 치수 옮기기)는 prev 에 주소를 적지 않는다(열쇠가 다른 기록 칸으로 복제되지 않게).
   화면 없이 시험할 수 있게 window 를 받아 만든다: PF.nav.create(window, { safe, home }). */
(function () {
  const PF = (globalThis.PF = globalThis.PF || {});
  function create(win, opts) {
    const o = opts || {};
    const hist = win.history, loc = win.location;
    const safe = o.safe || (() => true);
    const home = o.home || '';
    let cur = null; /* 지금 보이는 칸 { id, h, prev, x } */
    let pending = null; /* 「돌아가기」가 앞 칸이 없어 주소를 갈아 끼우는 중 — 새 칸은 바뀐 칸의 prev 를 물려받는다 */
    const scroll = {}; /* 칸 번호 → 떠날 때 스크롤 자리 */
    const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    const hashNow = () => loc.hash || home;
    const read = () => { const s = hist.state; const n = s && typeof s === 'object' ? s.nav : null; return n && typeof n.id === 'string' ? n : null; };
    const write = (nav) => { const s = hist.state && typeof hist.state === 'object' ? hist.state : {}; hist.replaceState(Object.assign({}, s, { nav }), ''); };
    const prevOf = (c) => (c ? { id: c.id, h: safe(c.h) ? c.h : '' } : null);

    /** 화면을 그리기 직전에 부른다. kind: load(처음) · same(같은 칸 다시 그리기) · inplace(같은 칸 주소만 바뀜) · push(새로 연 칸) · replace(돌아가기가 갈아 끼운 칸) · traverse(뒤로·앞으로)
     *  scroll: 뒤로·앞으로 온 칸이면 떠날 때 자리(없으면 null) */
    function sync() {
      const now = hashNow();
      const st = read();
      if (cur && st && st.id === cur.id) {
        if (now === cur.h) return { kind: 'same', scroll: null };
        cur.h = now;
        return { kind: 'inplace', scroll: null };
      }
      if (cur) scroll[cur.id] = win.scrollY || 0;
      let kind, ent;
      if (st) { kind = cur ? 'traverse' : 'load'; ent = st; }
      else if (pending && cur) { kind = 'replace'; ent = { id: rid(), prev: pending.prev, x: {} }; write(ent); }
      else { kind = cur ? 'push' : 'load'; ent = { id: rid(), prev: prevOf(cur), x: {} }; write(ent); }
      pending = null;
      cur = { id: ent.id, h: now, prev: ent.prev || null, x: ent.x && typeof ent.x === 'object' ? ent.x : {} };
      return { kind, scroll: kind === 'traverse' && cur.id in scroll ? scroll[cur.id] : null };
    }
    /** 이 칸을 열 때 보던 화면 { id, h } — 없거나 개인 링크였으면 null */
    const prev = () => (cur && cur.prev && cur.prev.h && cur.prev.h !== cur.h ? cur.prev : null);
    /** 돌아가기 — href 가 바로 앞 칸이면 브라우저 뒤로가기(보던 자리까지), 아니면 지금 칸을 href 로 갈아 끼운다
     *  (새 칸을 쌓으면 브라우저 뒤로가기가 방금 떠난 화면으로 다시 돌아와 돌고 돈다) */
    function back(href) {
      const p = prev();
      if (p && p.h === href) { hist.back(); return 'back'; }
      if (href === hashNow()) return 'here';
      pending = { prev: cur ? cur.prev : null };
      loc.replace(href);
      return 'replace';
    }
    /** 바로가기 — href 가 바로 앞 칸이면 뒤로가기로(A→B→A→B… 기록이 쌓이며 도는 것 막기), 아니면 평소처럼 */
    function shortcut(href) {
      const p = prev();
      if (p && p.h === href) { hist.back(); return true; }
      return false;
    }
    /** 이 칸에 붙여 둘 작은 값(예: 상세를 어디서 열었나) — 뒤로·앞으로 와도 남는다. 개인 정보는 넣지 않는다 */
    const data = () => (cur ? cur.x : {});
    function put(obj) {
      if (!cur) return;
      Object.assign(cur.x, obj);
      const st = read();
      if (st && st.id === cur.id) write(Object.assign({}, st, { x: cur.x }));
    }
    /** 앱이 지금 칸의 주소만 바꿀 때(열쇠 지우기 등) — 칸 번호는 그대로 둔다 */
    function replaceHash(h) { hist.replaceState(hist.state, '', h); }
    return { sync, prev, back, shortcut, data, put, replaceHash, current: () => cur };
  }
  PF.nav = { create };
})();
