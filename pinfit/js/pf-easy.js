/* 핀핏 — 읽는 설명을 쉬운 말로 (본인용 화면 index.html 만). 글을 끌어 고르면 「✨ 쉬운 말로 · ✏ 직접 바꾸기」가 뜬다.
   · 밖으로 아무것도 보내지 않는다(네트워크·계정·키 없음). 내 기록(pinfit.owner.v1)·백업·수선 링크와 따로, 이 기기 저장소 pinfit.easy.v1 한 칸에만 저장.
   · 쉬운 말 = ① 이 앱 용어 사전(GLOSS)에 있는 어려운 말 뒤에 쉬운 뜻을 괄호로 붙이고 ② 긴 문장을 끊어 한 줄에 하나씩 보인다. 문장을 새로 써 주는 AI가 아니다 — 사전에 없는 말은 그대로다.
   · 이 브라우저에 기기 안 AI(LanguageModel)가 이미 내려받아져 있을 때만 「🧠 기기 AI로」가 보인다(내려받기·바깥 전송 없음 · 아니면 단추 자체가 없다).
   · 결과 안에서 일부를 다시 골라 「더 쉽게」(점점 더 잘게), 저장 · ↩ 한 단계 되돌리기 · 원문으로. 저장하지 않은 것은 새로고침하면 사라진다.
   · 고칠 곳: 용어 = GLOSS, 끊는 길이 = LIM, 단추·말 = 아래 DOM 부분, 모양 = css/pf.css 의 .pe-* */
(function (G) {
  const PF = (G.PF = G.PF || {});
  const KEY = 'pinfit.easy.v1';
  const MAX_ITEMS = 40, MAX_SEL = 1500, MAX_HIST = 5, MIN_SEL = 3;

  /* ── 용어 사전: [말, 쉬운 뜻, 앞 글자 상관없이 찾기] ── */
  const GLOSS = [
    ['단면', '옷을 평평하게 펴서 옆선에서 옆선까지 잰 폭', 1],
    ['둘레', '한 바퀴 돌려 잰 길이', 1],
    ['총장', '옷 맨 위부터 맨 아래까지의 길이', 1],
    ['안쪽 기장', '가랑이에서 밑단까지 다리 안쪽 길이'],
    ['기장', '옷의 길이', 1],
    ['인심', '바지 다리 안쪽 길이'],
    ['밑위', '가랑이 맨 윗점에서 허리선까지의 길이'],
    ['밑단', '바지·소매의 끝자락'],
    ['암홀', '소매가 달리는 팔 구멍의 둘레'],
    ['소매통', '소매 윗부분의 폭'],
    ['어깨 솔기', '어깨선을 꿰맨 이음선'],
    ['복부둘레', '배를 한 바퀴 돌려 잰 길이'],
    ['상완둘레', '윗팔을 한 바퀴 돌려 잰 길이'],
    ['인바디', '몸의 근육·지방을 재는 측정기'],
    ['실측', '줄자로 직접 잰 값', 1],
    ['추정', '정확히 재지 않고 짐작한 값', 1],
    ['수선사', '옷을 몸에 맞게 고쳐 주는 사람'],
    ['수선', '옷을 몸에 맞게 고치는 일', 1],
    ['여유분', '몸보다 넉넉하게 더 둔 치수'],
    ['오버핏', '일부러 크고 넉넉하게 입는 모양'],
    ['슬림핏', '몸에 붙게 좁게 만든 모양'],
    ['핏', '옷이 몸에 맞는 모양새'],
    ['크롭', '짧게 자른 길이'],
    ['와이드', '통이 넓은 모양'],
    ['허용 오차', '이 정도 차이까지는 같다고 보는 폭'],
    ['몸 기준표', '사이즈마다 어울리는 몸 치수를 적어 둔 표'],
    ['북마클릿', '즐겨찾기에 넣어 두고 누르면 실행되는 작은 단추'],
    ['병합', '두 기록을 하나로 합치는 것'],
    ['백업', '만일을 위해 따로 복사해 둔 파일'],
    ['QR', '카메라로 찍으면 링크가 열리는 네모 무늬'],
    ['열쇠', '잠긴 글을 여는 비밀 글자'],
    ['회신', '답으로 돌려보내는 글'],
    ['보류', '일단 멈추고 정하지 않는 것'],
    ['JSON', '프로그램이 읽는 글 형식'],
  ];
  const MEANS = new Set(GLOSS.map((g) => g[1]));
  const LIM = [38, 26, 18]; /* 단계마다 이 글자 수보다 긴 문장만 끊는다 */

  const hangul = (c) => !!c && /[가-힣A-Za-z0-9]/.test(c);
  const norm = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  const nows = (t) => String(t || '').replace(/\s+/g, '');

  /* 어려운 말 뒤에 쉬운 뜻(괄호) — 한 말은 한 번만, 이미 뜻이 붙은 말은 건너뜀 */
  function gloss(text) {
    const src = String(text);
    const taken = [], put = [];
    for (const m of MEANS) { let k = src.indexOf(m); while (k >= 0) { taken.push([k, k + m.length]); k = src.indexOf(m, k + 1); } } /* 이미 붙은 뜻 글 안의 말은 건드리지 않음 */
    const order = GLOSS.slice().sort((a, b) => b[0].length - a[0].length);
    for (const [term, mean, free] of order) {
      let i = src.indexOf(term);
      while (i >= 0) {
        const end = i + term.length;
        const clash = taken.some(([s, e2]) => i < e2 && end > s);
        const before = i ? src[i - 1] : '';
        if (!clash && (free || !hangul(before))) {
          taken.push([i, end]);
          if (before === '(' && src[end] === ')') put.push([end, `: ${mean}`]); /* 괄호 안 말은 괄호를 겹치지 않고 「말: 뜻」 */
          else if (src.startsWith(': ' + mean, end)) { /* 이미 「말: 뜻」 */ }
          else if (src[end] !== '(' && !/^\s*\(/.test(src.slice(end, end + 2))) put.push([end, `(${mean})`]);
          break;
        }
        i = src.indexOf(term, i + 1);
      }
    }
    put.sort((a, b) => b[0] - a[0]);
    let out = src;
    for (const [at, s] of put) out = out.slice(0, at) + s + out.slice(at);
    return out;
  }

  /* 긴 문장 끊기 — depth 0 은 긴 문장만 쉼표·줄표에서, 1 은 · 와 괄호 덧말까지, 2 는 이어 주는 말(하고·며·면…)에서도 */
  function breakLong(s, depth) {
    const lim = LIM[Math.min(depth, 2)];
    if (s.length <= lim) return [s];
    const keep = []; /* 괄호 덩어리는 가려 두고 끊는다(쉬운 뜻이 두 줄로 찢기지 않게) */
    const isGloss = (c) => MEANS.has(c) || Array.from(MEANS).some((m) => c.endsWith(': ' + m));
    let t = s.replace(/\(([^()]*)\)/g, (m, c) => { keep.push(m); return depth >= 1 && c.length >= 10 && !isGloss(c) ? `\n\u0001${keep.length - 1}\u0002` : `\u0001${keep.length - 1}\u0002`; });
    t = t.replace(/\s+[—–]\s+/g, '\n').replace(/;\s*/g, '\n').replace(/,\s+/g, ',\n');
    if (depth >= 1) t = t.replace(/\s·\s/g, '\n').replace(/\s→\s/g, '\n→ ').replace(/:\s+/g, ':\n');
    if (depth >= 2) t = t.replace(/(하고|이고|이며|하며|으며|지만|는데|으면|하면|해서|라서|니까) (?=\S)/g, '$1\n');
    t = t.replace(/\u0001(\d+)\u0002/g, (m, i) => keep[+i]);
    let parts = t.split('\n').map((x) => x.trim().replace(/,$/, '')).filter(Boolean);
    const merged = []; /* 너무 짧은 조각은 앞 조각에 붙인다 */
    for (const p of parts) {
      if (merged.length && p.length < 6) merged[merged.length - 1] += ' ' + p; else merged.push(p);
    }
    return merged;
  }

  /* 쉬운 말 한 번: 문장 끊기 → 용어 뜻 붙이기. changed=false 면 바꿀 것이 없던 것 */
  function simplify(text, depth) {
    const d = Math.max(0, Math.min(2, depth | 0));
    const src = String(text == null ? '' : text).replace(/\r/g, '').trim();
    if (nows(src).length < MIN_SEL) return { text: src, changed: false };
    const paras = src.split(/\n+/).map((p) => p.replace(/([.!?。])\s+(?=\S)/g, '$1\n').split('\n')).reduce((a, b) => a.concat(b), []);
    const lines = [];
    for (const p of paras) { const q = norm(p); if (q) for (const x of breakLong(q, d)) lines.push(x); }
    const out = gloss(lines.join('\n'));
    return { text: out, changed: norm(out) !== norm(src) || out.split('\n').length !== src.split('\n').length };
  }

  /* ── 자리 찾기(글 → 공백 뺀 줄): 다시 그려도 같은 글을 찾는다 ── */
  const CTX = 60;
  function occ(strs, quote) {
    const out = [];
    let k = 0;
    strs.forEach((s, r) => { let from = 0, i; while ((i = s.indexOf(quote, from)) >= 0) { out.push({ r, i, k: k++ }); from = i + 1; } });
    return out;
  }
  function anchor(strs, r, a, b) {
    const s = strs[r], quote = s.slice(a, b + 1);
    let n = 0;
    occ(strs, quote).some((x) => { if (x.r === r && x.i === a) { n = x.k; return true; } return false; });
    return { quote, pre: s.slice(Math.max(0, a - CTX), a), suf: s.slice(b + 1, b + 1 + CTX), n };
  }
  function locate(strs, e, taken) {
    let best = null;
    const want = typeof e.n === 'number' ? e.n : 0;
    for (const x of occ(strs, e.quote)) {
      if (taken && taken(x.r, x.i, x.i + e.quote.length)) continue;
      const s = strs[x.r], p = s.slice(0, x.i), q = s.slice(x.i + e.quote.length);
      let a = 0, b = 0;
      const pre = e.pre || '', suf = e.suf || '';
      while (a < pre.length && p[p.length - 1 - a] === pre[pre.length - 1 - a]) a++;
      while (b < suf.length && q[b] === suf[b]) b++;
      const sc = a + b, d = Math.abs(x.k - want);
      if (!best || sc > best.sc || (sc === best.sc && d < best.d)) best = { r: x.r, i: x.i, sc, d };
    }
    return best;
  }

  /* ── 저장(이 기기 · 내 기록과 따로) ── */
  function cleanItem(x) {
    if (!x || typeof x !== 'object') return null;
    const s = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
    const e = { id: s(x.id, 20), scr: s(x.scr, 80), quote: s(x.quote, MAX_SEL * 2), pre: s(x.pre, CTX), suf: s(x.suf, CTX), n: Number.isInteger(x.n) && x.n >= 0 ? x.n : 0, orig: s(x.orig, MAX_SEL), cur: s(x.cur, MAX_SEL * 3), hist: Array.isArray(x.hist) ? x.hist.map((h) => s(h, MAX_SEL * 3)).slice(-MAX_HIST) : [], src: ['dict', 'edit', 'ai'].includes(x.src) ? x.src : 'dict', saved: true };
    return e.id && e.quote && e.orig && e.cur ? e : null;
  }
  const store = {
    KEY,
    load() {
      const d = PF.ls.get(KEY);
      const items = d && Array.isArray(d.items) ? d.items.map(cleanItem).filter(Boolean).slice(0, MAX_ITEMS) : [];
      return items;
    },
    put(items) {
      return PF.ls.put(KEY, { v: 1, items: items.map((e) => ({ id: e.id, scr: e.scr, quote: e.quote, pre: e.pre, suf: e.suf, n: e.n, orig: e.orig, cur: e.cur, hist: (e.hist || []).slice(-MAX_HIST), src: e.src })) });
    },
  };

  /* ── 기기 안 AI(Chrome 내장 LanguageModel) — 이미 내려받아져 있을 때만. 없으면 단추도 없다 ── */
  const AI_OPT = { expectedInputs: [{ type: 'text', languages: ['ko'] }], expectedOutputs: [{ type: 'text', languages: ['ko'] }] };
  const ai = {
    async check(LM) {
      try { return !!LM && typeof LM.availability === 'function' && (await LM.availability(AI_OPT)) === 'available'; } catch (x) { return false; }
    },
    async run(LM, text, depth, signal) {
      const sys = '한국어 설명을 중학생도 바로 알아듣게 쉬운 말로 바꿔 쓰세요. 숫자·단위·이름은 그대로 두고 뜻을 바꾸거나 새 정보를 넣지 마세요.' + (depth ? ' 지금 글을 더 짧고 더 쉽게 줄이세요.' : '') + ' 바꾼 글만 쓰고 머리말·설명·기호 꾸밈은 쓰지 마세요.';
      const ses = await LM.create(Object.assign({ initialPrompts: [{ role: 'system', content: sys }] }, AI_OPT, signal ? { signal } : {}));
      try {
        let out = String(await ses.prompt(text, signal ? { signal } : undefined) || '').replace(/[*#`]+/g, '').trim();
        if (!out || out.length > Math.max(600, text.length * 3)) throw new Error('쓸 만한 답이 아니에요');
        return out;
      } finally { try { ses.destroy(); } catch (x) { /* 이미 닫힘 */ } }
    },
  };

  const E = (PF.easy = { KEY, GLOSS, LIM, MAX_ITEMS, MAX_SEL, MAX_HIST, simplify, gloss, occ, anchor, locate, cleanItem, store, ai, norm, nows });

  /* ════════ 화면(DOM) — 브라우저에서만 ════════ */
  if (typeof document === 'undefined') return;
  const SEL = '.fine, .tiny, details > p, .reasons li';
  const EXCL = 'textarea, input, select, button, pre, table, svg, script, style, .pill, .linkbox, .item, .mrow, [data-live], .pe-new, .pe-ui, .sheet-bg, [contenteditable]';
  let view = null, bar = null, ENT = {}, PEND = null, AIOK = false, BUSY = false, timer = 0;
  const esc = PF.esc;
  const scr = () => (location.hash || '#home').slice(1).split('/').slice(0, 2).join('/');
  const toast = (m) => { document.querySelectorAll('.toast').forEach((t) => t.remove()); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3600); };
  const savedList = () => Object.values(ENT).filter((e) => e.saved);

  function roots() { return Array.from(view.querySelectorAll(SEL)).filter((el) => !el.closest(EXCL) && !(el.parentElement && el.parentElement.closest(SEL))); }
  function indexOf(root) {
    const m = [], chars = [];
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && !n.parentElement.closest(EXCL) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { const t = n.nodeValue; for (let i = 0; i < t.length; i++) if (!/\s/.test(t[i])) { chars.push(t[i]); m.push([n, i]); } }
    return { s: chars.join(''), m };
  }
  const snapshot = () => { const rs = roots(); return { rs, ix: rs.map(indexOf) }; };

  /* 고른 글 → 자리 표지. 이미 바꾼 곳과 걸치면 null, 바꾼 곳 안이면 {entry,a,b} */
  function readSelection() {
    const sel = G.getSelection && G.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !view) return null;
    const r = sel.getRangeAt(0);
    if (!view.contains(r.commonAncestorContainer)) return null;
    const near = (n) => { const el = n.nodeType === 1 ? n : n.parentElement; return el && (el.closest('.pe-new') || el.closest(SEL)); };
    const A = near(r.startContainer), B = near(r.endContainer);
    if (!A || !B) return null;
    const pe = A.closest && A.closest('.pe-new');
    if (pe) {
      if (!pe.contains(r.endContainer) && r.endContainer !== pe) return null;
      const en = ENT[pe.dataset.pe], tn = pe.firstChild;
      if (!en || !tn) return null;
      const at = (c, o) => (c === tn ? o : o ? tn.nodeValue.length : 0);
      let a = at(r.startContainer, r.startOffset), b = at(r.endContainer, r.endOffset);
      const cur = tn.nodeValue;
      while (a < b && /\s/.test(cur[a])) a++;
      while (b > a && /\s/.test(cur[b - 1])) b--;
      if (b - a < MIN_SEL) return null;
      return { kind: 'sub', en, a, b, text: cur.slice(a, b), rect: r.getBoundingClientRect() };
    }
    const root = A.closest(SEL);
    const rootB = B.closest && B.closest(SEL);
    if (!root || root !== rootB || root.closest(EXCL)) return null;
    if (root.querySelector('.pe-new') && Array.from(root.querySelectorAll('.pe-new')).some((p) => r.intersectsNode(p))) return null;
    const text = r.toString().replace(/\s+/g, ' ').trim();
    if (nows(text).length < MIN_SEL) return null;
    if (text.length > MAX_SEL) return { kind: 'long', rect: r.getBoundingClientRect() };
    const sn = snapshot(), ri = sn.rs.indexOf(root);
    if (ri < 0) return null;
    const ix = sn.ix[ri];
    let a = -1, b = -1;
    const hit = new Map();
    for (let i = 0; i < ix.m.length; i++) {
      const [n, o] = ix.m[i];
      if (!hit.has(n)) hit.set(n, r.intersectsNode(n));
      if (!hit.get(n)) continue;
      if (n === r.startContainer && o < r.startOffset) continue;
      if (n === r.endContainer && o >= r.endOffset) continue;
      if (a < 0) a = i; b = i;
    }
    if (a < 0 || nows(text).length !== b - a + 1) return null;
    return { kind: 'new', text, anc: anchor(sn.ix.map((x) => x.s), ri, a, b), rect: r.getBoundingClientRect() };
  }

  function makeSpan(en) {
    const sp = document.createElement('span');
    sp.className = 'pe-new' + (en.cur.indexOf('\n') >= 0 ? ' ml' : '');
    sp.dataset.pe = en.id;
    sp.tabIndex = 0;
    sp.setAttribute('role', 'button');
    sp.setAttribute('aria-label', '쉬운 말로 바꾼 글. 누르면 되돌리기·저장');
    sp.textContent = en.cur;
    return sp;
  }
  function paint(en) {
    if (!en._sp || !en._sp.isConnected) return;
    en._sp.textContent = en.cur;
    en._sp.classList.toggle('ml', en.cur.indexOf('\n') >= 0);
    en._sp.classList.toggle('dirty', !en.saved);
  }
  /* 한 건을 화면의 제자리에 끼운다 — 원문 조각은 en._f 에 보관(되돌릴 때 그대로) */
  function applyOne(en) {
    const sn = snapshot();
    const hit = locate(sn.ix.map((x) => x.s), en); /* 이미 바꾼 곳은 글줄에서 빠져 있어 겹치지 않는다 */
    if (!hit) return false;
    const m = sn.ix[hit.r].m, last = hit.i + en.quote.length - 1;
    const rg = document.createRange();
    rg.setStart(m[hit.i][0], m[hit.i][1]);
    rg.setEnd(m[last][0], m[last][1] + 1);
    en._f = rg.extractContents();
    en._sp = makeSpan(en);
    en._sp.classList.toggle('dirty', !en.saved);
    rg.insertNode(en._sp);
    return true;
  }

  function apply() { /* 화면을 다시 그린 뒤마다: 이 화면의 바꾼 곳을 제자리에 */
    if (!view) return;
    hideBar();
    const here = scr();
    Object.values(ENT).forEach((en) => { if (en.scr === here && !(en._sp && en._sp.isConnected)) applyOne(en); });
  }

  /* ── 바꾸기 · 되돌리기 · 저장 ── */
  function create(info, out, src) {
    const en = { id: PF.uid(8), scr: scr(), quote: info.anc.quote, pre: info.anc.pre, suf: info.anc.suf, n: info.anc.n, orig: info.text, cur: out, hist: [], src, saved: false };
    ENT[en.id] = en;
    if (!applyOne(en)) { delete ENT[en.id]; toast('고른 자리를 못 찾았어요 — 다시 골라 주세요'); return null; }
    const s = G.getSelection && G.getSelection(); if (s) s.removeAllRanges();
    toast(src === 'edit' ? '바꿨어요 · 저장 전이에요' : '쉬운 말로 바꿨어요 · 저장 전이에요');
    return en;
  }
  function change(en, a, b, out, src) {
    const next = en.cur.slice(0, a) + out + en.cur.slice(b);
    if (next === en.cur) { toast('바뀐 게 없어요'); return; }
    en.hist = (en.hist || []).concat(en.cur).slice(-MAX_HIST);
    en.cur = next; en.src = src; en.saved = false;
    paint(en);
    const s = G.getSelection && G.getSelection(); if (s) s.removeAllRanges();
    toast('바꿨어요 · 저장 전이에요');
  }
  function persist() { return store.put(savedList()); }
  function save(en) {
    const prev = en.saved;
    en.saved = true;
    if (savedList().length > MAX_ITEMS) { en.saved = prev; toast(`저장은 ${MAX_ITEMS}곳까지예요 — 안 쓰는 곳을 원문으로 돌려 주세요`); return; }
    if (!persist()) { en.saved = prev; toast('이 브라우저가 저장을 막아요 — 새로고침하면 사라져요'); return; }
    paint(en);
    toast('저장했어요 · 이 기기에만 있어요');
  }
  function undo(en) {
    if (!en.hist || !en.hist.length) { toast('되돌릴 단계가 없어요'); return; }
    en.cur = en.hist.pop(); en.saved = false;
    paint(en);
    toast('한 단계 되돌렸어요 · 저장 전이에요');
  }
  function restore(en, quiet) {
    if (en._sp && en._sp.isConnected) en._sp.replaceWith(en._f ? en._f.cloneNode(true) : document.createTextNode(en.orig));
    const was = en.saved;
    delete ENT[en.id];
    if (was) persist();
    if (!quiet) toast('원문으로 돌렸어요');
  }

  /* ── 단추 줄 ── */
  function ensureBar() {
    if (bar) return bar;
    bar = document.createElement('div');
    bar.className = 'pe-bar pe-ui';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', '쉬운 말로 바꾸기');
    bar.hidden = true;
    ['pointerdown', 'mousedown', 'touchstart'].forEach((t) => bar.addEventListener(t, (ev) => { if (ev.target.closest('button')) ev.preventDefault(); }, { passive: false }));
    bar.addEventListener('click', onBar);
    document.body.appendChild(bar);
    return bar;
  }
  function hideBar() { PEND = null; if (bar) bar.hidden = true; }
  function showBar(info) {
    ensureBar();
    PEND = info;
    const b = (act, label, cls) => `<button type="button" class="pe-b ${cls || ''}" data-pe-act="${act}">${label}</button>`;
    let h = '';
    if (info.kind === 'long') h = '<span class="pe-note">한 번에 고를 수 있는 글이 너무 길어요 — 한 문단씩 골라 주세요</span>';
    else if (info.kind === 'entry') {
      const en = info.en;
      h = (en.hist && en.hist.length ? b('undo', '↩ 한 단계 되돌리기') : '') + (en.saved ? '<span class="pe-note ok">✓ 저장됨</span>' : b('save', '💾 저장')) + b('edit', '✏ 직접 바꾸기') + b('orig', '원문으로', 'ghost')
        + `<span class="pe-note">${en.src === 'ai' ? '기기 AI가 바꾼 글이에요 — 숫자·치수는 원문과 견주세요 · ' : ''}${en.saved ? '' : '저장 전이에요 · '}일부만 더 쉽게 하려면 글자를 끌어 고르세요</span>`;
    } else {
      h = b('easy', info.kind === 'sub' ? '✨ 더 쉽게' : '✨ 쉬운 말로') + (AIOK ? b('ai', '🧠 기기 AI로') : '') + b('edit', '✏ 직접 바꾸기', 'ghost');
    }
    bar.innerHTML = h;
    bar.hidden = false;
    const r = info.rect, bw = bar.offsetWidth, bh = bar.offsetHeight, vw = G.innerWidth, vh = G.innerHeight;
    let top = r.bottom + 10;
    if (top + bh > vh - 8) top = Math.max(8, r.top - bh - 10);
    bar.style.top = Math.round(top) + 'px';
    bar.style.left = Math.round(Math.min(Math.max(8, r.left + r.width / 2 - bw / 2), Math.max(8, vw - bw - 8))) + 'px';
  }

  function evaluate() {
    if (BUSY || document.querySelector('.pe-dlg')) return;
    const info = readSelection();
    if (info) showBar(info); else if (PEND && PEND.kind !== 'entry') hideBar();
  }

  async function onBar(ev) {
    const btn = ev.target.closest('button[data-pe-act]');
    if (!btn || !PEND) return;
    const info = PEND, act = btn.dataset.peAct;
    if (info.kind === 'entry') {
      const en = info.en;
      if (act === 'undo') undo(en); else if (act === 'save') save(en); else if (act === 'orig') restore(en);
      else if (act === 'edit') return editDlg({ kind: 'sub', en, a: 0, b: en.cur.length, text: en.cur });
      return hideBar();
    }
    if (act === 'edit') return editDlg(info);
    if (BUSY) return;
    const depth = info.kind === 'sub' ? Math.min(2, (info.en.hist || []).length + 1) : 0;
    let out, src = 'dict';
    if (act === 'easy') {
      const r = simplify(info.text, depth);
      if (!r.changed) { toast('이 글은 사전으로 더 쉽게 바꿀 말이 없어요 · ✏ 직접 바꾸기를 써 보세요'); return; }
      out = r.text;
    } else if (act === 'ai') {
      BUSY = true; btn.disabled = true; btn.textContent = '기기 AI가 쓰는 중…';
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), 45000);
      try { out = await ai.run(G.LanguageModel, info.text, depth, ac.signal); src = 'ai'; } catch (x) { out = null; toast('기기 AI가 답하지 못했어요 · 사전 쉬운 말은 그대로 쓸 수 있어요'); }
      clearTimeout(to); BUSY = false;
      if (out == null) { hideBar(); return; }
    } else return;
    if (info.kind === 'sub') { if (!info.en._sp || !info.en._sp.isConnected) { hideBar(); return; } change(info.en, info.a, info.b, out, src); } else create(info, out, src);
    hideBar();
  }

  /* ── 직접 바꾸기 창(내 말로 고쳐 쓰기) ── */
  function editDlg(info) {
    hideBar();
    document.querySelectorAll('.pe-dlg').forEach((x) => x.remove());
    const bg = document.createElement('div');
    bg.className = 'sheet-bg pe-dlg pe-ui';
    bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="직접 바꾸기"><header><h2>직접 바꾸기</h2><button class="iconbtn" type="button" data-pe-x aria-label="닫기">✕</button></header>
      <p class="fine">고른 글을 내 말로 고쳐 써요. 이 기기에서 이 화면의 보이는 글만 바뀌고 어디로도 보내지 않아요.</p>
      <label class="field"><span>바꿀 글</span><textarea id="pe-ta" rows="6" maxlength="${MAX_SEL}"></textarea></label>
      <div class="row"><button class="btn" type="button" data-pe-ok>이대로 바꾸기</button><button class="btn ghost" type="button" data-pe-x>취소</button></div></div>`;
    document.body.appendChild(bg);
    const ta = bg.querySelector('#pe-ta');
    ta.value = info.text;
    ta.focus();
    const close = () => bg.remove();
    bg.addEventListener('click', (ev) => {
      if (ev.target === bg || ev.target.closest('[data-pe-x]')) return close();
      if (!ev.target.closest('[data-pe-ok]')) return;
      const v = ta.value.replace(/\r/g, '').trim();
      if (nows(v).length < 1) { toast('빈 글로는 바꿀 수 없어요'); return; }
      if (info.kind === 'sub') { if (!info.en._sp || !info.en._sp.isConnected) { close(); return; } change(info.en, info.a, info.b, v, 'edit'); } else if (norm(v) === norm(info.text)) { toast('바뀐 게 없어요'); return; } else create(info, v, 'edit');
      close();
    });
    bg.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') close(); });
  }

  /* ── 설정 화면 카드 ── */
  function card() {
    const n = savedList().length;
    return `<section class="card pe-card" data-pe-card><h2>쉬운 말로 읽기</h2>
      <p class="fine">설명 글을 손가락·마우스로 끌어 고르면 「✨ 쉬운 말로」가 떠요. 어려운 말 뒤에 쉬운 뜻을 붙이고 긴 문장을 끊어 줘요(문장을 새로 써 주는 AI가 아니에요). 결과 안에서 일부를 다시 골라 더 쉽게 할 수 있고, 「✏ 직접 바꾸기」로 내 말로 고쳐 쓸 수도 있어요.${AIOK ? ' 이 브라우저에는 기기 안 AI가 있어 「🧠 기기 AI로」도 보여요(이 기기에서만 돌아요).' : ''}</p>
      <p class="tiny">저장한 곳 ${n}개 · 이 기기에만 저장돼요. 내 치수·옷장 기록, 백업 파일, 수선 링크와는 따로예요.</p>
      ${n ? '<button class="btn sm ghost" type="button" data-pe-all style="align-self:flex-start">저장한 쉬운 말 모두 원문으로</button>' : ''}</section>`;
  }
  function clearAll() {
    Object.values(ENT).slice().forEach((en) => restore(en, true));
    ENT = {};
    persist();
    const c = document.querySelector('[data-pe-card]');
    if (c) c.outerHTML = card();
    toast('모두 원문으로 돌렸어요');
  }

  function mount(v) {
    if (view) return;
    view = v;
    store.load().forEach((e) => { ENT[e.id] = e; });
    document.addEventListener('selectionchange', () => { clearTimeout(timer); timer = setTimeout(evaluate, 160); });
    document.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-pe-all]')) return clearAll();
      if (ev.target.closest('.pe-ui')) return;
      const sp = ev.target.closest('.pe-new');
      const s = G.getSelection && G.getSelection();
      if (sp && ENT[sp.dataset.pe] && (!s || s.isCollapsed)) return showBar({ kind: 'entry', en: ENT[sp.dataset.pe], rect: sp.getBoundingClientRect() });
      if (!s || s.isCollapsed) hideBar();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') hideBar();
      const sp = ev.target && ev.target.closest && ev.target.closest('.pe-new');
      if (sp && (ev.key === 'Enter' || ev.key === ' ') && ENT[sp.dataset.pe]) { ev.preventDefault(); showBar({ kind: 'entry', en: ENT[sp.dataset.pe], rect: sp.getBoundingClientRect() }); }
    });
    G.addEventListener('scroll', () => { if (PEND && PEND.kind !== 'entry') hideBar(); }, { passive: true });
    ai.check(G.LanguageModel).then((ok) => { AIOK = ok; });
    apply();
  }
  E.mount = mount; E.apply = apply; E.card = card;
})(globalThis);
