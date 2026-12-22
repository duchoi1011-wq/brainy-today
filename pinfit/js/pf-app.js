/* 핀핏 — 내 화면(본인용). 홈(실상품 · 담은 상품) · 쇼핑몰 · 옷장 · 수선 · 내 치수 · 설정.
   기록은 이 기기에만(pf-store). 수선사와는 의뢰 한 건짜리 암호 링크로만 오간다.
   상품은 사용자가 몰에서 직접 고른 것만 들어온다(핀핏 담기 · 링크 붙여넣기). 로그인·쿠키·계정 정보는 읽지도 보내지도 않는다. */
(function () {
  const PF = window.PF;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const e = PF.esc;
  const BASE = new URL('./', location.href).href;
  const view = $('#view');
  let C, EX, FEED, MALLS, S;
  let LIVE = {};
  let ctx = {};
  const mem = { bodyIn: null, bodyLink: null, newCand: null, links: {}, review: {}, sel: {}, feedCat: '', q: '', imp: null, merge: null, feedCands: {}, sd: null, sEdit: null, sMore: false, nMore: false, silh: {}, back: null, fitDefault: false };

  /* ── 공통 조각 ── */
  const SRC_CLS = { measured: 'good', tailor: 'good', estimated: 'warn', inbody: 'warn', past: '', example: 'ex', listed: '', target: 'warn' };
  const srcPill = (src) => (src ? `<span class="pill ${SRC_CLS[src] || ''}">${e(C.srcLabels[src] || src)}</span>` : '<span class="pill">비어 있음</span>');
  const exPill = (x) => (x && x.example ? '<span class="pill ex">예시</span>' : '');
  const stLabel = (st) => (C.orderStatus[st] || { label: st }).label;
  const stCls = (st) => ({ draft: '', shared: 'ink', accepted: 'ink', working: 'ink', question: 'warn', done: 'good', received: 'good', reviewed: '', canceled: '' }[st] || '');
  const confPill = (c) => `<span class="pill ${c === 'high' ? 'good' : c === 'medium' ? 'warn' : 'bad'}">${PF.fit.confLabel[c]}</span>`;
  const won = (n) => (PF.num(n) ? `${Math.round(PF.num(n)).toLocaleString('ko-KR')}원` : '');
  const catOptions = (sel) => Object.entries(C.categories).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${e(v.label)}</option>`).join('');
  /* 돌아가기 단추 — 이 기록 칸을 열 때 보던 화면이 그 주소면 브라우저 뒤로가기(보던 자리까지), 아니면 지금 칸을 그 주소로 갈아 끼운다(onClick data-back → NAV.back) */
  const backLink = (href, txt) => `<a class="iconbtn" style="align-self:flex-start;margin-left:-12px" href="${href}" data-back>← ${e(txt)}</a>`;
  /* 길 기록 — 기록 칸마다 「열 때 보던 화면」을 history.state 에 적는다(js/pf-nav.js). 개인 링크(#r= · #in= · #body=)는 적지 않는다 (2026-12-22 「뒤로가기가 이상하고 없거나」) */
  const PRIVATE = /^#(r|in|body)=/;
  const NAV = PF.nav.create(window, { home: '#home', safe: (h) => !PRIVATE.test(h) });
  const SCREEN = { home: '홈', closet: '옷장', repair: '수선', style: '내 스타일 추천', me: '내 치수', malls: '쇼핑몰', settings: '설정' };
  /* 위쪽 「쇼핑몰」·「설정」처럼 어디서든 여는 화면 — 바로 앞 화면으로 돌아가고, 앞이 없으면 기본 화면으로 */
  function backPrev(defHref, defTxt) {
    const p = NAV.prev();
    const prev = p ? p.h : '';
    if (!prev || PRIVATE.test(prev)) return backLink(defHref, defTxt);
    const [pv, pid] = prev.slice(1).split('/');
    const txt = pv === 'closet' && pid ? '옷 정보' : pv === 'repair' && pid ? '수선 의뢰' : pv === 'item' || pv === 'feed' ? '상품' : pv === 'me' ? '내 치수' : SCREEN[pv];
    return txt ? backLink(prev, txt) : backLink(defHref, defTxt);
  }
  const imgSrc = (u) => { const x = PF.safeUrl(u); return /^https:\/\//.test(x) ? x : ''; };
  /* 사진: 몰 서버의 원본 주소. 못 불러오면 치수로 그린 옷 모양으로 */
  const photo = (item, values) => {
    const ph = `<div class="ph">${PF.preview(item.cat, values || {}, [], { label: PF.fit.catLabel(item.cat) })}</div>`;
    const src = imgSrc(item.img);
    return src ? `<img src="${e(src)}" alt="${e(item.name || '')}" loading="lazy" referrerpolicy="no-referrer" data-fallback="1">` : ph;
  };
  const thumbOf = (item, values) => `<span class="thumb">${imgSrc(item.img) ? `<img src="${e(imgSrc(item.img))}" alt="" loading="lazy" referrerpolicy="no-referrer" data-fallback="1">` : PF.preview(item.cat, values || {}, [], { label: PF.fit.catLabel(item.cat) })}</span>`;

  function toast(msg) {
    $$('.toast').forEach((t) => t.remove());
    const t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3200);
  }
  function sheet(html) {
    closeSheet();
    const bg = document.createElement('div');
    bg.className = 'sheet-bg';
    bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
    bg.addEventListener('click', (ev) => { if (ev.target === bg) closeSheet(); });
    document.body.appendChild(bg);
    const f = bg.querySelector('.sheet button:not([data-act="sheet-close"]), .sheet a, .sheet input, .sheet textarea');
    if (f) f.focus({ preventScroll: true });
  }
  function closeSheet() { $$('.sheet-bg').forEach((x) => x.remove()); }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (x) { ok = false; }
      ta.remove();
      return ok;
    }
  }

  /* ── 저장 · 동기 ── */
  function commit(full) {
    const ok = PF.store.save(S);
    const el = $('#saved');
    if (el) {
      el.className = 'saved' + (ok ? '' : ' bad');
      el.innerHTML = ok ? `<span class="sv-w">저장됨 </span>${e(PF.date(S.updatedAt).split(' ').pop())}` : '이 브라우저에 저장 못 함 — 설정에서 백업하세요';
    }
    navDots();
    if (full) render(); else refreshLive();
    return ok;
  }
  function refreshLive() {
    for (const [k, fn] of Object.entries(LIVE)) {
      const el = document.querySelector(`[data-live="${k}"]`);
      if (el) el.innerHTML = fn();
    }
  }
  function navDots() {
    const need = S.orders.some((o) => ['done', 'question', 'received'].includes(o.status));
    const d = $('#nav-repair .dot');
    if (d) d.hidden = !need;
  }

  /* ── 길찾기 ── 옛 주소(#fit · #pick · #shop)도 연다 */
  function route() {
    const h = location.hash || '#home';
    if (h.startsWith('#r=')) return takeReply(h);
    if (h.startsWith('#in=')) return takeImport(h.slice(4));
    if (h.startsWith('#body=')) return takeBody(h);
    render();
  }
  let lastKey = null; /* 마지막으로 그린 화면(종류/번호) — 바뀌면 맨 위, 같으면 스크롤 유지 */
  function render() {
    const keepY = window.scrollY;
    const nv = NAV.sync(); /* 새로 연 칸 · 뒤로·앞으로 온 칸 · 같은 칸 다시 그리기를 가린다 */
    LIVE = {};
    ctx = {};
    const parts = (location.hash || '#home').slice(1).split('/').map(decodeURIComponent);
    let [v, id] = parts;
    if (v === 'fit') { v = id === 'body' ? 'me' : 'home'; id = ''; }
    if (v === 'pick') { v = id && id !== 'new' ? 'item' : id === 'new' ? 'item' : 'home'; }
    if (v === 'shop') { v = 'home'; id = ''; }
    if (v === 'item' || v === 'feed') { /* 어디서 연 상세인지 — 새로 열면 그 칸에 적고, 뒤로·앞으로 오면 그 칸에 적힌 대로 */
      if (nv.kind === 'push' || nv.kind === 'replace') NAV.put({ from: mem.back || null });
      else if ('from' in NAV.data()) mem.back = NAV.data().from;
    }
    const fromStyle = mem.back === 'style';
    const TABS = { home: 'home', malls: '', closet: 'closet', repair: 'repair', me: 'me', settings: 'me', item: fromStyle ? 'style' : 'home', feed: fromStyle ? 'style' : 'home', style: 'style' };
    const tab = v in TABS ? TABS[v] : 'home'; /* 쇼핑몰은 주 메뉴가 아니라 위쪽 「쇼핑몰」 링크가 켜진다 */
    if (v !== 'item' && v !== 'feed') mem.back = null;
    $$('.nav a').forEach((a) => { a.classList.toggle('on', a.dataset.tab === tab); if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $$('[data-top]').forEach((a) => { const on = a.dataset.top === v; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    let html;
    try {
      if (v === 'closet') html = id ? viewGarment(id) : viewCloset();
      else if (v === 'item') html = id === 'new' ? viewNewCand() : viewItem(S.candidates.find((x) => x.id === id), true);
      else if (v === 'feed') html = viewItem(feedCand(id), false);
      else if (v === 'repair') html = id ? viewOrder(id) : viewRepair();
      else if (v === 'malls') html = viewMalls();
      else if (v === 'style') html = viewStyle();
      else if (v === 'me') html = viewMe();
      else if (v === 'settings') html = viewSettings();
      else html = viewHome();
    } catch (err) {
      html = `<div class="card"><h2>화면을 그리다 멈췄어요</h2><p class="fine">${e(err.message)}</p><a class="btn ghost" href="#home">홈으로</a></div>`;
      console.error(err);
    }
    view.innerHTML = html;
    refreshLive();
    navDots();
    const key = (v || 'home') + '/' + (id || '');
    /* 같은 칸 다시 그리기는 그 자리 · 뒤로·앞으로 온 칸은 떠날 때 자리 · 새로 연 화면은 맨 위 */
    window.scrollTo(0, nv.kind === 'same' ? keepY : nv.scroll != null ? nv.scroll : key === lastKey ? keepY : 0);
    if (v === 'me' && id === 'fit' && key !== lastKey) { const f = $('#fitpref'); if (f) { f.scrollIntoView({ block: 'start' }); const hb = f.querySelector('button'); if (hb) hb.focus({ preventScroll: true }); } }
    lastKey = key;
    if (PF.easy && PF.easy.apply) PF.easy.apply(); /* 쉬운 말로 바꾼 곳을 제자리에 */
    const t = '핀핏';
    const h1 = view.querySelector('h1');
    document.title = (h1 ? h1.textContent.trim().slice(0, 40) + ' · ' : '') + t;
  }

  /* ════════ 상품 공통 ════════ */
  function feedCand(id) {
    const f = (FEED.items || []).find((x) => x.id === id);
    if (!f) return null;
    if (!mem.feedCands[id]) mem.feedCands[id] = Object.assign(PF.imp.toCandidate(PF.imp.fromFeed(f), MALLS.malls, { cat: f.cat, srcKind: 'feed' }), { id: 'feed-' + f.id, feedId: f.id, capturedAt: FEED.capturedAt });
    return mem.feedCands[id];
  }
  const savedOf = (item) => item && (S.candidates.find((c) => c.id === item.id) || (item.feedId && S.candidates.find((c) => c.feedId === item.feedId)) || (item.url && PF.imp.findSame(S.candidates, item.url)));
  /* 사진 위 한 줄 판정 — 표가 있으면 추천 사이즈, 몸 기준표면 몸 기준, 없으면 「사이즈표 없음」 */
  function fitOf(item) {
    if (item.sizes && item.sizes.length) {
      const r = PF.fit.recommend(fitCtx(item, false).state, item);
      if (!r.best) return { cls: '', txt: '내 치수 넣으면 추천', r };
      const b = r.best;
      if (r.verdict === 'hold') return { cls: 'bad', txt: `보류 · 근접 ${b.label}`, r };
      const k = PF.fit.sizeSummary(b.ev).kind;
      if (k === 'fix') return { cls: 'warn', txt: `${b.label} · 수선 ${b.ev.fixes.length}곳`, r };
      if (k === 'ok') return { cls: 'good', txt: `${b.label} 잘 맞음`, r };
      return { cls: '', txt: `${b.label} 추천 · 일부만 견줌`, r };
    }
    if (item.bodyChart) {
      const rb = PF.fit.recommendBody(S, item);
      return { cls: '', txt: rb.best ? `몸 기준 ${rb.best.label}` : '몸 치수 필요', rb };
    }
    return { cls: '', txt: '사이즈표 없음' };
  }
  function pcard(item, href, opt) {
    const f = fitOf(item);
    const saved = !!savedOf(item);
    const firstVals = item.sizes && item.sizes[0] ? item.sizes[0].values : {};
    return `<div class="pcard"><a href="${href}" style="display:contents;color:inherit;text-decoration:none">
      <div class="pimg">${photo(item, firstVals)}<span class="fitb ${f.cls}">${e(f.txt)}</span></div>
      <div class="pinfo"><span class="brand-n">${e(item.brand || item.shop || '')}</span><span class="name">${e(item.name)}</span>
        ${item.price ? `<span class="price">${won(item.price)}</span>` : ''}<span class="meta">${e(item.shop || PF.host(item.url) || '')}${opt && opt.meta ? ' · ' + e(opt.meta) : ''}${exPill(item)}</span></div></a>
      ${opt && opt.noSave ? '' : `<button class="save-btn" data-act="item-like" data-feed="${e(item.feedId || '')}" data-id="${e(item.id)}" aria-pressed="${saved}" aria-label="${saved ? '담기 취소' : '담기'}"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>`}</div>`;
  }

  /* ════════ 홈 ════════ */
  function nextStep() {
    const act = S.orders.find((o) => o.status === 'question') || S.orders.find((o) => o.status === 'done') || S.orders.find((o) => o.status === 'received');
    if (act) {
      const t = { question: '수선사가 물어본 게 있어요', done: '수선이 끝났대요 — 받으면 「받음」', received: '받은 옷 후기를 남겨 주세요' }[act.status];
      return { title: t, text: act.title, href: `#repair/${act.id}` };
    }
    if (!PF.fit.body(S.me, 'height') || !PF.fit.body(S.me, 'weight')) return { title: '내 치수를 넣으면 사진마다 맞는 사이즈가 떠요', text: '키·몸무게만 있어도 짐작해요(추정 표시)', href: '#me' };
    return null;
  }
  function malls() {
    const all = MALLS.malls.concat(S.malls.custom || []);
    const order = S.malls.order || [];
    const idx = (m) => { const i = order.indexOf(m.id); return i < 0 ? 999 + all.indexOf(m) : i; };
    return all.slice().sort((a, b) => idx(a) - idx(b));
  }
  const favIds = () => (Array.isArray(S.malls.fav) ? S.malls.fav : MALLS.malls.filter((m) => m.fav).map((m) => m.id));
  const shown = () => malls().filter((m) => !(S.malls.hidden || []).includes(m.id));

  function viewHome() {
    let h = '';
    const n = nextStep();
    const fav = favIds();
    const ms = shown().sort((a, b) => (fav.includes(b.id) ? 1 : 0) - (fav.includes(a.id) ? 1 : 0));
    h += `<div class="pastebar"><textarea id="paste-in" rows="1" placeholder="상품 링크·공유 문구 붙여넣기" aria-label="상품 링크나 공유 문구"></textarea><button class="btn sm" data-act="paste-import">가져오기</button></div>`;
    if (n && n.href.startsWith('#repair')) h += nudge(n);
    else if (n) h += nudge(n, true);
    if (PF.store.hasExample(S)) h += exBanner();
    h += `<div class="chips mall-row" aria-label="내 쇼핑몰">${ms.map((m) => `<a class="chip" href="${e(m.home)}" target="_blank" rel="noopener noreferrer">${fav.includes(m.id) ? '<span class="star" aria-hidden="true">★</span>' : ''}${e(m.name)}</a>`).join('')}<a class="chip ghost" href="#malls">편집·핀핏 담기 설치</a></div>`;
    const open = S.candidates.filter((c) => c.status === 'open');
    if (open.length) h += `<section class="sec"><div class="sec-h"><h2>담은 상품 <span class="tiny">${open.length}</span></h2><a href="#item/new">표로 직접 넣기 ›</a></div><div class="pgrid">${open.map((c) => pcard(c, '#item/' + c.id, { meta: c.importedAt ? PF.day(c.importedAt) + ' 담음' : '' })).join('')}</div></section>`;
    const active = S.orders.filter((o) => !['reviewed', 'canceled'].includes(o.status));
    if (active.length) h += `<section class="sec"><div class="sec-h"><h2>진행 중 수선</h2><a href="#repair">전체 ›</a></div><div class="list">${active.slice(0, 3).map(orderItem).join('')}</div></section>`;
    const cats = [['', '전체'], ['top', '상의'], ['bottom', '하의']];
    LIVE.feed = () => (FEED.items || []).filter((f) => !mem.feedCat || PF.fit.groupOf(f.cat) === mem.feedCat).map((f) => pcard(feedCand(f.id), '#feed/' + encodeURIComponent(f.id))).join('');
    h += `<section class="sec tight"><div class="chips" role="group" aria-label="종류">${cats.map(([k, l]) => `<button class="chip" data-act="feed-cat" data-v="${k}" aria-pressed="${mem.feedCat === k}">${l}</button>`).join('')}<span class="tiny feed-date">${e(PF.day(FEED.capturedAt))} 몰 화면 기준</span></div>
      <div class="pgrid" data-live="feed"></div>
      <p class="tiny">무신사·29CM·유니클로·코오롱몰·ZARA·COS·H&amp;M·W컨셉 상품 상세에서 핀핏 담기와 같은 코드로 읽은 실제 상품이에요. 사진은 각 몰 서버의 원본, 가격·재고는 바뀔 수 있어요.</p></section>`;
    return h;
  }
  const nudge = (n, slim) => `<a class="banner warn${slim ? ' slim' : ''}" href="${n.href}" style="text-decoration:none"><span class="grow"><b>${e(n.title)}</b>${slim ? '' : `<br><span style="font-size:12px">${e(n.text)}</span>`}</span><span class="chev" aria-hidden="true">›</span></a>`;
  function exBanner() {
    return `<div class="banner"><span class="grow"><b>예시 자료</b>가 섞여 있어요 — 「예시」 표시는 실제 내 치수가 아니에요.</span><button class="btn sm ghost" data-act="example-clear">예시 지우기</button></div>`;
  }

  /* ════════ 상품 상세 (담은 상품 · 실상품 같은 화면) ════════ */
  function viewItem(item, isSaved) {
    if (!item) return `${backLink('#home', '홈')}<div class="card empty"><p>이 상품을 찾을 수 없어요.</p></div>`;
    const saved = savedOf(item);
    if (!isSaved && saved) item = saved; /* 이미 담은 실상품은 담은 쪽(고친 표)을 보여 준다 */
    ctx.c = isSaved || saved ? item : null;
    ctx.item = item;
    const url = PF.safeUrl(item.url);
    const mall = item.mallId ? malls().find((m) => m.id === item.mallId) : null;
    const when = item.capturedAt ? `${PF.day(item.capturedAt)} 화면 기준` : item.importedAt ? `${PF.day(item.importedAt)} 담음` : '';
    const firstVals = item.sizes && item.sizes[0] ? item.sizes[0].values : {};
    const fc = (ctx.fc = fitCtx(item, mem.back === 'style'));
    LIVE.ifit = () => itemFit(item, fc);
    const intent = PF.style.ready() ? PF.style.intentNote(item) : '';
    const silh = silhOf(fc);
    const agreed = mem.silh[item.id];
    let h = `${mem.back === 'style' ? backLink('#style', '내 스타일 추천') : backLink('#home', '홈')}<div class="detail"><div class="dimg">${photo(item, firstVals)}</div><div class="dinfo">
      <div class="stack s"><span class="brand-n">${e(item.brand || item.shop || PF.host(url))}</span><h1>${e(item.name)}</h1>
        <div class="row">${item.price ? `<span class="price">${won(item.price)}</span>` : ''}<span class="tiny">${e(mall ? mall.name : item.shop || '')}${when ? ' · ' + e(when) : ''}</span>${exPill(item)}${item.status === 'bought' ? `<span class="pill good">${e(item.boughtSize || '')} 삼</span>` : ''}</div></div>
      ${intent ? `<p class="banner warn">${e(intent)}</p>` : ''}
      <div data-live="ifit" class="stack"></div>
      <div class="cta">
        <button class="btn ghost" data-act="item-like" data-feed="${e(item.feedId || '')}" data-id="${e(item.id)}" aria-pressed="${!!saved}" aria-label="${saved ? '담기 취소' : '담기'}">${saved ? '♥' : '♡'}</button>
        ${url ? `<a class="btn ghost" href="${e(url)}" target="_blank" rel="noopener noreferrer">몰에서 보기</a>` : '<span></span>'}
        <button class="btn" data-act="item-order">사고 수선 맡기기</button>
      </div>
      ${silh ? `<label class="check"><input type="checkbox" data-silh="${e(item.id)}" data-txt="${e(silh)}"${agreed === silh ? ' checked' : ''}><span><b>수선 맡길 때 내 스타일 실루엣 넣기</b> <span class="tiny">본인 동의 · 기본 꺼짐</span><br><span class="tiny">「${e(silh)}」 한 줄만 의뢰의 전체 요청 글에 들어가요. 내가 쓴 글·치수·이름은 안 들어가고, 의뢰 화면에서 고칠 수 있어요.</span>${agreed && agreed !== silh ? '<br><span class="pill warn">고른 핏이 바뀌어 문구가 달라졌어요 — 넣으려면 다시 체크</span>' : ''}</span></label>` : ''}
      <button class="btn ghost sm" style="align-self:flex-start" data-act="item-bought">샀어요 → 옷장에 넣기</button>
      <p class="tiny">「샀어요」는 고른 사이즈의 쇼핑몰 표기 치수로 옷장에 넣어요. 받으면 직접 재서 고쳐 주세요. 결제는 몰에서 직접 해요 — 핀핏은 주문·결제를 하지 않아요.</p>
      </div></div>`;
    h += chartCard(item);
    if (ctx.c) h += candEdit(item);
    return h;
  }
  /* 사이즈 판정 덩어리 */
  function itemFit(item, fc) {
    fc = fc || fitCtx(item, false);
    const group = PF.fit.groupOf(item.cat);
    if (item.bodyChart && !(item.sizes && item.sizes.length)) {
      const rb = PF.fit.recommendBody(S, item);
      return `<div class="verdict"><span class="eyebrow">몸 치수 기준표로 고른 사이즈 · 추정</span>${rb.best ? `<div class="big"><b>${e(rb.best.label)}</b><span class="fine">${rb.inside ? '내 몸 치수가 이 칸에 들어요' : '가장 가까운 칸'}</span></div>` : ''}<p class="fine">${e(rb.text)}</p>${rb.best ? '' : '<a class="btn sm ghost" style="align-self:flex-start" href="#me">내 치수 넣기</a>'}</div>
        <div class="tblwrap"><table class="tbl"><thead><tr><th>사이즈</th>${item.bodyChart.keys.map((k) => `<th>몸 ${e((C.body[k] || {}).label || k)}</th>`).join('')}</tr></thead><tbody>${item.bodyChart.sizes.map((s) => `<tr><td>${e(s.label)}${rb.best && rb.best.label === s.label ? (rb.verdict === 'hold' ? ' 근접' : ' ★') : ''}</td>${item.bodyChart.keys.map((k) => { const r = s.body[k]; return `<td>${r ? (r.lo === r.hi ? PF.fmt(r.lo) : `${PF.fmt(r.lo)}~${PF.fmt(r.hi)}`) : '—'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    if (!item.sizes || !item.sizes.length) return noChart(item, fc);
    const r = PF.fit.recommend(fc.state, item);
    if (!r.best) return `<div class="verdict"><span class="eyebrow">내 사이즈</span><p class="fine">견줄 기준이 없어요. 몸 치수(키·몸무게만이라도)나 옷장의 편한 옷을 넣으면 사이즈를 골라 드려요.</p><a class="btn sm" style="align-self:flex-start" href="#me">내 치수 넣기</a></div>${sizeButtons(item, r, item.sizes[0].label)}`;
    const b = r.best;
    const sel = mem.sel[item.id] && r.sizes.some((s) => s.label === mem.sel[item.id]) ? mem.sel[item.id] : b.label;
    const selS = r.sizes.find((s) => s.label === sel) || b;
    const drafts = PF.fit.draftTargets(selS.ev);
    const sum = PF.fit.sizeSummary(selS.ev);
    const hold = r.verdict === 'hold';
    const kind = PF.fit.sizeSummary(b.ev).kind;
    const vcls = hold ? 'bad' : kind === 'ok' ? 'good' : kind === 'fix' ? 'warn' : '';
    const head = r.sizes.map((s) => `<th class="${s.label === b.label ? 'best' : ''}">${e(s.label)}${s.label === b.label ? (hold ? ' 근접' : ' ★') : ''}</th>`).join('');
    const rows = PF.fit.areas(group).map(([a, def]) => {
      if (!r.sizes.some((s) => (s.ev.rows.find((x) => x.area === a) || {}).status !== 'nodata')) return '';
      const t = (r.sizes[0].ev.rows.find((x) => x.area === a) || {}).basis;
      return `<tr><td>${e(def.label)}${(item.derived || []).includes(a) ? '<span class="tiny"> (총장−밑위)</span>' : ''}<br><span class="tiny">기준 ${t ? PF.fmt(def.kind === 'circ' ? t.v / 2 : t.v) : '—'}${def.kind === 'circ' ? ' 단면' : ''}</span></td>${r.sizes.map((s) => {
        const x = s.ev.rows.find((y) => y.area === a);
        if (!x || x.status === 'nodata') return '<td>—</td>';
        const cls = x.status === 'good' ? 'good' : x.fix && x.fix.ok ? 'warn' : 'bad';
        return `<td class="${cls}">${PF.sign(def.kind === 'circ' ? x.diff / 2 : x.diff)}</td>`;
      }).join('')}</tr>`;
    }).join('');
    return `${fitBanner(fc)}<div class="verdict ${vcls}"><span class="eyebrow">내 사이즈 ${confPill(b.ev.confidence)}</span>
        <div class="big"><b>${e(b.label)}</b><span class="fine">${hold ? '가장 근접 · 추천 보류' : kind === 'ok' ? '수선 없이 잘 맞아요' : kind === 'fix' ? `수선 ${b.ev.fixes.length}곳이면 맞아요` : '견준 부위만 맞아요'} · ${b.ev.score}점</span></div>
        <ul class="reasons">${r.reasons.slice(0, 4).map((x) => `<li class="${x.tone}">${e(x.text)}</li>`).join('')}</ul></div>
      ${sizeButtons(item, r, sel)}
      <div class="stack s"><b>${e(sel)} 사이즈로 사면</b><p class="${sum.tone === 'bad' ? 'banner bad' : 'fine'}">${e(sum.text)}</p>
        ${drafts.length ? `<div class="pv">${PF.preview(item.cat, (item.sizes.find((s) => s.label === sel) || {}).values, drafts, { label: sel + ' 사이즈 수선 미리보기' })}</div><div class="legend"><span><i></i>${e(sel)} 그대로</span><span><i class="after"></i>수선하면</span></div>${PF.garmentTargets({ cat: item.cat, targets: drafts })}` : ''}</div>
      <details><summary>사이즈별 차이 (단면 cm)</summary><div class="tblwrap"><table class="tbl"><thead><tr><th>부위</th>${head}</tr></thead><tbody>${rows}</tbody></table></div>
        <p class="tiny">초록 기준 안 · 주황 수선으로 맞춤 · 빨강 수선으로 못 맞춤. 숫자는 내 기준과 옷 단면의 차이예요. 쇼핑몰 표기 치수라 실물과 1~2cm 다를 수 있어요.</p></details>
      ${(r.reasons || []).length > 4 ? `<details><summary>판단 근거 더 보기</summary><ul class="reasons">${r.reasons.slice(4).map((x) => `<li class="${x.tone}">${e(x.text)}</li>`).join('')}</ul></details>` : ''}`;
  }
  function sizeButtons(item, r, sel) {
    return `<div class="stack s"><span class="eyebrow">사이즈</span><div class="sizes" role="group" aria-label="사이즈">${r.sizes.map((s) => `<button data-act="size" data-id="${e(item.id)}" data-v="${e(s.label)}" aria-pressed="${s.label === sel}">${e(s.label)}${r.best && s.label === r.best.label ? `<span class="rec${r.verdict === 'hold' ? ' near' : ''}">${r.verdict === 'hold' ? '근접' : '추천'}</span>` : ''}</button>`).join('')}</div></div>`;
  }
  /* 사이즈표가 없을 때 — 몰 화면에서 볼 내 기준 단면을 보여 주고, 표를 붙여 넣게 한다 */
  function noChart(item, fc) {
    fc = fc || fitCtx(item, false);
    const group = PF.fit.groupOf(item.cat);
    const rows = PF.fit.areas(group).map(([a, def]) => {
      const t = PF.fit.target(fc.state, item.cat, a);
      return t ? `<tr><td>${e(def.label)}${def.kind === 'circ' ? ' 단면' : ''}</td><td>${PF.fmt(PF.fit.flatOf(def, t.v))} cm 안팎</td><td class="tiny">${e(t.text)}</td></tr>` : '';
    }).join('');
    return `<div class="verdict"><span class="eyebrow">사이즈표가 아직 없어요</span><p class="fine">이 상품은 몰 화면에서 사이즈표를 열어야 보여요. 표를 연 상태로 「핀핏 담기」를 다시 누르거나, 표를 복사해 아래에 붙여 넣으면 사이즈마다 견줘요.</p></div>
      ${rows ? `${fitBanner(fc)}<div class="stack s"><b>몰 사이즈표에서 이 숫자를 찾으세요 <span class="tiny">내 기준 · 펴서 잰 단면</span></b><div class="tblwrap"><table class="tbl"><tbody>${rows}</tbody></table></div></div>` : '<p class="tiny">내 치수를 넣으면 몰 사이즈표에서 찾을 내 기준 숫자를 알려 드려요.</p>'}`;
  }
  function chartCard(item) {
    const d = (mem.chartIn = mem.chartIn && mem.chartIn.id === item.id ? mem.chartIn : { id: item.id, text: '', force: '' });
    LIVE.chartp = () => {
      if (!d.text.trim()) return '';
      const p = PF.fit.parseChart(d.text, PF.fit.groupOf(item.cat), d.force);
      if (p.error) return `<p class="fine" style="color:var(--bad)">${e(p.error)}</p>`;
      if (p.kind === 'body') return `<p class="fine">몸 치수 기준표로 읽었어요 (${p.sizes.map((s) => e(s.label)).join(' · ')}). 옷 실측이 아니라 추정으로 골라요.</p>`;
      const areas = PF.fit.areas(PF.fit.groupOf(item.cat)).filter(([a]) => p.used.includes(a));
      return `<div class="row"><span class="pill ${p.guessed ? 'warn' : 'good'}">${p.kind === 'circ' ? '둘레 표 → 단면으로 바꿈' : '단면 표'}${p.guessed ? ' (짐작)' : ''}</span>${p.derived && p.derived.length ? '<span class="pill warn">안쪽 기장 = 총장 − 밑위</span>' : ''}${p.ignored.length ? `<span class="pill">안 쓴 칸: ${e(p.ignored.slice(0, 6).join(', '))}</span>` : ''}</div>
        <div class="tblwrap"><table class="tbl"><thead><tr><th>사이즈</th>${areas.map(([, def]) => `<th>${e(def.label)}</th>`).join('')}</tr></thead><tbody>${p.sizes.map((s) => `<tr><td>${e(s.label)}</td>${areas.map(([a]) => `<td>${PF.fmt(s.values[a])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="row"><span class="tiny">단면·둘레가 틀렸으면</span><div class="seg">${[['', '자동'], ['flat', '단면'], ['circ', '둘레']].map(([k, l]) => `<button data-act="chart-force" data-v="${k}" aria-pressed="${d.force === k}">${l}</button>`).join('')}</div></div>`;
    };
    const has = (item.sizes && item.sizes.length) || item.bodyChart;
    return `<details class="card" ${has ? '' : 'open'}><summary>${has ? '사이즈표 다시 붙여넣기' : '사이즈표 붙여넣기'}</summary><div class="stack">
      ${item.chartText ? `<p class="tiny">지금 표 출처: ${item.srcKind === 'feed' ? '몰 상세에서 읽은 표' : '핀핏 담기로 읽은 표'} · 쇼핑몰 표기(옷 실측 아님일 수 있음)</p>` : ''}
      <textarea data-chart="1" rows="5" placeholder="사이즈  총장  어깨너비  가슴단면  소매길이&#10;M  72  45  55  61&#10;L  74  47  57.5  62">${e(d.text)}</textarea>
      <div data-live="chartp"></div><button class="btn" style="align-self:flex-start" data-act="chart-save">이 표로 견주기</button></div></details>`;
  }
  function candEdit(c) {
    const group = PF.fit.groupOf(c.cat);
    const areas = PF.fit.areas(group);
    return `<details class="card"><summary>상품 정보 · 표 숫자 고치기</summary><div class="stack">
        <div class="grid2"><label class="field"><span>이름</span><input type="text" data-c="name" value="${e(c.name)}" maxlength="120"></label>
        <label class="field"><span>종류 ${c.catGuessed ? '<span class="pill warn">이름으로 짐작</span>' : ''}</span><select data-c="cat">${catOptions(c.cat)}</select></label>
        <label class="field"><span>브랜드</span><input type="text" data-c="brand" value="${e(c.brand || '')}" maxlength="40"></label>
        <label class="field"><span>가격 (원)</span><input type="number" inputmode="numeric" data-c="price" value="${PF.num(c.price) || ''}"></label>
        <label class="field"><span>쇼핑몰</span><input type="text" data-c="shop" value="${e(c.shop || '')}" maxlength="40"></label>
        <label class="field"><span>링크</span><input type="url" data-c="url" value="${e(c.url || '')}"></label></div>
        ${c.sizes.length ? `<p class="fine">숫자는 <b>단면</b>(펴서 잰 폭)이에요.</p>
        <div class="tblwrap"><table class="tbl"><thead><tr><th>사이즈</th>${areas.map(([, d]) => `<th>${e(d.label)}</th>`).join('')}<th></th></tr></thead><tbody>
        ${c.sizes.map((s, i) => `<tr><td><input type="text" data-cl="${i}" value="${e(s.label)}" style="width:72px" maxlength="12" aria-label="사이즈 이름"></td>${areas.map(([a, d]) => `<td><input type="number" step="0.5" inputmode="decimal" data-cs="${i}.${a}" value="${s.values[a] != null ? PF.fmt(s.values[a]) : ''}" style="width:80px;text-align:right" aria-label="${e(s.label)} ${e(d.label)}"></td>`).join('')}<td><button class="btn sm ghost" data-act="cs-del" data-i="${i}" aria-label="${e(s.label)} 줄 지우기">✕</button></td></tr>`).join('')}
        </tbody></table></div>` : ''}<button class="btn sm ghost" style="align-self:flex-start" data-act="cs-add">＋ 사이즈 줄</button>
        <label class="field"><span>메모 (나만 봄)</span><textarea data-c="note" maxlength="500">${e(c.note || '')}</textarea></label>
        <div class="row">${c.status === 'open' ? '<button class="btn sm ghost" data-act="cand-drop">담은 목록에서 빼기</button>' : '<button class="btn sm ghost" data-act="cand-reopen">다시 담기</button>'}<button class="btn sm danger" data-act="cand-del">지우기</button></div></div></details>`;
  }
  function viewNewCand() {
    const d = (mem.newCand = mem.newCand || { name: '', shop: '', url: '', cat: 'shirt', chart: '', force: '', parsed: null });
    ctx.nc = d;
    LIVE.ncparse = () => {
      if (!d.chart.trim()) return '<p class="tiny">표를 붙여 넣으면 여기서 바로 읽어 보여 줘요.</p>';
      const p = PF.fit.parseChart(d.chart, PF.fit.groupOf(d.cat), d.force);
      d.parsed = p.error ? null : p;
      if (p.error) return `<p class="fine" style="color:var(--bad)">${e(p.error)}</p>`;
      if (p.kind === 'body') return `<p class="fine">몸 치수 기준표로 읽었어요 (${p.sizes.map((s) => e(s.label)).join(' · ')}) — 추정으로 골라요.</p>`;
      const areas = PF.fit.areas(PF.fit.groupOf(d.cat)).filter(([a]) => p.used.includes(a));
      return `<div class="row"><span class="pill ${p.guessed ? 'warn' : 'good'}">${p.kind === 'circ' ? '둘레 표 → 단면으로 바꿈' : '단면 표'}${p.guessed ? ' (짐작)' : ''}</span>${p.ignored.length ? `<span class="pill">안 쓴 칸: ${e(p.ignored.join(', '))}</span>` : ''}</div>
        <div class="tblwrap"><table class="tbl"><thead><tr><th>사이즈</th>${areas.map(([, def]) => `<th>${e(def.label)}</th>`).join('')}</tr></thead><tbody>${p.sizes.map((s) => `<tr><td>${e(s.label)}</td>${areas.map(([a]) => `<td>${PF.fmt(s.values[a])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="row"><span class="tiny">단면·둘레가 틀렸으면</span><div class="seg">${[['', '자동'], ['flat', '단면'], ['circ', '둘레']].map(([k, l]) => `<button data-act="nc-force" data-v="${k}" aria-pressed="${d.force === k}">${l}</button>`).join('')}</div></div>`;
    };
    return `${backLink('#home', '홈')}<div><h1>사이즈표로 직접 넣기</h1><p class="fine">핀핏 담기를 못 쓰는 곳이면 상품 링크와 사이즈표를 붙여 넣어요.</p></div>
      <section class="card"><label class="field"><span>상품 링크</span><input type="url" data-nc="url" value="${e(d.url)}" placeholder="https://쇼핑몰 상품 주소"></label>
        <div class="grid2"><label class="field"><span>이름</span><input type="text" data-nc="name" value="${e(d.name)}" maxlength="120" placeholder="예: 코튼 셔츠"></label>
        <label class="field"><span>종류</span><select data-nc="cat">${catOptions(d.cat)}</select></label></div>
        <label class="field"><span>쇼핑몰</span><input type="text" data-nc="shop" value="${e(d.shop)}" maxlength="40" placeholder="비우면 링크 주소로"></label></section>
      <section class="card"><h2>사이즈표</h2><p class="fine">상품 페이지의 실측 표를 그대로 복사해 붙여 넣어요. 첫 줄은 부위 이름, 다음 줄부터 사이즈별 숫자. 부위가 줄 머리에 있는 표도 읽어요.</p>
        <textarea data-nc="chart" rows="6" placeholder="사이즈  어깨  가슴단면  총장  소매&#10;M  45  55  72  61&#10;L  47  57.5  74  62">${e(d.chart)}</textarea>
        <div data-live="ncparse"></div></section>
      <div class="row"><button class="btn" data-act="nc-save">담기</button><button class="btn ghost" data-act="nc-manual">표 없이 담기</button></div>`;
  }

  /* ════════ 내 스타일 (#style) — 이 기기 안 추천 모델(pf-style). 설정은 고치는 중(mem.sd) → 「저장」해야 S.style 로 ════════ */
  const STYLE_KEYS = ['text', 'styles', 'occ', 'colors', 'fit', 'budget', 'excl'];
  const styleFields = (st) => { const o = {}; for (const k of STYLE_KEYS) o[k] = Array.isArray(st[k]) ? st[k].slice() : st[k]; return o; };
  const styleDirty = () => !!mem.sd && JSON.stringify(styleFields(mem.sd)) !== JSON.stringify(styleFields(S.style));
  const fbKey = (c) => (c.feedId ? 'f:' + c.feedId : 'c:' + c.id);
  /* 내 스타일 핏 — 그 상품 묶음(상의/하의)의 사이즈 계산에만 겹쳐 쓴다. S.me.fitPref(「내 치수」 기본 핏)는 읽기만 한다.
     스타일 화면에서 들어온 상세는 고치는 중인 설정(미리 보기), 그 밖은 저장한 설정. mem.fitDefault 면 끄고 기본 핏으로 */
  let scopeMemo = { k: '', v: null };
  function styleNow(fromStyle) { return fromStyle && mem.sd ? Object.assign({}, S.style, mem.sd) : S.style; }
  function fitCtx(item, fromStyle) {
    const g = PF.fit.groupOf(item.cat);
    const base = PF.fit.basePref(S, g);
    if (!PF.style.ready()) return { state: S, g, base, scope: null, covers: false, on: false, st: null };
    const st = styleNow(fromStyle);
    const k = JSON.stringify(styleFields(st));
    if (scopeMemo.k !== k) scopeMemo = { k, v: PF.style.fitScope(PF.style.profile(st, {})) };
    const scope = scopeMemo.v;
    const covers = !!(scope && scope.groups.includes(g) && scope.fit !== base);
    const on = covers && !mem.fitDefault;
    return { state: on ? PF.fit.withFit(S, g, scope.fit) : S, g, base, scope, covers, on, st, draft: !!fromStyle && styleDirty() };
  }
  /* 의뢰에 넣을 실루엣 한 줄 — 상세에서 계산한 것과 같은 핏(끈 핏은 빼고) */
  const silhOf = (fc) => (fc && fc.st ? PF.style.silhouette(fc.st, { group: fc.g, fitDefault: mem.fitDefault }) : '');
  function fitBanner(fc) {
    if (!fc || !fc.covers) return '';
    const lab = PF.style.data().fits[fc.scope.fit].label, baseL = C.fitPrefs[fc.base], grp = C.groups[fc.g];
    return fc.on
      ? `<div class="banner info"><span class="grow"><b>내 스타일 핏 적용 중 · ${e(grp)} ${e(lab)}</b>${fc.draft ? ' <span class="pill warn">저장 안 한 미리 보기</span>' : ''}<br><span class="tiny">추천 사이즈 · 사이즈별 차이 · 수선 초안을 ${e(lab)} 핏으로 계산했어요. 「내 치수」의 ${e(grp)} 기본 핏(${e(baseL)})은 바뀌지 않아요.</span></span><button class="btn sm ghost" data-act="fit-default">기본 핏으로 계산</button></div>`
      : `<div class="banner"><span class="grow"><b>기본 핏(${e(baseL)})으로 계산 중</b><br><span class="tiny">내 스타일 핏 ${e(lab)}은 이 화면에서 잠시 껐어요.</span></span><button class="btn sm ghost" data-act="fit-style">스타일 핏 다시 적용</button></div>`;
  }
  const shortName = (t) => { const x = String(t || ''); return x.length > 16 ? x.slice(0, 15) + '…' : x; };
  /* 추천 후보 = 담은 상품(열린 것) + 아직 안 담은 실상품 */
  function stylePool() {
    const pool = [];
    const have = new Set();
    for (const c of S.candidates.filter((x) => x.status === 'open')) { pool.push({ key: fbKey(c), item: c, href: '#item/' + c.id, saved: true }); if (c.feedId) have.add(c.feedId); }
    for (const f of FEED.items || []) {
      if (have.has(f.id)) continue;
      const it = feedCand(f.id);
      if (savedOf(it)) continue;
      pool.push({ key: 'f:' + f.id, item: it, href: '#feed/' + encodeURIComponent(f.id), saved: false });
    }
    return pool;
  }
  function styleParts(st, onlyMore) {
    const D = PF.style.data();
    const p = [];
    if (!onlyMore) { for (const s of st.styles) p.push(D.styles[s].label); for (const o of st.occ) p.push(D.occasionMeta[o].label); }
    for (const c of st.colors) p.push(D.lex.colors[c].label);
    if (st.fit) p.push(`${D.fits[st.fit].label} 핏`);
    if (PF.num(st.budget)) p.push(`벌당 ${PF.style.money(PF.num(st.budget))}`);
    for (const x of st.excl) p.push(`${D.excludes[x]} 빼기`);
    return p;
  }
  /* #style 위: 추천이 쓰는 기준(내 치수 · 기본 핏)을 한 줄로 보이고 「내 치수」에서 확인·수정으로 바로 가기 */
  function basisLine() {
    const n = PF.bodyLog.list(S.me).filter((x) => !x.example).length;
    const fits = Object.entries(C.groups).map(([g, l]) => `${l} ${C.fitPrefs[PF.fit.basePref(S, g)]}`).join(' · ');
    return { n, fits, rec: n ? `치수 기록 ${n}건` : '치수 기록 없음' };
  }
  function basisBar() {
    const b = basisLine();
    return `<section class="card quiet basis" aria-label="추천에 쓰는 내 기준"><div class="stack s grow"><span class="eyebrow">추천에 쓰는 내 기준</span><span class="fine">${e(b.rec)} · 기본 핏 ${e(b.fits)}</span></div><div class="row"><a class="btn sm ghost" href="#me">내 치수</a><a class="btn sm ghost" href="#me/fit">기본 핏 확인·수정</a></div></section>`;
  }
  /* #me 위: 추천 기준 요약 + 내 스타일 추천 바로가기. 설정 폼·추천 결과는 #style 에만 둔다 */
  function meBasis() {
    const b = basisLine();
    const has = PF.style.isSet(S.style);
    let st = '아직 저장한 스타일 조건이 없어요';
    if (has) { const p = PF.style.ready() ? styleParts(S.style) : []; st = '저장한 스타일: ' + (p.length ? p.join(' · ') : '글로 정한 조건'); }
    return `<section class="card accent" id="me-basis"><div class="row between nowrap" style="align-items:flex-start"><h2>내 추천 기준</h2><a class="btn sm" href="#style">내 스타일 추천 →</a></div>
      <ul class="reasons"><li>${e(b.rec)}${b.n ? '' : ' — 키·몸무게만 있어도 사이즈를 짐작해요(추정)'}</li><li>기본 핏 ${e(b.fits)}</li><li>${e(st)}</li></ul></section>`;
  }
  function viewStyle() {
    if (!PF.style.ready()) return `<div><h1>내 스타일 추천</h1></div><div class="card"><h2>추천 재료를 못 읽었어요</h2><p class="fine">data/style.json — 인터넷 연결을 보고 새로고침해 주세요.</p></div>`;
    const saved = PF.style.isSet(S.style);
    if (!mem.sd) mem.sd = styleFields(S.style);
    const editing = mem.sEdit != null ? mem.sEdit : !saved;
    LIVE.sres = styleResults;
    return `<div><h1>내 스타일 추천</h1><p class="fine">고르거나 말하듯 쓰면 실상품을 내 치수와 같이 견줘 골라요 — 이 기기 안에서만.</p></div>
      ${basisBar()}
      ${editing ? styleEditor(mem.sd, saved) : styleSaved()}
      <div data-live="sres" class="stack l"></div>`;
  }
  function styleSaved() {
    const parts = styleParts(S.style);
    return `<section class="card quiet" id="style-sum"><div class="row between nowrap" style="align-items:flex-start"><div class="stack s grow"><span class="eyebrow">저장한 내 스타일${S.style.savedAt ? ' · ' + e(PF.day(S.style.savedAt)) : ''}</span>
      <b>${e(parts.join(' · ') || '글로만 정함')}</b>${S.style.text ? `<span class="tiny">「${e(S.style.text)}」</span>` : ''}</div><button class="btn sm ghost" data-act="style-edit">바꾸기</button></div></section>`;
  }
  function styleEditor(sd, saved) {
    const D = PF.style.data();
    const chip = (v, label, on) => `<button class="chip" data-act="style-pick" data-v="${e(v)}" aria-pressed="${!!on}">${e(label)}</button>`;
    LIVE.sread = styleReadBox;
    LIVE.sdsum = () => { const p = styleParts(mem.sd, true); return p.length ? e(p.join(' · ')) : '고른 것 없음'; };
    LIVE.sstat = () => (styleDirty() ? '<span class="pill warn">저장 안 함</span> 아래 결과는 미리 보기' : saved ? '저장됨' : '');
    return `<section class="card accent" id="style-ed">
      <label class="field"><span>원하는 스타일을 말하듯 써 주세요</span><textarea id="style-text" rows="2" maxlength="300" placeholder="예: 출근할 때 깔끔한 네이비 셔츠, 너무 큰 핏은 싫어">${e(sd.text)}</textarea></label>
      <div class="chips exrow" aria-label="예문 넣기"><span class="tiny">예문</span>${D.examples.map((x) => `<button class="chip" data-act="style-ex" data-v="${e(x)}">${e(x)}</button>`).join('')}</div>
      <div data-live="sread"></div>
      <div class="stack s"><span class="eyebrow">스타일 · 여러 개</span><div class="chipwrap">${Object.entries(D.styles).map(([k, x]) => chip('styles:' + k, x.label, sd.styles.includes(k))).join('')}</div></div>
      <div class="stack s"><span class="eyebrow">상황</span><div class="chipwrap">${Object.entries(D.occasionMeta).map(([k, x]) => chip('occ:' + k, x.label, sd.occ.includes(k))).join('')}</div></div>
      <details class="sub"><summary><span>색 · 핏 · 벌당 예산 · 빼기 <span class="tiny" data-live="sdsum"></span></span></summary><div class="stack">
        <div class="stack s"><span class="eyebrow">색 · 여러 개</span><div class="chipwrap">${Object.entries(D.lex.colors).map(([k, x]) => chip('colors:' + k, x.label, sd.colors.includes(k))).join('')}</div></div>
        <div class="stack s"><span class="eyebrow">핏</span><div class="seg" role="group" aria-label="핏">${[['', '상관없음']].concat(Object.entries(D.fits).map(([k, x]) => [k, x.label])).map(([k, l]) => `<button data-act="style-fit" data-v="${k}" aria-pressed="${(sd.fit || '') === k}">${e(l)}</button>`).join('')}</div>
          <p class="tiny">고른 핏은 찾는 품목 쪽(상의 또는 하의, 종류를 안 쓰면 둘 다) 사이즈 계산에 얹어요. 「내 치수」의 기본 핏은 바뀌지 않고, 상세에서 「기본 핏으로 계산」으로 돌릴 수 있어요.</p></div>
        <div class="stack s"><span class="eyebrow">벌당 예산 · 넘는 상품은 뺌</span><div class="seg" role="group" aria-label="벌당 예산">${[[0, '상관없음']].concat(D.budgets.map((n) => [n, PF.style.money(n)])).map(([n, l]) => `<button data-act="style-budget" data-v="${n}" aria-pressed="${(PF.num(sd.budget) || 0) === n}">${e(l)}</button>`).join('')}</div>
          <label class="field"><span>직접 (한 벌 최대 · 원)</span><input type="number" inputmode="numeric" min="0" step="1000" id="style-budget" value="${PF.num(sd.budget) || ''}" placeholder="예: 70000"></label></div>
        <div class="stack s"><span class="eyebrow">빼기 · 고른 것은 추천에서 뺌</span><div class="chipwrap">${Object.entries(D.excludes).map(([k, l]) => chip('excl:' + k, l, sd.excl.includes(k))).join('')}</div></div>
      </div></details>
      <div class="row"><button class="btn" data-act="style-save">저장</button><button class="btn ghost" data-act="style-reset">초기화</button>${saved ? '<button class="btn ghost" data-act="style-fold">접기</button>' : ''}<span class="tiny" data-live="sstat"></span></div>
    </section>`;
  }
  /* 글에서 읽은 것 — 모델(스타일·상황)과 낱말 규칙(색·종류·핏·예산·빼기)을 칩과 따로 보인다. 칩을 대신 눌러 주지 않는다 */
  function styleReadBox() {
    const t = (mem.sd.text || '').trim();
    if (!t) return '';
    const D = PF.style.data();
    const r = PF.style.read(t);
    const fitL = (f) => (f === 'over' ? '오버' : D.fits[f] ? D.fits[f].label : f);
    const tags = [];
    if (r.style) tags.push(`<span class="pill ink">스타일 ${e(D.styles[r.style.label].label)} ${Math.round(r.style.p * 100)}%</span>`);
    if (r.occ) tags.push(`<span class="pill ink">상황 ${e(D.occasionMeta[r.occ.label].label)}</span>`);
    for (const c of r.colors) tags.push(`<span class="pill">색 ${e(D.lex.colors[c].label)}</span>`);
    if (r.cat) tags.push(`<span class="pill">종류 ${e(PF.fit.catLabel(r.cat))}</span>`);
    if (r.fit) tags.push(`<span class="pill">핏 ${e(fitL(r.fit))}</span>`);
    if (r.budget) tags.push(`<span class="pill">벌당 ${e(PF.style.money(r.budget))}</span>`);
    for (const f of r.fitOff) tags.push(`<span class="pill bad">빼기 ${f === 'over' ? '큰 핏' : '붙는 핏'}</span>`);
    for (const c of r.colorsOff) tags.push(`<span class="pill bad">빼기 ${e(D.lex.colors[c].label)}</span>`);
    if (r.catOff) tags.push(`<span class="pill bad">빼기 ${e(PF.fit.catLabel(r.catOff))}</span>`);
    if (r.patsOff.length) tags.push('<span class="pill bad">빼기 무늬</span>');
    if (r.avoid) tags.push(`<span class="pill bad">덜 보기 ${e(D.styles[r.avoid.label].label)}</span>`);
    const wins = PF.style.profile(mem.sd, {}).chipWins;
    return `<div class="sinfer"><span class="eyebrow">글에서 읽은 것 <span class="tiny">· 칩과 따로, 추천에 같이 써요</span></span><div class="row">${tags.join('') || '<span class="tiny">읽은 낱말이 없어요 — 칩으로 골라 주세요</span>'}</div>
      ${wins.length ? `<p class="tiny"><b>칩 우선</b> — ${e(wins.join(' · '))}</p>` : ''}
      ${r.style ? `<p class="tiny">가장 가까운 예문: 「${e(r.style.near[0].t)}」${r.style.near[1] ? ` · 「${e(r.style.near[1].t)}」` : ''}</p>` : ''}</div>`;
  }
  /* 추천 방식 — 화면엔 쉬운 한 줄, 자세한 건 접어 둔다 */
  const modelNote = () => { const a = PF.style.about(); return `<details class="mnote"><summary>이 기기 안에서 직접 쓴 예문과 견줘 골라요 · 생성 AI 아님</summary><p class="tiny">예문 ${a.n}개 가운데 내 글과 가장 닮은 ${a.k}개를 보고 스타일을 짐작해요. 예문을 하나씩 가리고 맞혀 보면 ${Math.round(a.acc.prefs * 100)}%를 맞혀요. 좋아요·관심없음은 순위만 옮기고, 예문에 없는 말이나 사진 속 모양은 몰라요.</p></details>`; };
  /* 이/가: 마지막 한글 글자에 받침이 있으면 「이」 */
  const iga = (t) => { const c = String(t || '').trim().slice(-1).charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '이' : '가'; };
  const fitLine = (R) => {
    const sc = PF.style.fitScope(R.p);
    if (!sc) return '';
    const groups = sc.groups.filter((g) => sc.fit !== PF.fit.basePref(S, g));
    if (!groups.length) return '';
    const what = groups.map((g) => C.groups[g]).join('·');
    const base = groups.map((g) => `${C.groups[g]} ${C.fitPrefs[PF.fit.basePref(S, g)]}`).join(' · ');
    return mem.fitDefault
      ? `<div class="banner"><span class="grow">기본 핏(${e(base)})으로 계산 중 — 스타일 핏 ${e(sc.label)}은 잠시 끔</span><button class="btn sm ghost" data-act="fit-style">스타일 핏 다시 적용</button></div>`
      : `<div class="banner info"><span class="grow"><b>${e(what)} 사이즈를 ${e(sc.label)} 핏으로 계산 중</b><br><span class="tiny">${sc.cat ? `찾는 ${e(PF.fit.catLabel(sc.cat))} 쪽에만 · ` : ''}「내 치수」 기본(${e(base)})은 그대로예요</span></span><button class="btn sm ghost" data-act="fit-default">기본 핏으로 계산</button></div>`;
  };
  function styleResults() {
    const R = PF.style.rank(S, Object.assign({}, mem.sd, { fb: S.style.fb }), stylePool(), { fitDefault: mem.fitDefault });
    if (!R.p.has) return `<div class="card empty"><p>스타일 칩을 누르거나 한 줄로 써 주면 여기에 추천이 떠요.</p><p class="tiny">아무것도 고르지 않으면 추천하지 않아요.</p></div>${modelNote()}`;
    const both = R.list.filter((x) => x.both).length;
    const counts = [R.near.length ? `가까운 대안 ${R.near.length}` : '', R.out.length ? `조건으로 뺀 ${R.out.length}` : '', R.held.length ? `체형 보류 ${R.held.length}` : '', R.passed.length ? `관심없음 ${R.passed.length}` : ''].filter(Boolean).join(' · ');
    const title = R.p.taste ? '맞는 상품' : '조건 안 상품';
    let h = `<div class="stack s"><div class="row between"><h2>${title} <span class="tiny">${R.list.length}개${both ? ` · 체형·취향 둘 다 ${both}개 먼저` : ''}</span></h2>${counts ? `<span class="tiny">${counts}</span>` : ''}</div>${modelNote()}${fitLine(R)}
      ${R.p.taste ? '' : '<p class="tiny">취향(스타일·색·종류·핏)을 고르지 않아 「체형·취향 둘 다」는 표시하지 않아요.</p>'}
      ${PF.fit.body(S.me, 'height') ? '' : '<a class="banner warn slim" href="#me" style="text-decoration:none"><span class="grow">내 치수가 없어 체형은 못 견줬어요 — 키·몸무게만 넣어도 사이즈를 짐작해요(추정)</span><span class="chev" aria-hidden="true">›</span></a>'}</div>`;
    const fav = favIds();
    const ms = shown().filter((m) => m.search).sort((a, b) => (fav.includes(b.id) ? 1 : 0) - (fav.includes(a.id) ? 1 : 0)).slice(0, 3);
    const searchCard = () => (R.search.length ? `<section class="card quiet"><h2>몰에서 더 찾기</h2>${R.search.map((x) => `<div class="stack s"><span class="tiny">${e(x.part)} · 검색어 「${e(x.q)}」</span><div class="row">${ms.map((m) => `<a class="btn sm ghost" href="${e(m.search.replace('{q}', encodeURIComponent(x.q)))}" target="_blank" rel="noopener noreferrer">${e(m.name)}</a>`).join('')}</div></div>`).join('')}
        <p class="tiny">검색어는 고른 낱말(색·핏·종류)로만 만들어요. 내가 쓴 글·치수는 몰로 보내지 않아요.</p></section>` : '');
    const noExact = R.explicit && !R.list.length;
    if (noExact) {
      const want = [R.p.colors.map((c) => PF.style.data().lex.colors[c].label).join('·'), R.p.fit ? PF.style.data().fits[R.p.fit].label : '', R.p.cat ? PF.fit.catLabel(R.p.cat) : ''].filter(Boolean).join(' ');
      const why = [R.held.some((x) => x.exact) ? `조건은 맞지만 체형 보류 ${R.held.filter((x) => x.exact).length}개` : '', R.near.length ? `가까운 대안 ${R.near.length}개는 아래에 따로` : ''].filter(Boolean).join(' · ');
      h += `<div class="card accent"><h2>정확한 조건에 맞는 상품이 없어요</h2><p class="fine">「${e(want)}」${R.p.budget ? ` · 벌당 ${e(PF.style.money(R.p.budget))}` : ''}에 모두 맞는 상품이 지금 목록에 없어요${why ? ` — ${e(why)}` : ''}. 몰에서 먼저 찾아 「핀핏 담기」로 넘기면 여기서 같이 견줘요.</p></div>${searchCard()}`;
    }
    if (R.combos.pairs.length) {
      const exactC = R.combos.pairs.some((c) => c.exact);
      h += `<section class="sec"><h2>${exactC ? '조합 추천' : '대안 조합'} <span class="tiny">${R.p.cat ? `${e(PF.fit.catLabel(R.p.cat))}${iga(PF.fit.catLabel(R.p.cat))} 든 상의 + 하의` : '상의 + 하의'}${exactC ? '' : ' · 정확히 일치 아님'}</span></h2><div class="combos">${R.combos.pairs.map((c) => {
        const ph = (x) => `<a class="cph" href="${x.e.href}" data-from="style" aria-label="${e(x.e.item.name)} 상세">${imgSrc(x.e.item.img) ? `<img src="${e(imgSrc(x.e.item.img))}" alt="" loading="lazy" referrerpolicy="no-referrer" data-fallback="1">` : PF.preview(x.e.item.cat, {}, [], { label: PF.fit.catLabel(x.e.item.cat) })}</a>`;
        return `<article class="combo"><div class="combo-ph">${ph(c.top)}${ph(c.bottom)}</div><div class="stack s"><b class="combo-t">${e(shortName(c.top.e.item.name))} + ${e(shortName(c.bottom.e.item.name))}</b><ul class="reasons sm">${c.why.map((w, i) => `<li class="${!c.exact && i === 0 ? 'warn' : ''}">${e(w)}</li>`).join('')}</ul></div></article>`;
      }).join('')}</div></section>`;
    } else if (R.combos.need) {
      h += `<p class="tiny">조합 없음 — 추천할 ${e(PF.fit.catLabel(R.combos.need))}${iga(PF.fit.catLabel(R.combos.need))} 없어 다른 옷끼리 묶지 않았어요.</p>`;
    } else if (R.list.length || R.near.length) {
      h += `<p class="tiny">조합 없음 — ${R.combos.tops ? '' : '조건에 맞는 상의가 없고 '}${R.combos.bottoms ? '' : '조건에 맞는 하의가 없어요. '}아래 「몰에서 더 찾기」로 채워 보세요.</p>`;
    }
    if (R.list.length) {
      const shownL = mem.sMore ? R.list : R.list.slice(0, 8);
      h += `<section class="sec"><h2>${title}</h2><div class="slist">${shownL.map(srec).join('')}</div>${R.list.length > shownL.length ? `<button class="btn ghost block" data-act="style-more">${R.list.length - shownL.length}개 더 보기</button>` : ''}
        <p class="tiny">좋아요·관심없음은 이 기기에서 순위만 바꿔요(담기 ♥와 따로). 누른 것은 다시 누르거나 「되돌리기」로 취소해요.</p></section>`;
    } else if (!noExact) {
      const why = {};
      for (const x of R.out) { const k = x.why.replace(/\s*\(.*\)$/, ''); why[k] = (why[k] || 0) + 1; }
      h += `<div class="card"><h2>조건에 맞는 상품이 아직 없어요</h2><p class="fine">${e(Object.entries(why).map(([k, n]) => `${k} ${n}개`).concat(R.held.length ? [`체형 보류 ${R.held.length}개`] : []).join(' · ') || '실상품 목록에 맞는 게 없어요')}.</p><p class="tiny">빼기·예산을 풀거나, 아래 몰 검색으로 찾아 「핀핏 담기」로 넘기면 여기서 같이 견줘요.</p></div>`;
    }
    if (R.near.length) {
      const shownN = mem.nMore ? R.near : R.near.slice(0, 6);
      h += `<section class="sec"><h2>가까운 대안 <span class="tiny">정확히 일치 아님 · 다른 점을 표시</span></h2><div class="slist">${shownN.map(srec).join('')}</div>${R.near.length > shownN.length ? `<button class="btn ghost block" data-act="near-more">${R.near.length - shownN.length}개 더 보기</button>` : ''}</section>`;
    }
    if (!noExact) h += searchCard();
    const row = (x, note, tail) => `<div class="item">${thumbOf(x.e.item)}<span class="grow"><a class="srow-t" href="${x.e.href}" data-from="style"><b>${e(x.e.item.name)}</b></a><span class="tiny">${e(note)}</span></span>${tail || ''}</div>`;
    const missTxt = (x) => (x.miss && x.miss.length ? x.miss.map((m) => m.text).join(' · ') + ' · ' : '');
    if (R.held.length) {
      const taste = (x) => { const w = x.why.find((y) => ['style', 'color', 'cat', 'fit', 'like'].includes(y.k)); return w ? w.text + ' · ' : ''; };
      h += `<details class="card"${R.list.length + R.near.length < 3 && R.held.some((x) => x.tier !== 'other') ? ' open' : ''}><summary>체형 보류 ${R.held.length}개 <span class="tiny">&nbsp;조건 순 · 추천 아님</span></summary><div class="list">${R.held.map((x) => row(x, (x.exact ? '조건 일치 · ' : missTxt(x)) + taste(x) + x.hold)).join('')}</div><p class="tiny">내 기준으로는 모든 사이즈가 수선 범위를 넘어 추천하지 않아요. 크롭·오버핏처럼 일부러 만든 실루엣이면 일반 핏 기준 판정과 다를 수 있으니, 상세의 사이즈별 차이를 보고 실측·상담 뒤에 정하세요.</p></details>`;
    }
    if (R.other.length) h += `<details class="card"><summary>조건과 다른 상품 ${R.other.length}개 <span class="tiny">&nbsp;추천 아님</span></summary><div class="list">${R.other.map((x) => row(x, missTxt(x).replace(/ · $/, ''))).join('')}</div></details>`;
    if (R.out.length) h += `<details class="card"><summary>조건으로 뺀 상품 ${R.out.length}개</summary><div class="list">${R.out.map((x) => row(x, x.why)).join('')}</div></details>`;
    if (R.passed.length) h += `<details class="card"><summary>관심없음 ${R.passed.length}개</summary><div class="list">${R.passed.map((x) => row(x, '관심없음으로 뺌', `<button class="btn sm ghost" data-act="style-undo" data-k="${e(x.e.key)}">되돌리기</button>`)).join('')}</div><button class="btn sm ghost" style="align-self:flex-start" data-act="style-fb-clear">좋아요·관심없음 기록 모두 지우기</button></details>`;
    return h;
  }
  function srec(x) {
    const it = x.e.item;
    const D = PF.style.data();
    const liked = S.style.fb[x.e.key] === 'like';
    const taste = x.why.filter((w) => !['body', 'budget'].includes(w.k)).slice(0, 2);
    const body = x.why.find((w) => w.k === 'body');
    const img = imgSrc(it.img);
    /* 배지: 「체형·취향 둘 다」 > 「조건 일치」(명시한 조건이 모두 맞음) · 아니면 다른 점(색 확인 필요 · 예산 확인 필요 …) */
    const badge = x.both ? '<span class="pill ink">체형·취향 둘 다</span>' : x.exact && (x.crit || []).length ? `<span class="pill ink">${x.crit.every((c) => c.k === 'budget') ? '예산 안' : '조건 일치'}</span>` : '';
    const miss = (x.miss || []).map((m) => `<span class="pill ${m.s === 'no' ? 'bad' : 'warn'}">${e(m.text)}</span>`).join('');
    return `<article class="srec"><a class="srec-img" href="${x.e.href}" data-from="style" aria-label="${e(it.name)} 상세">${img ? `<img src="${e(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-fallback="1">` : PF.preview(it.cat, (it.sizes && it.sizes[0] || {}).values || {}, [], { label: PF.fit.catLabel(it.cat) })}</a><div class="srec-b">
      <a class="srec-t" href="${x.e.href}" data-from="style"><span class="brand-n">${e(it.brand || it.shop || '')}</span><span class="name">${e(it.name)}</span></a>
      <div class="row">${it.price ? `<span class="price">${won(it.price)}</span>` : ''}<span class="pill ${x.body.cls}">${e(x.body.txt)}</span>${x.body.est ? '<span class="pill warn">추정</span>' : ''}${badge}${miss}${x.e.saved ? '<span class="pill">담은 상품</span>' : ''}${x.f.intent.length ? `<span class="pill">${e(x.f.intent.map((k) => D.intents[k].label).join('·'))}</span>` : ''}${exPill(it)}</div>
      <ul class="reasons sm">${taste.concat(body ? [body] : []).map((w) => `<li class="${w.tone}">${e(w.text)}</li>`).join('')}</ul>
      <div class="row sact"><button class="btn sm ghost" data-act="style-like" data-k="${e(x.e.key)}" aria-pressed="${liked}">${liked ? '♥ 좋아요 취소' : '좋아요'}</button><button class="btn sm ghost" data-act="style-pass" data-k="${e(x.e.key)}">관심없음</button></div></div></article>`;
  }

  /* ════════ 가져오기 (핀핏 담기 · 붙여넣기) ════════ */
  function takeImport(b64) {
    NAV.replaceHash(location.pathname + location.search + '#home');
    render();
    let pack;
    try { pack = PF.imp.decode(b64); } catch (err) { sheet(`<header><h2>가져오지 못했어요</h2><button class="iconbtn" data-act="sheet-close" aria-label="닫기">✕</button></header><p class="fine">${e(err.message)}</p><p class="tiny">몰 화면에서 「핀핏 담기」를 다시 누르거나, 상품 링크를 복사해 홈에 붙여 넣어 주세요.</p>`); return; }
    if (!pack.items.length) { toast('넘어온 상품이 없어요'); return; }
    importSheet(pack.items, pack.from);
  }
  function importSheet(items, from) {
    mem.imp = items.map((it0) => {
      const it = PF.imp.enrich(it0, FEED.items);
      const c = PF.imp.toCandidate(it, malls(), { cat: it.cat, srcKind: it.k });
      return { c, on: true, dup: !!PF.imp.findSame(S.candidates, c.url) };
    });
    const rowsHtml = mem.imp.map((x, i) => {
      const c = x.c;
      const chart = c.sizes.length ? `<span class="pill good">사이즈표 ${e(c.sizes.map((s) => s.label).join('·').slice(0, 24))}</span>` : c.bodyChart ? '<span class="pill">몸 기준표 · 추정</span>' : '<span class="pill">사이즈표 없음</span>';
      return `<div class="item"><label class="check" style="align-items:center"><input type="checkbox" data-imp="${i}" checked aria-label="${e(c.name)} 담기"></label>${thumbOf(c)}<span class="grow"><b style="font-size:14px">${e(c.name)}</b><span class="row">${c.price ? `<span class="price" style="font-size:14px">${won(c.price)}</span>` : ''}<span class="tiny">${e(c.shop || '')}</span>${chart}${x.dup ? '<span class="pill warn">이미 담음 · 새 정보로 갱신</span>' : ''}</span>
        <select data-impcat="${i}" aria-label="종류" style="min-height:44px;width:auto">${catOptions(c.cat)}</select></span></div>`;
    }).join('');
    sheet(`<header><h2>${items.length}개 상품이 넘어왔어요</h2><button class="iconbtn" data-act="sheet-close" aria-label="닫기">✕</button></header>
      <p class="tiny">${from ? e(from) + '에서 ' : ''}넘어온 건 이름·링크·사진 주소·가격·보이는 사이즈표뿐이에요. 종류(셔츠·바지…)가 틀렸으면 고쳐 주세요.</p>
      <div class="list">${rowsHtml}</div>
      <button class="btn block" data-act="imp-save">고른 상품 담기</button>`);
  }
  function saveImported() {
    const pick = (mem.imp || []).filter((x) => x.on);
    let last = null, added = 0, updated = 0;
    for (const x of pick) {
      const same = PF.imp.findSame(S.candidates, x.c.url);
      if (same) {
        for (const k of ['name', 'brand', 'img', 'price', 'shop', 'mallId']) if (x.c[k]) same[k] = x.c[k];
        if (x.c.sizes.length || x.c.bodyChart) Object.assign(same, { sizes: x.c.sizes, bodyChart: x.c.bodyChart, chartKind: x.c.chartKind, chartText: x.c.chartText, derived: x.c.derived, cat: x.c.cat });
        same.status = 'open'; last = same; updated++;
      } else { S.candidates.unshift(x.c); last = x.c; added++; }
    }
    mem.imp = null;
    closeSheet();
    if (!last) { toast('고른 상품이 없어요'); return; }
    commit();
    toast(`${added ? added + '개 담음' : ''}${added && updated ? ' · ' : ''}${updated ? updated + '개 갱신' : ''}`);
    location.hash = pick.length === 1 ? '#item/' + last.id : '#home';
    if (pick.length > 1) render();
  }
  function saveFeed(item) {
    const have = savedOf(item);
    if (have) return have;
    const c = JSON.parse(JSON.stringify(item));
    c.id = PF.uid(10);
    c.importedAt = PF.now();
    S.candidates.unshift(c);
    return c;
  }

  /* ════════ 쇼핑몰 ════════ */
  function viewMalls() {
    const fav = favIds();
    const bm = PF.bookmarklet(BASE);
    LIVE.malllist = () => {
      const q = mem.q.trim();
      return shown().map((m, i, arr) => {
        const search = m.search && q ? m.search.replace('{q}', encodeURIComponent(q)) : '';
        return `<div class="item"><span class="grow"><span class="row"><b style="font-size:16px">${e(m.name)}</b>${m.list ? '<span class="pill">목록에서 여러 개</span>' : '<span class="pill">상세에서 한 벌씩</span>'}${m.custom ? '<span class="pill ex">직접 넣음</span>' : ''}</span><span class="tiny">${e(m.about || PF.host(m.home))}</span>
          <span class="row"><a class="btn sm ghost" href="${e(m.home)}" target="_blank" rel="noopener noreferrer">홈·추천</a>${search ? `<a class="btn sm" href="${e(search)}" target="_blank" rel="noopener noreferrer">「${e(q.slice(0, 12))}」 검색</a>` : ''}${m.like ? `<a class="btn sm ghost" href="${e(m.like)}" target="_blank" rel="noopener noreferrer">좋아요 목록</a>` : ''}</span></span>
          <span class="stack s" style="gap:4px"><button class="iconbtn" data-act="mall-fav" data-id="${e(m.id)}" aria-pressed="${fav.includes(m.id)}" aria-label="${e(m.name)} 즐겨찾기">${fav.includes(m.id) ? '★' : '☆'}</button>
          <button class="iconbtn" data-act="mall-up" data-id="${e(m.id)}" aria-label="${e(m.name)} 위로" ${i ? '' : 'disabled'}>↑</button>
          <button class="iconbtn" data-act="mall-hide" data-id="${e(m.id)}" aria-label="${e(m.name)} 숨기기">숨김</button></span></div>`;
      }).join('');
    };
    const hidden = malls().filter((m) => (S.malls.hidden || []).includes(m.id));
    return `${backPrev('#home', '홈')}<div><h1>쇼핑몰</h1><p class="fine">몰은 이 브라우저 새 탭에서 열려요. <b>로그인은 그 몰에서 직접</b> 해요 — 로그인한 상태의 추천·좋아요 목록이 그대로 보이고, 핀핏은 로그인 여부나 계정 정보를 알지도 받지도 않아요.</p></div>
      <section class="card quiet"><h2>핀핏 쓰는 순서</h2><div class="steps-mini"><span><b>1 고르기</b>몰에서 로그인한 채 추천·상세</span><span><b>2 담기</b>사진·가격·사이즈표가 넘어와요</span><span><b>3 맞추기</b>내 치수로 사이즈·수선 판단</span><span><b>4 맡기기</b>수선사에게 링크·QR</span></div></section>
      <section class="card accent"><h2>핀핏 담기 — 보던 상품을 한 번에 넘기기</h2>
        <p class="fine">몰의 <b>추천 목록·검색 결과·상품 상세</b>에서 누르면, 그 화면에 보이는 상품의 <b>이름·링크·사진·가격·펼쳐 둔 사이즈표</b>만 읽어 핀핏 새 탭으로 넘겨요. 목록에선 여러 개를 골라 한 번에. 로그인 정보·쿠키·주문 내역은 읽지 않아요.</p>
        <div class="stack s"><b>PC (크롬·엣지·사파리)</b><p class="tiny">즐겨찾기 막대를 켜고(⌘⇧B · Ctrl+Shift+B) 아래 검은 단추를 막대로 끌어다 놓으세요.</p>
          <div class="row"><a class="bm" href="${e(bm)}" data-act="bm-click" draggable="true">＋ 핀핏 담기</a><a class="btn sm ghost" href="${e(PF.bookmarklet(BASE, 'pick'))}" data-act="bm-click" draggable="true">상세에서도 고르기 창</a></div></div>
        <div class="stack s"><b>폰 (사파리·크롬)</b><p class="tiny">① 아래 「코드 복사」 → ② 아무 페이지나 북마크 추가 → ③ 북마크 편집에서 이름 「핀핏 담기」, 주소를 지우고 붙여넣기 → ④ 몰 상품 화면에서 주소창에 「핀핏 담기」를 쳐서 북마크를 누르기(크롬) 또는 북마크 목록에서 누르기(사파리).</p>
          <div class="row"><button class="btn sm" data-act="bm-copy">코드 복사</button><a class="btn sm ghost" href="#home">링크 붙여넣기로 대신</a></div>
          <p class="tiny">몰 앱(무신사·29CM 앱 등) 안에서는 북마크가 안 돼요 — 앱의 공유 → 링크 복사 → 핀핏 홈에 붙여넣기. 링크만으로는 사진·사이즈표를 못 읽으니, 상세를 브라우저로 열어 핀핏 담기를 쓰면 더 정확해요.</p></div></section>
      <section class="card"><label class="field"><span>모든 몰에서 찾기</span><input type="search" id="mall-q" value="${e(mem.q)}" placeholder="예: 옥스포드 셔츠" enterkeyhint="search"></label><p class="tiny">찾을 말을 넣으면 몰마다 검색 단추가 생겨요.</p></section>
      <section class="card"><div class="row between"><h2>내 몰 <span class="tiny">${shown().length}곳</span></h2></div><div class="list" data-live="malllist"></div></section>
      ${hidden.length ? `<details class="card"><summary>숨긴 몰 ${hidden.length}곳</summary><div class="row">${hidden.map((m) => `<button class="chip" data-act="mall-unhide" data-id="${e(m.id)}">${e(m.name)} 다시 보기</button>`).join('')}</div></details>` : ''}
      <details class="card"><summary>몰 직접 넣기</summary><div class="stack">
        <div class="grid2"><label class="field"><span>이름</span><input type="text" id="cm-name" maxlength="20" placeholder="예: 무신사 부티크"></label>
        <label class="field"><span>첫 화면 주소</span><input type="url" id="cm-home" placeholder="https://"></label></div>
        <label class="field"><span>검색 주소 (선택 · 찾을 말 자리에 {q})</span><input type="url" id="cm-search" placeholder="https://몰주소/search?keyword={q}"></label>
        <button class="btn sm" style="align-self:flex-start" data-act="mall-add">넣기</button>
        ${(S.malls.custom || []).length ? `<div class="row">${S.malls.custom.map((m) => `<button class="chip" data-act="mall-del" data-id="${e(m.id)}">${e(m.name)} 지우기</button>`).join('')}</div>` : ''}</div></details>
      <p class="tiny">주소는 ${e(PF.day(MALLS.checkedAt))}에 확인했어요. 몰이 주소를 바꾸면 안 열릴 수 있어요 — 그때는 「몰 직접 넣기」로 고쳐 주세요.</p>`;
  }

  /* ════════ 내 치수 ════════ */
  const BS = { recent: 'good', past: '', est: 'warn' };
  function viewMe() {
    const BL = PF.bodyLog;
    LIVE.bnow = () => C.bodyGroups.map((g) => `<div class="stack s"><b>${e(g.label)}</b><div class="bnow">${g.keys.map((k) => {
      const d = C.body[k];
      if (d.ref) { const x = BL.list(S.me).find((en) => en.values && PF.num(en.values[k]) != null); return `<div class="bcell ${x ? '' : 'none'}"><span class="lab">${e(d.label)}</span><b>${x ? PF.fmt(x.values[k]) : '—'}<small> cm</small></b><span class="row"><span class="pill">참고만</span>${x ? `<span class="tiny">${e(x.date)}</span>` : ''}</span></div>`; }
      const b = PF.fit.body(S.me, k);
      const unit = d.unit || 'cm';
      return `<div class="bcell ${b ? '' : 'none'}"><span class="lab">${e(d.label)}</span><b>${b ? PF.fmt(b.v) : '—'}<small> ${unit}</small></b><span class="row">${b ? srcPill(b.src) : '<span class="tiny">없음</span>'}${b && b.at ? `<span class="tiny">${e(b.at)}</span>` : ''}</span></div>`;
    }).join('')}</div></div>`).join('');
    LIVE.blog = () => {
      const list = BL.list(S.me);
      if (!list.length) return '<p class="tiny">아직 기록이 없어요. 위 「오늘 잰 값」이나 아래 「한꺼번에 넣기」로 넣어요.</p>';
      return list.map((en) => { const st = BL.status(en); const m = C.bodyMethods[BL.methodOf(en.method)]; return `<div class="logrow"><div class="stack s"><span class="row"><b>${e(en.date)}</b><span class="pill ${BS[st]}">${e(BL.statusLabel[st])}</span><span class="tiny">${e(m.label)}${en.source ? ' · ' + e(en.source) : ''}</span></span>
        <span class="vals">${Object.entries(en.values).map(([k, v]) => `${e((C.body[k] || {}).label || k)} ${PF.fmt(v)}`).join(' · ')}</span>${en.note ? `<span class="tiny">${e(en.note)}</span>` : ''}</div>
        <span class="stack s" style="gap:4px"><button class="btn sm ghost" data-act="log-edit" data-id="${e(en.id)}">고치기</button></span></div>`; }).join('');
    };
    const sex = S.me.sex || 'x';
    const quick = Object.entries(C.body).filter(([, d]) => !d.ref).map(([k, d]) => {
      const today = (S.me.bodyLog || []).find((x) => x.date === BL.today() && x.method === 'tape' && x.quick);
      const v = today && today.values[k];
      return `<div class="mrow"><label class="lab" for="b-${k}"><b>${e(d.label)}</b><small>${e(d.how)}${d.note ? ' · ' + e(d.note) : ''}</small></label>
        <input id="b-${k}" type="number" inputmode="decimal" step="0.5" min="0" data-body="${k}" value="${v != null ? PF.fmt(v) : ''}" aria-label="${e(d.label)} ${d.unit || 'cm'}"><span class="src tiny">${e(d.unit || 'cm')}</span></div>`;
    }).join('');
    return `<div><h1>내 치수</h1><p class="fine">날짜·방식이 붙은 기록을 모아, 옷 계산에는 <b>1년 안 줄자·수선사 실측</b>을 먼저 써요. 오래된 기록·인바디는 「과거」「추정」으로만 쓰고 재단 실측으로 보내지 않아요.</p></div>
      ${meBasis()}
      ${PF.store.hasExample(S) ? exBanner() : ''}
      ${BL.list(S.me).filter((x) => !x.example).length ? '' : importCard()}
      <section class="card"><div class="row between"><h2>옷 계산에 쓰는 값</h2><div class="seg" role="group" aria-label="짐작 기준">${[['m', '남성 체형'], ['f', '여성 체형'], ['x', '안 정함']].map(([k, l]) => `<button data-act="sex" data-v="${k}" aria-pressed="${sex === k}">${l}</button>`).join('')}</div></div>
        <div data-live="bnow" class="stack"></div>
        <p class="tiny">복부둘레 ≠ 바지 허리 · 팔둘레(상완) ≠ 팔길이 · 근육둘레는 참고만 — 서로 바꿔 쓰지 않아요. 비어 있는 칸은 키·몸무게로 짐작해요(추정). 허벅지는 좌우 중 큰 값.</p></section>
      <details class="card" id="body"><summary>오늘 줄자로 잰 값 넣기</summary><p class="fine">몸을 줄자로 잰 둘레·길이예요. 옷 단면(펴서 잰 폭)과 달라요. 여기 넣으면 오늘 날짜 「줄자 실측」 기록 하나에 모여요.</p><div>${quick}</div></details>
      <section class="card"><div class="row between"><h2>치수 기록</h2><button class="btn sm" data-act="log-new">＋ 기록 추가</button></div><div data-live="blog"></div></section>
      <section class="card"><h2>한꺼번에 넣기 <span class="tiny">글 · JSON</span></h2>
        <p class="fine">인바디 결과지·옛 기록을 줄마다 「날짜 방식 | 부위 숫자 · 부위 숫자」로 붙여 넣거나 JSON 파일을 고르세요. 미리 보고 나서 <b>몸 치수 기록에만</b> 더해요(옷장·의뢰는 그대로).</p>
        <textarea id="merge-in" rows="5" placeholder="${e(PF.bodyLog.exampleText.split('\n')[0])}"></textarea>
        <div class="row"><button class="btn sm" data-act="merge-read">읽어 보기</button><label class="btn sm ghost" style="cursor:pointer">파일 고르기<input type="file" id="merge-file" accept=".json,.txt,application/json,text/plain" class="vh"></label></div>
        <div id="merge-out"></div>
        <details><summary>형식 예시 (숫자는 0 자리표시)</summary><div class="stack s"><pre class="linkbox" style="white-space:pre-wrap">${e(PF.bodyLog.exampleText)}</pre><pre class="linkbox" style="white-space:pre-wrap;max-height:200px">${e(PF.bodyLog.exampleJson)}</pre>
          <p class="tiny">방식: 줄자·실측 → 줄자 실측 · 수선사·매장 → 수선사 실측 · 인바디 → 인바디(추정) · 옛·과거 → 옛 기록. 인바디의 「허리」는 복부둘레로 넣어요. 날짜를 「2019-05」처럼 달까지만 써도 돼요.</p></div></details></section>
      ${BL.list(S.me).filter((x) => !x.example).length ? moveCard() : ''}
      ${prefCard()}
      <a class="btn ghost" href="#settings" style="align-self:flex-start">설정 · 백업 · 기기 옮기기</a>`;
  }
  function logSheet(en) {
    const x = en || { id: '', date: PF.bodyLog.today(), method: 'tape', source: '', note: '', values: {} };
    sheet(`<header><h2>${en ? '치수 기록 고치기' : '치수 기록 추가'}</h2><button class="iconbtn" data-act="sheet-close" aria-label="닫기">✕</button></header>
      <div class="grid2"><label class="field"><span>날짜</span><input type="date" id="le-date" value="${e(x.date)}"></label>
      <label class="field"><span>방식</span><select id="le-method">${Object.entries(C.bodyMethods).map(([k, m]) => `<option value="${k}"${k === x.method ? ' selected' : ''}>${e(m.label)}</option>`).join('')}</select></label>
      <label class="field"><span>출처 (선택)</span><input type="text" id="le-source" value="${e(x.source)}" maxlength="40" placeholder="예: 동네 수선실 · 인바디 결과지"></label>
      <label class="field"><span>메모 (선택)</span><input type="text" id="le-note" value="${e(x.note)}" maxlength="200"></label></div>
      <div>${Object.entries(C.body).map(([k, d]) => `<div class="mrow"><label class="lab" for="le-${k}"><b>${e(d.label)}</b><small>${e(d.note || d.how)}</small></label><input id="le-${k}" type="number" inputmode="decimal" step="0.1" min="0" data-le="${k}" value="${x.values[k] != null ? PF.fmt(x.values[k]) : ''}"><span class="src tiny">${e(d.unit || 'cm')}</span></div>`).join('')}</div>
      <div class="row"><button class="btn" data-act="log-save" data-id="${e(x.id)}">저장</button>${en ? `<button class="btn ghost danger" data-act="log-del" data-id="${e(x.id)}">이 기록 지우기</button>` : ''}</div>`);
  }
  function prefCard() {
    const groups = Object.entries(C.groups).map(([g, label]) => {
      const cur = S.me.fitPref[g] || 'regular';
      const comf = S.closet.filter((x) => x.comfort && PF.fit.groupOf(x.cat) === g);
      return `<div class="stack s"><div class="row between"><b>${e(label)}</b>
        <div class="seg" role="group" aria-label="${e(label)} 핏">${Object.entries(C.fitPrefs).map(([k, l]) => `<button data-act="pref" data-g="${g}" data-v="${k}" aria-pressed="${cur === k}">${e(l)}</button>`).join('')}</div></div>
        <p class="tiny">${comf.length ? `기준 옷: ${comf.map((x) => `<a href="#closet/${x.id}">「${e(x.name)}」</a>${exPill(x)}`).join(' ')} — 편한 옷 단면이 먼저, 위 선택은 그 옷에 없는 부위에만 써요.` : '편한 옷이 아직 없어서 몸 치수 + 기본 여유로 견줘요. 옷장에서 편한 옷을 표시하면 그 옷이 기준이 돼요.'}</p></div>`;
    }).join('<div class="hr"></div>');
    LIVE.adjust = () => {
      const list = [];
      for (const [g, m] of Object.entries(S.me.fitAdjust || {})) for (const [a, v] of Object.entries(m || {})) if (v) list.push(`${C.groups[g]} ${(PF.fit.areaDef(g, a) || {}).label || a} ${PF.sign(v)}cm`);
      return list.length ? `<p class="fine">후기로 배운 보정: ${e(list.join(' · '))}</p><button class="btn sm ghost" data-act="adjust-reset">보정 되돌리기</button>` : '<p class="tiny">수선 후기를 남기면 몸 기준 여유가 조금씩 옮겨져요(한 번에 둘레 2cm · 길이 1cm).</p>';
    };
    return `<section class="card" id="fitpref"><h2>핏 취향 · 편한 옷 기준</h2>${groups}<div class="hr"></div><div data-live="adjust"></div></section>`;
  }

  /* ════════ 옷장 ════════ */
  function viewCloset() {
    let h = `<div class="row between"><div><h1>옷장</h1><p class="fine">펴서 잰 <b>단면·길이</b>를 넣어요. 「편한 옷」이 추천의 기준이 돼요.</p></div><button class="btn sm" data-act="garment-new">＋ 옷 넣기</button></div>`;
    if (PF.store.hasExample(S)) h += exBanner();
    if (!S.closet.length) return h + `<div class="card empty"><p>아직 옷이 없어요. 가장 편하게 입는 셔츠나 바지 한 벌부터 재 보세요. 담은 상품에서 「샀어요」를 누르면 여기로 와요.</p><button class="btn" data-act="garment-new">＋ 첫 옷 넣기</button></div>`;
    for (const [g, label] of Object.entries(C.groups)) {
      const list = S.closet.filter((x) => PF.fit.groupOf(x.cat) === g);
      if (!list.length) continue;
      h += `<section class="sec"><h2>${e(label)} <span class="tiny">${list.length}벌</span></h2><div class="list">${list.map((x) => `<a class="item" href="#closet/${x.id}">${thumbOf(x, valuesOf(x))}<span class="grow"><b>${e(x.name || '이름 없는 옷')}</b><span class="row">${x.comfort ? '<span class="pill good">편한 옷 기준</span>' : ''}<span class="pill">${e(PF.fit.catLabel(x.cat))}${x.size ? ' · ' + e(x.size) : ''}</span>${exPill(x)}</span></span><span class="chev">›</span></a>`).join('')}</div></section>`;
    }
    h += `<section class="card quiet"><h2>수선 맡기기</h2><div class="row"><select id="closet-order-g" class="grow" style="width:auto" aria-label="수선 맡길 옷">${S.closet.map((x) => `<option value="${e(x.id)}">${e(x.name || '이름 없는 옷')} (${e(PF.fit.catLabel(x.cat))})</option>`).join('')}</select><button class="btn" data-act="closet-order">의뢰 만들기</button></div></section>`;
    return h;
  }
  const valuesOf = (g) => { const v = {}; for (const [k, x] of Object.entries(g.values || {})) if (x && PF.num(x.v) != null) v[k] = PF.num(x.v); return v; };

  function viewGarment(id) {
    const g = S.closet.find((x) => x.id === id);
    if (!g) return `${backLink('#closet', '옷장')}<div class="card empty"><p>이 옷을 찾을 수 없어요.</p></div>`;
    ctx.g = g;
    const group = PF.fit.groupOf(g.cat);
    const rows = PF.fit.areas(group).map(([a, def]) => {
      const v = (g.values || {})[a] || {};
      const src = v.src || 'measured';
      return `<div class="mrow"><label class="lab" for="gv-${a}"><b>${e(def.label)}</b><small>${e(def.flat)}${def.kind === 'circ' ? ' · 단면' : ''}</small></label>
        <input id="gv-${a}" type="number" inputmode="decimal" step="0.5" min="0" data-gv="${a}" value="${PF.num(v.v) != null ? PF.fmt(v.v) : ''}">
        <span class="src"><select data-gsrc="${a}" aria-label="${e(def.label)} 값 출처" style="min-height:44px;padding:4px 8px;font-size:14px;width:auto">${['measured', 'listed', 'tailor', 'target'].concat(src === 'example' ? ['example'] : []).map((k) => `<option value="${k}"${k === src ? ' selected' : ''}>${C.srcLabels[k]}</option>`).join('')}</select>
        <select data-feel="${a}" aria-label="${e(def.label)} 입어 본 느낌" style="min-height:44px;padding:4px 8px;font-size:14px;width:auto"><option value="">느낌 —</option>${[['tight', '끼임·짧음'], ['good', '딱 좋음'], ['loose', '큼·김']].map(([k, l]) => `<option value="${k}"${(g.feel || {})[a] === k ? ' selected' : ''}>${l}</option>`).join('')}</select></span></div>`;
    }).join('');
    LIVE.gpv = () => `<div class="pv">${PF.preview(g.cat, g.values, [], { label: g.name })}</div>`;
    LIVE.gcmp = () => garmentCompare(g);
    LIVE.gorderhint = () => { const ev = PF.fit.evaluate(S, g.cat, g.values); const n = g.comfort ? 0 : PF.fit.draftTargets(ev).length; return n ? `내 기준과 견줘 고칠 곳 ${n}곳을 초안으로 넣어 드려요.` : '빈 의뢰로 시작해요. 부위·완성 치수·요청 글을 직접 적어요.'; };
    const img = imgSrc(g.img);
    return `${backLink('#closet', '옷장')}
      <div class="row nowrap" style="align-items:flex-start;gap:16px">${img ? `<div class="order-photo"><img src="${e(img)}" alt="" referrerpolicy="no-referrer" data-fallback="1"></div>` : ''}<div class="grow"><span class="eyebrow">${e(PF.fit.catLabel(g.cat))}${g.brand ? ' · ' + e(g.brand) : ''}</span><h1>${e(g.name || '이름 없는 옷')}</h1>${exPill(g)}</div></div>
      <section class="card accent"><div class="row between"><h2>수선 맡기기</h2><button class="btn sm" data-act="garment-order">수선 의뢰 만들기</button></div><p class="tiny" data-live="gorderhint"></p></section>
      <section class="card"><div class="grid2">
        <label class="field"><span>이름</span><input type="text" data-g="name" value="${e(g.name)}" placeholder="예: 네이비 옥스퍼드 셔츠" maxlength="120"></label>
        <label class="field"><span>종류</span><select data-g="cat">${catOptions(g.cat)}</select></label>
        <label class="field"><span>브랜드</span><input type="text" data-g="brand" value="${e(g.brand || '')}" maxlength="40"></label>
        <label class="field"><span>표기 사이즈</span><input type="text" data-g="size" value="${e(g.size || '')}" maxlength="12"></label></div>
        <label class="field"><span>상품·참고 링크</span><input type="url" data-g="url" value="${e(g.url || '')}" placeholder="https://"></label>
        <label class="check"><input type="checkbox" data-gc ${g.comfort ? 'checked' : ''}><span><b>편한 옷 — 추천 기준으로 쓰기</b><br><span class="tiny">실제로 입어서 편한 옷만 표시하세요.</span></span></label></section>
      <section class="card"><h2>옷 단면 <span class="tiny">펴서 잰 cm</span></h2><p class="fine">가슴·허리·엉덩이·허벅지는 <b>단면</b>(옆선→옆선 폭)이에요. 쇼핑몰 표를 옮겨 적었다면 출처를 「표기」로 두세요.</p><div>${rows}</div></section>
      <section class="card"><h2>모양</h2><div data-live="gpv"></div></section>
      <section class="card" data-live="gcmp"></section>
      <section class="card"><label class="field"><span>메모 (나만 봄)</span><textarea data-g="note" maxlength="500">${e(g.note || '')}</textarea></label>
        <button class="btn danger sm" style="align-self:flex-start" data-act="garment-del">이 옷 지우기</button></section>`;
  }
  function garmentCompare(g) {
    const ev = PF.fit.evaluate(S, g.cat, g.values);
    if (g.comfort) return '<h2>내 기준과 견주기</h2><p class="fine">이 옷이 「편한 옷 기준」이라 다른 옷을 이 옷에 견줘요.</p>';
    if (!ev.compared) return '<h2>내 기준과 견주기</h2><p class="fine">치수를 넣고, 몸 치수나 편한 옷이 있으면 어디가 크고 작은지 보여 드려요.</p>';
    const sum = PF.fit.sizeSummary(ev);
    return `<div class="row between"><h2>내 기준과 견주기</h2><span class="row">${confPill(ev.confidence)}<span class="pill">${ev.score}점</span></span></div>
      <p class="${sum.tone === 'bad' ? 'banner bad' : 'fine'}">${e(sum.text)}</p>
      <ul class="reasons">${ev.rows.filter((r) => r.status !== 'nodata').map((r) => { const x = PF.fit.reason(r); return `<li class="${x.tone}">${e(x.text)}<br><span class="tiny">기준: ${e(r.basis.text)}</span></li>`; }).join('')}</ul>`;
  }

  /* ════════ 수선 ════════ */
  const FLOW = ['draft', 'shared', 'accepted', 'working', 'done', 'received', 'reviewed'];
  function orderItem(o) {
    const g0 = o.garments[0];
    return `<a class="item" href="#repair/${o.id}">${g0 ? thumbOf({ img: g0.snap.img, cat: g0.snap.cat, name: g0.snap.name }, g0.snap.values) : '<span class="thumb"></span>'}<span class="grow"><b>${e(o.title)}</b>
      <span class="row"><span class="pill ${stCls(o.status)}">${e(stLabel(o.status))}</span>${o.tailorName ? `<span class="tiny">${e(o.tailorName)}</span>` : ''}${exPill(o)}</span></span><span class="chev">›</span></a>`;
  }
  function viewRepair() {
    let h = `<div><h1>수선</h1><p class="fine">의뢰 한 건마다 수선사용 링크·QR이 따로 만들어져요. 수선사는 그 건만 보고 진행 상황을 회신 링크로 돌려줘요. 받음·후기는 나만.</p></div>
      <details class="card"><summary>수선사 회신 붙여넣기</summary><div class="stack"><textarea id="reply-in" rows="3" placeholder="수선사가 보낸 회신 링크"></textarea><button class="btn" data-act="reply-paste">회신 반영</button></div></details>`;
    if (!S.orders.length) return h + '<div class="card empty"><p>의뢰가 없어요. 담은 상품에서 「사고 수선 맡기기」, 또는 옷장의 옷에서 「수선 의뢰 만들기」를 누르세요.</p><a class="btn" href="#home">홈으로</a></div>';
    const act = S.orders.filter((o) => !['reviewed', 'canceled'].includes(o.status));
    const done = S.orders.filter((o) => ['reviewed', 'canceled'].includes(o.status));
    if (act.length) h += `<section class="sec"><h2>진행 중 <span class="tiny">${act.length}건</span></h2><div class="list">${act.map(orderItem).join('')}</div></section>`;
    if (done.length) h += `<details class="card"><summary>끝난 의뢰 ${done.length}건</summary><div class="list">${done.map(orderItem).join('')}</div></details>`;
    return h;
  }

  function viewOrder(id) {
    const o = S.orders.find((x) => x.id === id);
    if (!o) return `${backLink('#repair', '수선')}<div class="card empty"><p>이 의뢰를 찾을 수 없어요.</p></div>`;
    ctx.o = o;
    const locked = ['received', 'reviewed', 'canceled'].includes(o.status);
    const pos = FLOW.indexOf(o.status === 'question' ? 'working' : o.status);
    let h = `${backLink('#repair', '수선')}
      <div class="row between"><div><span class="eyebrow">수선 의뢰 · ${e(PF.day(o.createdAt))}</span><h1>${e(o.title)}</h1></div><span class="row"><span class="pill ${stCls(o.status)}">${e(stLabel(o.status))}</span>${exPill(o)}</span></div>
      ${o.status === 'canceled' ? '' : `<div class="steps" aria-label="진행 단계">${FLOW.map((st, i) => `<span class="${i < pos ? 'past' : i === pos ? 'now' : ''}">${e(stLabel(st))}</span>`).join('')}</div>`}`;
    h += `<div class="banner"><b>지금 할 일</b><span class="grow">${e(o.share && !o.share.revoked && PF.store.shareExpired(o.share) && !locked ? '수선사 링크 기한이 지났어요. 아래 「새 링크로 갱신」으로 다시 보내세요.' : orderNext(o))}</span></div>`;
    if (o.tailor) h += tailorCard(o);
    if (o.status === 'done' || ((o.share || o.tailor) && !locked)) {
      h += `<section class="card"><h2>옷 받음</h2><p class="fine">수선사 「완료」와 내 「받음」은 따로예요. 옷을 실제로 받았을 때만 누르세요.</p><button class="btn${o.status === 'done' ? '' : ' ghost'}" style="align-self:flex-start" data-act="receive">옷을 받았어요</button></section>`;
    }
    if (o.status === 'received') h += reviewCard(o);
    if (o.status === 'reviewed' && o.review) h += `<section class="card"><h2>후기</h2><p>${'★'.repeat(o.review.overall || 0)}${'☆'.repeat(5 - (o.review.overall || 0))}</p>${o.review.memo ? `<p class="fine">${e(o.review.memo)}</p>` : ''}<ul class="reasons">${(o.review.changes.length ? o.review.changes : ['모두 딱 맞아서 기준은 그대로']).map((c) => `<li class="good">${e(c)}</li>`).join('')}</ul><a href="#me">다음 추천 기준 보기 →</a></section>`;
    LIVE.obody = () => {
      const ch = PF.store.bodyChoices(S, o);
      if (!ch.length) return '<p class="tiny">몸 치수 보내기: 고칠 부위에 걸린 몸 치수가 없어요. (기본은 옷 치수와 목표만 보내요)</p>';
      return `<div class="stack s"><b>내 몸 치수 보내기 <span class="tiny">고른 부위만 · 기본은 안 보냄</span></b>${ch.map((c) => `<label class="check"><input type="checkbox" data-obody="${e(c.key)}" ${o.bodyShare && o.bodyShare[c.key] ? 'checked' : ''} ${locked || !c.b ? 'disabled' : ''}><span>${e(c.label)} ${c.b ? `${PF.fmt(c.b.v)}cm ${PF.srcTag(c.b.src)}` : '<span class="tiny">값 없음</span>'}</span></label>`).join('')}<p class="tiny">고른 것만 의뢰서에 들어가요. 추정·과거·인바디 값은 그 표시가 같이 가요 — 재단은 수선사가 실물로 재서 해요.</p></div>`;
    };
    if (!locked) h += shareCard(o);
    h += `<section class="card"><h2>의뢰 내용</h2>${o.share && o.editedAfterShare ? '<div class="banner warn">링크를 만든 뒤에 고쳤어요 — 「링크 새로 담기」를 눌러 다시 보내야 수선사에게 보여요.</div>' : ''}
      <div class="grid2"><label class="field"><span>의뢰 이름</span><input type="text" data-o="title" value="${e(o.title)}" maxlength="60" ${locked ? 'disabled' : ''}></label>
      <label class="field"><span>수선사(받는 곳)</span><input type="text" data-o="tailorName" value="${e(o.tailorName)}" maxlength="40" placeholder="예: 동네 수선실" ${locked ? 'disabled' : ''}></label>
      <label class="field"><span>희망 날짜</span><input type="text" data-o="due" value="${e(o.due)}" maxlength="30" placeholder="예: 12월 24일까지" ${locked ? 'disabled' : ''}></label>
      <label class="field"><span>예산</span><input type="text" data-o="budget" value="${e(o.budget)}" maxlength="30" placeholder="예: 3만 원 안" ${locked ? 'disabled' : ''}></label></div>
      <label class="field"><span>전체 요청 (수선사가 봄)</span><textarea data-o="goal" maxlength="600" placeholder="예: 편한 슬랙스 기장처럼, 신발 위에 살짝 닿게" ${locked ? 'disabled' : ''}>${e(o.goal)}</textarea></label>
      <div data-live="obody"></div>
      <label class="field"><span>내 메모 (나만 봄 — 수선사에게 안 감)</span><textarea data-o="privateNote" maxlength="500">${e(o.privateNote || '')}</textarea></label></section>`;
    o.garments.forEach((g, gi) => { h += garmentBlock(o, g, gi, locked); });
    if (!locked && PF.store.garmentsLocked(o)) {
      h += `<section class="card"><h3>옷 구성 잠김</h3><p class="fine">수선사에게 보낸 링크가 살아 있어서 옷을 넣거나 뺄 수 없어요 — 옛 회신이 다른 옷에 붙지 않게요. 치수·요청 글은 고친 뒤 「링크 새로 담기」로 다시 보내면 돼요.</p><button class="btn sm ghost" style="align-self:flex-start" data-act="order-unlock">옷 구성 바꾸기 (지금 링크 회수)</button></section>`;
    } else if (!locked) {
      const avail = S.closet.filter((x) => !o.garments.some((g) => g.gid === x.id));
      h += `<section class="card"><h3>옷 더 넣기</h3>${avail.length ? `<div class="row"><select id="add-g" class="grow" style="width:auto">${avail.map((x) => `<option value="${x.id}">${e(x.name || '이름 없는 옷')} (${e(PF.fit.catLabel(x.cat))})</option>`).join('')}</select><button class="btn sm ghost" data-act="order-add-garment">넣기</button></div>` : '<p class="tiny">옷장에 더 넣을 옷이 없어요.</p>'}</section>`;
    }
    h += `<section class="card"><h2>기록</h2><ul class="timeline">${o.history.slice().reverse().map((x) => `<li><time>${e(PF.date(x.at))}</time><span><span class="who ${x.by}">${x.by === 'tailor' ? '수선사' : '나'}</span>${x.status ? `<b>${e(stLabel(x.status))}</b> ` : ''}${e(x.memo || '')}${x.eta ? ` · 예정 ${e(x.eta)}` : ''}${x.quote ? ` · 견적 ${e(x.quote)}` : ''}</span></li>`).join('')}</ul></section>`;
    h += `<div class="row">${!locked ? '<button class="btn sm ghost" data-act="order-cancel">의뢰 취소</button>' : ''}<button class="btn sm danger" data-act="order-del">의뢰 지우기</button></div>`;
    return h;
  }
  function orderNext(o) {
    return {
      draft: '고칠 곳을 확인하고 아래 「링크 만들기」 → 복사·공유·QR로 수선사에게 직접 전달하세요.',
      shared: '링크를 보냈다면 회신을 기다려요. 회신 링크를 받으면 열거나 붙여 넣으세요.',
      accepted: '수선사가 접수했어요. 작업 진행 회신을 기다려요.',
      working: '작업 중이에요. 완료 회신이 오면 옷을 찾으러 가세요.',
      question: '수선사가 물어본 게 있어요. 회신 메모를 보고 연락하거나, 의뢰를 고쳐 링크를 새로 담아 보내세요.',
      done: '수선이 끝났대요. 옷을 받으면 「옷을 받았어요」를 누르세요.',
      received: '입어 보고 부위마다 어땠는지 후기를 남기면 다음 추천이 바뀌어요.',
      reviewed: '끝난 의뢰예요. 후기는 다음 추천에 반영됐어요.',
      canceled: '취소한 의뢰예요.',
    }[o.status] || '';
  }
  function tailorCard(o) {
    const t = o.tailor;
    return `<section class="card accent"><div class="row between"><h2>수선사 회신</h2><span class="tiny">${e(PF.date(t.at))} 받음</span></div>
      ${t.name ? `<p class="tiny">${e(t.name)}</p>` : ''}${t.memo ? `<p>${e(t.memo)}</p>` : ''}
      <div class="row">${t.eta ? `<span class="pill ink">완료 예정 ${e(t.eta)}</span>` : ''}${t.quote ? `<span class="pill">견적 ${e(t.quote)}</span>` : ''}</div>
      ${(t.per || []).map((p) => { const g = o.garments[p.gi]; if (!g) return ''; const grp = PF.fit.groupOf(g.snap.cat); const act = Object.entries(p.actual || {}); return (p.memo || act.length) ? `<div class="stack s"><b>${e(g.snap.name)}</b>${p.memo ? `<p class="fine">${e(p.memo)}</p>` : ''}${act.length ? `<p class="tiny">수선 뒤 잰 값: ${act.map(([a, v]) => `${e((PF.fit.areaDef(grp, a) || {}).label || a)} ${PF.fmt(v)}`).join(' · ')}</p>` : ''}</div>` : ''; }).join('')}</section>`;
  }
  function shareCard(o) {
    const sh = o.share;
    const expired = !!(sh && !sh.revoked && PF.store.shareExpired(sh));
    const link = expired ? '' : mem.links[o.id];
    const live = sh && !sh.revoked && !expired;
    LIVE.oprob = () => { const pr = PF.store.validateOrder(o); return pr.length ? `<div class="banner warn"><span><b>링크 만들기 전에 채울 것</b><br>${pr.map(e).join('<br>')}</span></div>` : ''; };
    const qr = link ? PF.qrSvg(link, '수선사 의뢰 링크 QR') : '';
    return `<section class="card accent"><h2>수선사에게 보내기</h2>
      ${expired ? `<div class="banner bad"><span><b>링크 기한(${e(PF.day(sh.expires))})이 지났어요.</b> 「새 링크로 갱신」을 누르면 새 열쇠·새 기한으로 다시 만들어요.</span></div>` : ''}
      <div data-live="oprob"></div>
      <p class="fine">이 의뢰 한 건만 담긴 암호 링크예요. 열쇠는 링크의 # 뒤에만 있어 서버에 남지 않아요. <b>링크를 가진 사람은 누구나 이 의뢰를 볼 수 있으니 수선사에게만</b> 직접 보내세요.</p>
      ${live ? `<p class="tiny">링크 만든 날 ${e(PF.day(sh.createdAt))} · ${e(PF.day(sh.expires))}까지 열림 · 받은 회신 ${sh.lastSeq || 0}번</p>` : sh && sh.revoked ? '<p class="tiny">이전 링크는 회수했어요. 새 링크를 만들면 새 열쇠로 바뀌어요.</p>' : ''}
      <div class="row"><button class="btn" data-act="order-link">${expired ? '새 링크로 갱신' : live ? '링크 새로 담기' : '링크 · QR 만들기'}</button><button class="btn ghost" data-act="order-preview">수선사 화면 미리보기</button></div>
      ${link ? `<div class="qr">${qr || '<p class="tiny">링크가 길어 QR로 못 그려요 — 복사·공유로 보내 주세요.</p>'}<div class="stack s grow"><div class="row"><button class="btn sm" data-act="copy-link">링크 복사</button>${navigator.share ? '<button class="btn sm ghost" data-act="share-link">공유…</button>' : ''}<a class="btn sm ghost" href="${e(link)}" target="_blank" rel="noopener">수선사 화면 열기</a></div><p class="tiny">매장에선 수선사가 폰 카메라로 QR을 찍으면 바로 열려요. QR은 이 기기에서 그려요(밖으로 안 보냄).</p></div></div><div class="linkbox" id="linkbox">${e(link)}</div>` : ''}
      ${live ? '<button class="btn sm danger" style="align-self:flex-start" data-act="revoke">링크 회수</button><p class="tiny">회수하면 그 링크로 오는 회신을 받지 않아요. 이미 보낸 내용은 받은 사람 기기에서 계속 보일 수 있어요.</p>' : ''}
      <details><summary>회신 링크 붙여넣기</summary><div class="stack"><textarea id="reply-in2" rows="3" placeholder="수선사가 보낸 회신 링크"></textarea><button class="btn" data-act="reply-paste">회신 반영</button></div></details></section>`;
  }
  function garmentBlock(o, g, gi, locked) {
    const group = PF.fit.groupOf(g.snap.cat);
    const areaOpts = (sel) => PF.fit.areas(group).map(([a, d]) => `<option value="${a}"${a === sel ? ' selected' : ''}>${e(d.label)}</option>`).join('');
    LIVE['opv' + gi] = () => `<div class="pv">${PF.preview(g.snap.cat, g.snap.values, g.targets, { label: g.snap.name })}</div>`;
    const dis = locked ? 'disabled' : '';
    const img = imgSrc(g.snap.img);
    return `<section class="card"><div class="row between nowrap" style="align-items:flex-start">${img ? `<div class="order-photo" style="width:64px"><img src="${e(img)}" alt="" referrerpolicy="no-referrer" data-fallback="1"></div>` : ''}<div class="grow"><span class="eyebrow">${gi + 1}벌째 · ${e(PF.fit.catLabel(g.snap.cat))}${g.snap.size ? ' · ' + e(g.snap.size) : ''}</span><h2>${e(g.snap.name)}</h2></div>${!locked && o.garments.length > 1 && !PF.store.garmentsLocked(o) ? `<button class="btn sm ghost" data-act="order-rm-garment" data-gi="${gi}">빼기</button>` : ''}</div>
      <div data-live="opv${gi}"></div><div class="legend"><span><i></i>지금</span><span><i class="after"></i>목표 (모양 짐작)</span></div>
      <h3>고칠 곳 <span class="tiny">단면·길이 cm · 지금 치수를 모르면 완성 치수만</span></h3>
      ${g.targets.map((t, ti) => `<div class="tg"><span class="n">${ti + 1}</span><div class="stack s">
        <div class="grid2"><label class="field"><span>부위</span><select data-ot="${gi}.${ti}.area" ${dis}>${areaOpts(t.area)}</select></label>
        <label class="field"><span>지금 치수 ${g.snap.src && g.snap.src[t.area] && t.from != null ? PF.srcTag(g.snap.src[t.area]) : ''}</span><input type="number" step="0.5" min="0" inputmode="decimal" data-ot="${gi}.${ti}.from" value="${t.from != null ? PF.fmt(t.from) : ''}" placeholder="모르면 비움" ${dis}></label>
        <label class="field"><span>완성 치수</span><input type="number" step="0.5" min="0" inputmode="decimal" data-ot="${gi}.${ti}.to" value="${t.to != null ? PF.fmt(t.to) : ''}" ${dis}></label>
        <label class="field"><span>바꿀 양 <span class="tiny">줄이면 −</span></span><input type="number" step="0.5" inputmode="decimal" data-ot="${gi}.${ti}.delta" value="${t.to != null && t.from != null ? PF.fmt(t.to - t.from) : ''}" placeholder="${t.from != null ? '예: -5' : '지금 치수 먼저'}" ${dis || (t.from == null ? 'disabled' : '')}></label></div>
        <label class="field"><span>요청 글 (수선사가 봄)</span><input type="text" data-ot="${gi}.${ti}.how" value="${e(t.how || '')}" maxlength="120" placeholder="예: 소매 5cm 줄이고 커프스 다시 달기" ${dis}></label></div>
        ${locked ? '<span></span>' : `<button class="btn sm ghost" data-act="target-del" data-gi="${gi}" data-ti="${ti}" aria-label="${ti + 1}번 지우기">✕</button>`}</div>`).join('') || '<p class="tiny">고칠 곳이 없어요.</p>'}
      ${locked ? '' : `<button class="btn sm ghost" style="align-self:flex-start" data-act="target-add" data-gi="${gi}">＋ 고칠 곳</button>`}
      <label class="field"><span>주의할 점 (수선사가 봄)</span><textarea data-og="${gi}.cautions" maxlength="400" placeholder="예: 밑단 원래 스티치 살려 주세요" ${dis}>${e(g.cautions || '')}</textarea></label>
      <label class="field"><span>옷 링크 (한 줄에 하나 · 수선사가 봄)</span><textarea data-og="${gi}.links" rows="2" maxlength="800" ${dis}>${e((g.links || []).join('\n'))}</textarea></label></section>`;
  }
  function reviewCard(o) {
    const d = (mem.review[o.id] = mem.review[o.id] || { overall: 0, memo: '', per: {} });
    const rows = [];
    o.garments.forEach((g, gi) => {
      const group = PF.fit.groupOf(g.snap.cat);
      const areas = new Set(g.targets.map((t) => t.area));
      for (const [a, def] of PF.fit.areas(group)) {
        if (!areas.has(a) && !['chest', 'shoulder', 'waist', 'thigh'].includes(a)) continue;
        const k = `${gi}.${a}`;
        rows.push(`<div class="row between" style="padding:4px 0"><span>${e(g.snap.name)} · <b>${e(def.label)}</b>${areas.has(a) ? ' <span class="pill ink">수선한 곳</span>' : ''}</span><div class="seg">${[['tight', '작음·짧음'], ['good', '딱'], ['loose', '큼·김']].map(([v, l]) => `<button data-act="rate" data-k="${k}" data-v="${v}" aria-pressed="${d.per[k] === v}">${l}</button>`).join('')}</div></div>`);
      }
    });
    return `<section class="card accent"><h2>입어 보니 어때요?</h2><p class="fine">고른 것만 반영돼요. 「작음」이면 다음에 그 부위를 조금 크게, 「큼」이면 조금 작게 추천해요.</p>
      ${rows.join('')}
      <div class="row"><span>전체</span><div class="seg">${[1, 2, 3, 4, 5].map((n) => `<button data-act="stars" data-v="${n}" aria-pressed="${d.overall === n}">${n}</button>`).join('')}</div></div>
      <label class="field"><span>한 줄 후기 (나만 봄)</span><textarea data-rv="memo" maxlength="500">${e(d.memo)}</textarea></label>
      <button class="btn" data-act="review-submit">후기 남기고 다음 추천에 반영</button></section>`;
  }

  /* ════════ 내 치수 옮겨 받기 (#body=…&k=…) ════════ */
  const bodyHead = (t) => `<header><h2>${t}</h2><button class="iconbtn" data-act="sheet-close" aria-label="닫기">✕</button></header>`;
  async function takeBody(text) {
    /* 열자마자 주소에서 꾸러미·열쇠를 지운다(새로고침·공유·기록에 안 남게). 읽은 내용은 이 화면 메모리에만 */
    NAV.replaceHash(location.pathname + location.search + '#me');
    mem.bodyIn = null;
    render();
    let r;
    try { r = await PF.bodyLog.share.open(text); } catch (err) {
      sheet(`${bodyHead('치수를 가져오지 못했어요')}<p class="fine">${e(err.message)}</p><p class="tiny">보낸 기기의 「내 치수 → 내 치수 옮기기」에서 링크를 새로 만들어 통째로 복사해 주세요. 이 기기의 기록은 그대로예요.</p><button class="btn ghost" data-act="sheet-close">닫기</button>`);
      return;
    }
    mem.bodyIn = r;
    const sm = PF.bodyLog.share.summary(r.entries);
    const have = PF.bodyLog.list(S.me).length;
    sheet(`${bodyHead('내 치수를 받았어요')}
      <div class="card accent"><div class="row between"><b style="font-size:20px">치수 기록 ${sm.count}건</b><span class="tiny">${e(sm.from)}${sm.from !== sm.to ? ' ~ ' + e(sm.to) : ''}</span></div>
        <div class="bnow">${sm.rep.map((x) => `<div class="bcell"><span class="lab">${e(C.body[x.key].label)}</span><b>${PF.fmt(x.v)}<small> ${C.body[x.key].unit || 'cm'}</small></b><span class="tiny">${e(x.at)}</span></div>`).join('')}</div></div>
      <p class="fine">${have ? `이 기기에는 지금 치수 기록 ${have}건이 있어요. 같은 날·같은 방식·같은 값은 건너뛰고 새 것만 더해요.` : '이 기기에는 아직 치수 기록이 없어요.'} 옷장·수선 의뢰·설정은 건드리지 않아요.</p>
      ${r.problems.length ? `<div class="banner warn"><span>${r.problems.slice(0, 5).map(e).join('<br>')}</span></div>` : ''}
      <button class="btn block" data-act="body-save">이 기기에 저장</button>
      <button class="btn ghost block" data-act="body-cancel">저장하지 않고 닫기</button>
      <p class="tiny">누르기 전에는 아무것도 저장되지 않아요. 이 링크는 주소창에서 이미 지웠어요.</p>`);
  }
  function saveBody() {
    const r = mem.bodyIn;
    mem.bodyIn = null; /* 두 번 눌러도 한 번만 */
    if (!r) return;
    const snap = JSON.stringify(S.me.bodyLog || []);
    const res = PF.bodyLog.merge(S.me, r.entries);
    const ok = PF.store.save(S);
    const saved = ok && ((PF.ls.get(PF.store.KEY) || {}).me || {}).bodyLog;
    if (!ok || !Array.isArray(saved) || saved.length !== S.me.bodyLog.length) {
      S.me.bodyLog = JSON.parse(snap);
      sheet(`${bodyHead('저장하지 못했어요')}<p class="fine">이 브라우저가 저장을 막고 있어요(사생활 보호 모드이거나 저장 공간이 꽉 찼을 수 있어요). 기록은 바뀌지 않았어요.</p><p class="tiny">일반 사파리 창에서 같은 링크를 다시 열어 주세요.</p><button class="btn ghost" data-act="sheet-close">닫기</button>`);
      return;
    }
    commit(true);
    sheet(`${bodyHead('저장했어요')}<div class="banner good"><span><b>${res.added ? `치수 기록 ${res.added}건을 이 기기에 저장했어요.` : '새로 저장할 기록은 없었어요.'}</b>${res.skipped ? `<br>${res.skipped}건은 이미 있어 건너뛰었어요.` : ''}</span></div>
      <p class="fine">이제 이 기기 「내 치수」에서 확인할 수 있어요. 지금 이 기기에 모두 ${PF.bodyLog.list(S.me).length}건이 있어요.</p>
      <a class="btn block" href="#me" data-act="sheet-close">내 치수 보기</a>
      <p class="tiny">받은 링크는 소지자 누구나 열 수 있어요 — 메신저 대화에서 지워 주세요.</p>`);
  }
  /* 내 치수 옮기기: 치수 기록만 링크로 */
  async function makeBodyLink() {
    const ents = PF.bodyLog.list(S.me).filter((x) => !x.example);
    try {
      const r = await PF.bodyLog.share.make(ents, BASE);
      mem.bodyLink = r;
    } catch (err) { mem.bodyLink = null; toast(err.message); }
    render();
    const el = $('#blink'); if (el) el.scrollIntoView({ block: 'center' });
  }
  function moveCard() {
    const n = PF.bodyLog.list(S.me).filter((x) => !x.example).length;
    const L = mem.bodyLink;
    const qr = L ? PF.qrSvg(L.link, '치수 옮기기 QR') : '';
    return `<section class="card" id="move"><h2>내 치수 옮기기</h2>
      <p class="fine">이 기기의 치수 기록(${n}건)만 링크로 만들어 다른 기기(폰·맥)에서 열어요. 옷장·수선 의뢰·설정은 안 들어가요. 수선사에게 보내는 의뢰 링크와는 따로예요.</p>
      ${L ? `<div class="stack" id="blink"><div class="qr">${qr || '<p class="tiny">기록이 많아 QR로 못 그려요 — 링크 복사로 보내 주세요.</p>'}<div class="stack s grow"><div class="row"><button class="btn sm" data-act="body-link-copy">링크 복사</button>${navigator.share ? '<button class="btn sm ghost" data-act="body-link-share">공유…</button>' : ''}<button class="btn sm ghost" data-act="body-link-hide">링크 숨기기</button></div><p class="tiny">${L.count}건이 들어 있어요. QR은 이 기기에서 그려요(밖으로 안 보냄).</p></div></div>
        <div class="banner warn"><span><b>링크를 가진 사람은 누구나 이 치수를 볼 수 있어요.</b> 나에게만 보내고(나와의 채팅·AirDrop), 옮긴 뒤엔 대화에서 지워 주세요. 링크는 이 화면을 나가면 사라져요.</span></div></div>` : `<button class="btn" data-act="body-link-make"${n ? '' : ' disabled'} style="align-self:flex-start">치수 기록만 링크 만들기</button>${n ? '' : '<p class="tiny">옮길 기록이 아직 없어요.</p>'}`}</section>`;
  }
  function importCard() {
    return `<section class="card accent" id="bimport"><h2>다른 기기의 내 치수 가져오기</h2>
      <p class="fine"><b>핀핏은 기기마다 따로 저장돼요.</b> 맥에 넣은 치수 기록이 이 기기에는 자동으로 오지 않아서 지금 비어 있어요. 맥(또는 기록이 있는 기기)의 핀핏 「내 치수 → 내 치수 옮기기」에서 만든 링크를 여기서 열면 가져와요.</p>
      <label class="field"><span>받은 링크 붙여 넣기</span><input type="url" id="body-paste" inputmode="url" autocomplete="off" placeholder="https://…/#body=…"></label>
      <div class="row"><button class="btn" data-act="body-paste-open">가져오기</button><a class="btn ghost" href="#merge-in" data-act="body-goto-merge">글·파일로 직접 넣기</a></div></section>`;
  }

  async function takeReply(hash) {
    NAV.replaceHash('#repair');
    render();
    const r = await PF.store.applyReply(S, hash);
    if (r.ok) commit(true);
    const o = r.o;
    sheet(`<header><h2>${r.ok ? '수선사 회신을 받았어요' : '회신을 반영하지 않았어요'}</h2><button class="iconbtn" data-act="sheet-close" aria-label="닫기">✕</button></header>
      <p class="${r.ok ? '' : 'fine'}">${e(r.msg)}</p>
      ${r.ok && r.reply.memo ? `<div class="card"><p>${e(r.reply.memo)}</p>${r.reply.eta ? `<span class="pill ink">완료 예정 ${e(r.reply.eta)}</span>` : ''}</div>` : ''}
      ${!r.ok && !o ? '<p class="tiny">의뢰를 만든 기기·브라우저에서 열어야 해요. 메신저 안 브라우저로 열렸다면, 링크를 복사해 평소 쓰는 브라우저의 핀핏 「수선 → 회신 붙여넣기」에 넣어 주세요.</p>' : ''}
      ${o ? `<a class="btn" href="#repair/${o.id}" data-act="sheet-close">의뢰 열기</a>` : ''}`);
  }

  /* ════════ 설정 ════════ */
  function viewSettings() {
    const counts = `옷 ${S.closet.length} · 담은 상품 ${S.candidates.length} · 의뢰 ${S.orders.length} · 치수 기록 ${(S.me.bodyLog || []).length}`;
    return `${backPrev('#me', '내 치수')}<div><h1>설정 · 기기 옮기기</h1></div>
      <section class="card"><label class="field"><span>수선사에게 보일 내 이름</span><input type="text" data-me="nick" value="${e(S.me.nick)}" maxlength="20" placeholder="비우면 「의뢰인」"></label><p class="tiny">별명도 돼요. 의뢰서에만 들어가요.</p></section>
      <section class="card"><h2>다른 기기로 옮기기 · 백업</h2><p class="fine">기록은 이 브라우저에만 있어요(${e(counts)}). 폰과 맥에서 같이 쓰려면 백업 파일을 내보내 다른 기기에서 불러오세요. 파일에는 몸 치수와 수선 링크 열쇠도 들어 있어요 — <b>암호를 걸기를 권해요.</b></p>
        <label class="field"><span>백업 암호 (선택)</span><input type="password" id="bk-pass" autocomplete="new-password" placeholder="비우면 암호 없이"></label>
        <button class="btn" data-act="backup-export" style="align-self:flex-start">백업 파일 내보내기</button>
        <div class="hr"></div>
        <label class="field"><span>백업 파일 불러오기</span><input type="file" id="bk-file" accept=".json,application/json"></label>
        <label class="field"><span>그 파일의 암호</span><input type="password" id="bk-pass2" autocomplete="off"></label>
        <button class="btn ghost" data-act="backup-import" style="align-self:flex-start">불러와서 이 기기 기록 바꾸기</button></section>
      ${PF.easy && PF.easy.card ? PF.easy.card() : ''}
      <section class="card"><h2>예시 자료</h2><p class="fine">예시는 실제 사람 치수가 아니에요. 화면을 익히는 용도예요.</p><div class="row"><button class="btn ghost" data-act="example-load">예시 넣기</button>${PF.store.hasExample(S) ? '<button class="btn danger" data-act="example-clear">예시 모두 지우기</button>' : ''}</div></section>
      <section class="card"><h2>이 앱이 하는 것 · 못 하는 것</h2><ul class="reasons">
        <li class="good">몰에서 사용자가 고른 상품만 「핀핏 담기」나 붙여넣기로 받아요. 이름·링크·사진 주소·가격·보이는 사이즈표뿐 — 로그인·쿠키·계정은 읽지 않아요.</li>
        <li class="good">몸 치수는 날짜·방식이 붙은 기록으로 모으고, 최근 실측 → 과거·인바디(추정) → 키·몸무게 짐작 순으로 써요.</li>
        <li class="good">내 스타일 추천은 이 기기 안 작은 모델(직접 쓴 예문과 견주기)로만 돌아요. 내가 쓴 글·좋아요는 밖으로 안 나가요.</li>
        <li class="good">수선 의뢰는 건마다 암호 링크·QR 하나. 수선사는 그 건만 보고 회신 링크로 돌려줘요. 받음·후기는 나만.</li>
        <li class="warn">몰 앱 안에서는 핀핏 담기가 안 돼요 — 링크를 붙여 넣으면 이름·링크만 와요(사진·표는 브라우저 상세에서 담기).</li>
        <li class="warn">서버가 없어서 기기끼리 자동으로 맞춰지지 않아요. 백업 파일로 옮겨요. 이미 보낸 링크는 지울 수 없고 회신만 막을 수 있어요.</li>
        <li class="warn">사진은 몰 서버에서 바로 불러와요. 몰이 사진 주소를 바꾸면 옷 모양 그림으로 대신 보여요.</li></ul></section>`;
  }

  /* ════════ 입력 ════════ */
  function setNum(obj, key, raw, src) {
    const n = PF.num(raw);
    if (n == null) delete obj[key];
    else obj[key] = { v: n, src, at: PF.now() };
  }
  function markEdited(o) { if (o.share && !o.share.revoked) o.editedAfterShare = true; }

  function onChange(ev) {
    const t = ev.target;
    const d = t.dataset;
    if (t.id === 'merge-file' && t.files && t.files[0]) { t.files[0].text().then((x) => { const ta = $('#merge-in'); if (ta) ta.value = x.slice(0, 200000); readMerge(); }); return; }
    if (d.imp != null && mem.imp) { mem.imp[+d.imp].on = t.checked; return; }
    if (d.silh) { mem.silh[d.silh] = t.checked ? d.txt || '' : ''; return; } /* 동의는 그 문구에만 — 핏이 바뀌어 문구가 달라지면 다시 체크 */
    if (d.impcat != null && mem.imp) { const x = mem.imp[+d.impcat]; const re = PF.imp.toCandidate(Object.assign({}, x.c, { charts: x.c.chartText ? [x.c.chartText] : [], k: x.c.srcKind }), malls(), { cat: t.value, srcKind: x.c.srcKind }); Object.assign(x.c, { cat: t.value, catGuessed: false, sizes: re.sizes, bodyChart: re.bodyChart, chartKind: re.chartKind, derived: re.derived }); return; }
    if (d.body) { PF.bodyLog.setToday(S.me, d.body, t.value); return commit(); }
    if (d.me) { S.me[d.me] = t.value.trim(); return commit(); }
    if (ctx.g) {
      const g = ctx.g;
      if (d.g) { g[d.g] = d.g === 'url' ? t.value.trim() : t.value; if (d.g === 'cat') return commit(true); if (d.g === 'name') { const h = $('h1'); if (h) h.textContent = g.name || '이름 없는 옷'; } return commit(); }
      if (d.gv) { g.values = g.values || {}; const prev = (g.values[d.gv] || {}).src; setNum(g.values, d.gv, t.value, prev && prev !== 'example' ? prev : 'measured'); const sel = document.querySelector(`[data-gsrc="${d.gv}"]`); if (sel && g.values[d.gv]) sel.value = g.values[d.gv].src; return commit(); }
      if (d.gsrc) { if (g.values && g.values[d.gsrc]) g.values[d.gsrc].src = t.value; return commit(); }
      if (d.feel) { g.feel = g.feel || {}; if (t.value) g.feel[d.feel] = t.value; else delete g.feel[d.feel]; return commit(); }
      if ('gc' in d) { g.comfort = t.checked; return commit(); }
    }
    if (ctx.c) {
      const c = ctx.c;
      if (d.c) {
        if (d.c === 'price') c.price = PF.num(t.value) || null;
        else if (d.c === 'url') c.url = PF.safeUrl(t.value);
        else c[d.c] = t.value;
        if (d.c === 'cat') { c.catGuessed = false; if (c.chartText) { const re = PF.imp.readCharts([c.chartText], c.cat); if (re && re.kind === 'body') { c.bodyChart = { keys: re.keys, sizes: re.sizes }; c.sizes = []; } else if (re) { c.sizes = re.sizes; c.chartKind = re.kind; c.derived = re.derived || []; c.bodyChart = null; } } }
        return commit(['cat', 'name', 'price', 'brand'].includes(d.c));
      }
      if (d.cl) { c.sizes[+d.cl].label = t.value.trim().slice(0, 12); return commit(); }
      if (d.cs) { const [i, a] = d.cs.split('.'); const n = PF.num(t.value); if (n == null) delete c.sizes[+i].values[a]; else c.sizes[+i].values[a] = n; return commit(); }
    }
    if (ctx.o) {
      const o = ctx.o;
      if (d.o) { o[d.o] = t.value; if (d.o !== 'privateNote') markEdited(o); return commit(); }
      if (d.obody) { o.bodyShare = o.bodyShare || {}; if (t.checked) o.bodyShare[d.obody] = true; else delete o.bodyShare[d.obody]; markEdited(o); return commit(); }
      if (d.ot) {
        const [gi, ti, f] = d.ot.split('.');
        const tg = o.garments[+gi].targets[+ti];
        if (f === 'area') { tg.area = t.value; const v = o.garments[+gi].snap.values[t.value]; tg.from = v != null ? v : null; tg.to = null; markEdited(o); return commit(true); }
        const field = (k) => document.querySelector(`[data-ot="${gi}.${ti}.${k}"]`);
        if (f === 'delta') {
          const dv = PF.num(t.value);
          if (tg.from != null) tg.to = dv == null ? null : PF.r1(tg.from + dv);
          const ti2 = field('to'); if (ti2) ti2.value = tg.to != null ? PF.fmt(tg.to) : '';
        } else {
          tg[f] = f === 'how' ? t.value : PF.num(t.value);
          const di = field('delta');
          if (di && f !== 'how') { di.disabled = tg.from == null; di.placeholder = tg.from != null ? '예: -5' : '지금 치수 먼저'; di.value = tg.to != null && tg.from != null ? PF.fmt(tg.to - tg.from) : ''; }
        }
        markEdited(o); return commit();
      }
      if (d.og) {
        const [gi, f] = d.og.split('.');
        const g = o.garments[+gi];
        if (f === 'links') g.links = t.value.split(/\s+/).map(PF.safeUrl).filter(Boolean).slice(0, 5);
        else g[f] = t.value;
        markEdited(o); return commit();
      }
    }
    if (d.rv && ctx.o) { mem.review[ctx.o.id].memo = t.value; return; }
  }
  function onInput(ev) {
    const t = ev.target;
    if (t.dataset.nc && ctx.nc) {
      ctx.nc[t.dataset.nc] = t.value;
      if (t.dataset.nc === 'chart' || t.dataset.nc === 'cat') refreshLive();
    }
    if (t.dataset.chart && mem.chartIn) { mem.chartIn.text = t.value; refreshLive(); }
    if (t.id === 'mall-q') { mem.q = t.value; refreshLive(); }
    if (t.id === 'style-text' && mem.sd) { mem.sd.text = t.value.slice(0, 300); clearTimeout(mem.sT); mem.sT = setTimeout(refreshLive, 200); }
    if (t.id === 'style-budget' && mem.sd) { const n = PF.num(t.value); mem.sd.budget = n && n > 0 ? Math.round(n) : null; $$('[data-act="style-budget"]').forEach((x) => x.setAttribute('aria-pressed', (+x.dataset.v || 0) === (mem.sd.budget || 0))); clearTimeout(mem.sT); mem.sT = setTimeout(refreshLive, 200); }
  }
  function readMerge() {
    const r = PF.bodyLog.parse(($('#merge-in') || {}).value);
    mem.merge = r;
    const out = $('#merge-out');
    if (!out) return;
    out.innerHTML = `${r.entries.length ? `<div class="stack s"><b>${r.entries.length}개 기록으로 읽었어요</b>${r.entries.map((en) => `<div class="logrow"><div class="stack s"><span class="row"><b>${e(en.date)}</b><span class="pill ${BS[PF.bodyLog.status(en)]}">${e(PF.bodyLog.statusLabel[PF.bodyLog.status(en)])}</span><span class="tiny">${e(C.bodyMethods[en.method].label)}${en.source ? ' · ' + e(en.source) : ''}</span></span><span class="vals">${Object.entries(en.values).map(([k, v]) => `${e(C.body[k].label)} ${PF.fmt(v)}`).join(' · ')}</span></div></div>`).join('')}</div>` : ''}
      ${r.problems.length ? `<div class="banner warn"><span>${r.problems.slice(0, 12).map(e).join('<br>')}</span></div>` : ''}
      ${r.entries.length ? '<button class="btn" data-act="merge-apply">이 기록들 넣기</button>' : ''}`;
  }

  async function onClick(ev) {
    const from = ev.target.closest('a[data-from]');
    if (from) mem.back = from.dataset.from;
    const plain = !(ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button > 0); /* 새 탭으로 열기는 브라우저에 맡긴다 */
    const bk = ev.target.closest('a[data-back]');
    if (bk && plain) { ev.preventDefault(); NAV.back(bk.getAttribute('href')); return; }
    /* 본문 바로가기가 바로 앞 화면을 가리키면 뒤로가기로 — 내 치수 ⇄ 내 스타일처럼 오가도 기록이 쌓이며 돌지 않게 */
    const sc = ev.target.closest('#view a[href^="#"]:not([data-act]):not([target])');
    if (sc && plain && NAV.shortcut(sc.getAttribute('href'))) { ev.preventDefault(); return; }
    const nv = ev.target.closest('.nav a, .brand');
    if (nv && nv.getAttribute('href') === (location.hash || '#home')) { ev.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; } /* 지금 탭을 다시 누르면 맨 위로 */
    const b = ev.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    const v = b.dataset.v;
    const o = ctx.o;
    switch (a) {
      case 'body-save': saveBody(); break;
      case 'body-cancel': mem.bodyIn = null; closeSheet(); toast('저장하지 않았어요 — 기록은 그대로예요'); break;
      case 'body-paste-open': { const el = $('#body-paste'); const t = el ? el.value : ''; if (el) el.value = ''; if (!t.trim()) { toast('받은 링크를 붙여 넣어 주세요'); if (el) el.focus(); break; } await takeBody(t); } break;
      case 'body-goto-merge': ev.preventDefault(); { const ta = $('#merge-in'); if (ta) { ta.scrollIntoView({ block: 'center' }); ta.focus(); } } break;
      case 'body-link-make': await makeBodyLink(); break;
      case 'body-link-hide': mem.bodyLink = null; render(); break;
      case 'body-link-copy': toast(mem.bodyLink && (await copy(mem.bodyLink.link)) ? '복사했어요 — 나에게만 보내세요' : '복사가 안 됐어요'); break;
      case 'body-link-share': if (mem.bodyLink) { try { await navigator.share({ title: '핀핏 내 치수', url: mem.bodyLink.link }); } catch (x) { /* 취소 */ } } break;
      case 'example-load': S.seenIntro = true; PF.store.addExample(S, EX); commit(true); toast('예시 자료를 넣었어요 — 「예시」 표시가 붙어 있어요'); break;
      case 'example-clear': if (confirm('예시 표시가 붙은 몸 치수·옷·후보·의뢰를 모두 지울까요? 내가 넣은 기록은 그대로예요.')) { PF.store.clearExample(S); commit(true); toast('예시를 지웠어요'); } break;
      case 'sex': S.me.sex = v; commit(true); break;
      case 'pref': S.me.fitPref[b.dataset.g] = v; commit(true); break;
      case 'adjust-reset': if (confirm('후기로 옮긴 몸 기준 보정을 0으로 되돌릴까요?')) { S.me.fitAdjust = { top: {}, bottom: {} }; commit(true); } break;
      /* 홈 · 상품 */
      case 'feed-cat': mem.feedCat = v; $$('[data-act="feed-cat"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === v)); refreshLive(); break;
      case 'paste-import': {
        const ta = $('#paste-in');
        let text = ta ? ta.value : '';
        if (!text.trim() && navigator.clipboard && navigator.clipboard.readText) { try { text = await navigator.clipboard.readText(); if (ta) ta.value = text; } catch (err) { /* 권한 없음 — 직접 붙여넣기 */ } }
        if (!text.trim()) { toast('상품 링크나 공유 문구를 붙여 넣어 주세요'); if (ta) ta.focus(); break; }
        const items = PF.imp.fromText(text, malls(), FEED.items);
        if (!items.length) { toast('상품 링크를 못 찾았어요 — https:// 로 시작하는 주소가 있어야 해요'); break; }
        if (ta) ta.value = '';
        importSheet(items, '붙여 넣은 글');
      } break;
      case 'imp-save': saveImported(); break;
      case 'item-like': {
        ev.preventDefault();
        const fid = b.dataset.feed;
        const item = fid ? feedCand(fid) : S.candidates.find((x) => x.id === b.dataset.id);
        if (!item) break;
        const have = savedOf(item);
        if (have) { if (have.status === 'bought') { toast('이미 산 상품이에요 — 옷장에 있어요'); break; } S.candidates = S.candidates.filter((x) => x !== have); commit(); toast('담기를 뺐어요'); }
        else { saveFeed(item); commit(); toast('담았어요 — 홈 「담은 상품」에 있어요'); }
        if ((location.hash || '').startsWith('#item/') && have) { location.hash = fid ? '#feed/' + fid : '#home'; break; }
        render();
      } break;
      case 'size': mem.sel[b.dataset.id] = v; refreshLive(); break;
      /* 내 스타일 */
      case 'style-pick': { const i = v.indexOf(':'); const arr = mem.sd[v.slice(0, i)]; const x = v.slice(i + 1); const j = arr.indexOf(x); if (j >= 0) arr.splice(j, 1); else arr.push(x); b.setAttribute('aria-pressed', j < 0); refreshLive(); } break;
      case 'style-fit': mem.sd.fit = v; $$('[data-act="style-fit"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === v)); refreshLive(); break;
      case 'style-budget': { mem.sd.budget = +v || null; $$('[data-act="style-budget"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === v)); const inp = $('#style-budget'); if (inp) inp.value = +v || ''; refreshLive(); } break;
      case 'style-ex': { const cur = mem.sd.text.trim(); mem.sd.text = (cur ? cur + ', ' : '') + v; const ta = $('#style-text'); if (ta) ta.value = mem.sd.text; refreshLive(); } break;
      case 'style-save': Object.assign(S.style, styleFields(mem.sd), { savedAt: PF.now() }); mem.sEdit = null; commit(true); { const sum = $('#style-sum'); if (sum) sum.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0); } toast(PF.style.isSet(S.style) ? '내 스타일을 저장했어요' : '비운 채로 저장했어요'); break;
      case 'style-reset': if (confirm('내 스타일 설정(글·칩·예산·빼기)을 모두 비울까요? 좋아요·관심없음 기록은 그대로예요.')) { Object.assign(S.style, styleFields(PF.style.blank()), { savedAt: '' }); mem.sd = styleFields(S.style); mem.sEdit = null; commit(true); toast('초기화했어요'); } break;
      case 'style-edit': mem.sEdit = true; render(); { const ta = $('#style-text'); if (ta) ta.focus({ preventScroll: true }); } break;
      case 'style-fold': if (styleDirty() && !confirm('저장 안 한 변경을 버리고 접을까요?')) break; mem.sd = styleFields(S.style); mem.sEdit = false; render(); break;
      case 'style-like': { const fb = S.style.fb; const k = b.dataset.k; if (fb[k] === 'like') delete fb[k]; else fb[k] = 'like'; commit(); toast(fb[k] ? '좋아요 — 비슷한 상품을 위로 올려요' : '좋아요를 취소했어요'); } break;
      case 'style-pass': S.style.fb[b.dataset.k] = 'pass'; commit(); toast('관심없음 — 아래 「관심없음」에서 되돌릴 수 있어요'); break;
      case 'style-undo': delete S.style.fb[b.dataset.k]; commit(); toast('되돌렸어요'); break;
      case 'style-fb-clear': if (confirm('좋아요·관심없음 기록을 모두 지울까요? 스타일 설정은 그대로예요.')) { S.style.fb = {}; commit(); } break;
      case 'style-more': mem.sMore = true; refreshLive(); break;
      case 'near-more': mem.nMore = true; refreshLive(); break;
      case 'fit-default': mem.fitDefault = true; render(); toast('기본 핏으로 계산해요 — 「내 치수」 설정은 그대로예요'); break;
      case 'fit-style': mem.fitDefault = false; render(); toast('내 스타일 핏을 다시 적용했어요'); break;
      case 'chart-force': mem.chartIn.force = v; refreshLive(); break;
      case 'chart-save': {
        const item = ctx.item; const d = mem.chartIn;
        if (!d || !d.text.trim()) { toast('사이즈표를 붙여 넣어 주세요'); break; }
        const p = PF.fit.parseChart(d.text, PF.fit.groupOf(item.cat), d.force);
        if (p.error) { toast(p.error); break; }
        const c = ctx.c || saveFeed(item);
        c.chartText = d.text.slice(0, 1500); c.srcKind = c.srcKind === 'feed' ? 'feed' : 'paste';
        if (p.kind === 'body') { c.bodyChart = { keys: p.keys, sizes: p.sizes }; c.sizes = []; } else { c.sizes = p.sizes; c.chartKind = p.kind; c.derived = p.derived || []; c.bodyChart = null; }
        mem.chartIn = null; commit(); location.hash = '#item/' + c.id; render(); toast('표를 읽어 사이즈를 견줬어요');
      } break;
      case 'item-bought': case 'item-order': {
        const item = ctx.item;
        const c = ctx.c || saveFeed(item);
        const fc = ctx.fc || fitCtx(item, false);
        const r = c.sizes && c.sizes.length ? PF.fit.recommend(fc.state, c) : null;
        const rb = !r && c.bodyChart ? PF.fit.recommendBody(S, c) : null;
        const label = mem.sel[item.id] || mem.sel[c.id] || (r && r.best ? r.best.label : rb && rb.best ? rb.best.label : c.sizes && c.sizes[0] ? c.sizes[0].label : '');
        const s = (c.sizes || []).find((x) => x.label === label) || { label, values: {} };
        const g = garmentFrom(c, s, { example: !!c.example });
        c.status = 'bought'; c.boughtSize = label; c.closetId = g.id;
        if (a === 'item-order') { const silh = silhOf(fc); const goal = silh && mem.silh[item.id] === silh ? silh : ''; const ord = PF.store.newOrder(S, [orderDraft(g, fc.state)], { example: !!c.example, goal }); commit(); location.hash = '#repair/' + ord.id; toast(ord.garments[0].targets.length ? '고칠 곳 초안을 넣었어요 — 확인하고 링크를 만드세요' : '빈 의뢰예요 — 「＋ 고칠 곳」으로 적어요'); }
        else { commit(); location.hash = '#closet/' + g.id; toast('옷장에 넣었어요 — 받으면 직접 재서 고쳐 주세요'); }
      } break;
      case 'nc-force': ctx.nc.force = v; refreshLive(); break;
      case 'nc-save': case 'nc-manual': {
        const d = ctx.nc;
        if (a === 'nc-save' && !(d.parsed && (d.parsed.sizes || []).length)) { toast('사이즈표를 먼저 붙여 넣어 주세요 (또는 「표 없이 담기」)'); break; }
        const mall = PF.imp.mallOf(d.url, malls());
        const c = { id: PF.uid(10), name: d.name.trim() || '이름 없는 상품', brand: '', shop: d.shop.trim() || (mall ? mall.name : PF.host(PF.safeUrl(d.url))), mallId: mall ? mall.id : '', url: PF.safeUrl(d.url), img: '', cat: d.cat, price: null, status: 'open', note: '', srcKind: 'paste', importedAt: PF.now(), createdAt: PF.now(),
          chartText: a === 'nc-save' ? d.chart.slice(0, 1500) : '', chartKind: null, sizes: [], bodyChart: null, derived: [] };
        if (a === 'nc-save') { const p = d.parsed; if (p.kind === 'body') c.bodyChart = { keys: p.keys, sizes: p.sizes }; else { c.sizes = p.sizes; c.chartKind = p.kind; c.derived = p.derived || []; } }
        S.candidates.unshift(c); mem.newCand = null; commit(); location.hash = '#item/' + c.id;
      } break;
      case 'cs-add': ctx.c.sizes.push({ label: '', values: {} }); commit(true); $$('details.card').forEach((x) => { if (x.querySelector('[data-cl]') || x.querySelector('[data-act="cs-add"]')) x.open = true; }); break;
      case 'cs-del': ctx.c.sizes.splice(+b.dataset.i, 1); commit(true); $$('details.card').forEach((x) => { if (x.querySelector('[data-act="cs-add"]')) x.open = true; }); break;
      case 'cand-drop': ctx.c.status = 'dropped'; commit(true); break;
      case 'cand-reopen': ctx.c.status = 'open'; commit(true); break;
      case 'cand-del': if (confirm('이 상품을 지울까요?')) { S.candidates = S.candidates.filter((x) => x !== ctx.c); commit(); location.hash = '#home'; } break;
      /* 쇼핑몰 */
      case 'bm-click': ev.preventDefault(); toast('이 단추는 즐겨찾기 막대로 끌어다 놓아 쓰는 거예요 — 몰 화면에서 눌러 주세요'); break;
      case 'bm-copy': toast((await copy(PF.bookmarklet(BASE))) ? '코드를 복사했어요 — 북마크 주소에 붙여 넣으세요' : '복사가 안 됐어요'); break;
      case 'mall-fav': { const f = favIds().slice(); const i = f.indexOf(b.dataset.id); if (i >= 0) f.splice(i, 1); else f.push(b.dataset.id); S.malls.fav = f; commit(true); } break;
      case 'mall-hide': S.malls.hidden = (S.malls.hidden || []).concat(b.dataset.id); commit(true); break;
      case 'mall-unhide': S.malls.hidden = (S.malls.hidden || []).filter((x) => x !== b.dataset.id); commit(true); break;
      case 'mall-up': { const ids = shown().map((m) => m.id); const i = ids.indexOf(b.dataset.id); if (i > 0) { [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; S.malls.order = ids.concat((S.malls.hidden || [])); commit(true); } } break;
      case 'mall-add': {
        const name = ($('#cm-name').value || '').trim().slice(0, 20); const home = PF.safeUrl($('#cm-home').value);
        const sraw = ($('#cm-search').value || '').trim(); const search = sraw && sraw.includes('{q}') && PF.safeUrl(sraw.replace('{q}', 'x')) ? sraw.slice(0, 300) : '';
        if (!name || !home) { toast('이름과 첫 화면 주소(https://…)를 넣어 주세요'); break; }
        if (sraw && !search) { toast('검색 주소에는 찾을 말 자리 {q}가 있어야 해요'); break; }
        S.malls.custom.push({ id: 'c-' + PF.uid(6), name, home, search, about: PF.host(home), hosts: [PF.host(home)], custom: true, list: false });
        commit(true); toast(`${name}을(를) 넣었어요`);
      } break;
      case 'mall-del': S.malls.custom = S.malls.custom.filter((m) => m.id !== b.dataset.id); commit(true); break;
      /* 내 치수 */
      case 'log-new': logSheet(null); break;
      case 'log-edit': logSheet((S.me.bodyLog || []).find((x) => x.id === b.dataset.id)); break;
      case 'log-save': {
        const values = {};
        $$('[data-le]').forEach((i) => { if (i.value.trim()) values[i.dataset.le] = i.value; });
        const probs = [];
        const en = PF.bodyLog.clean({ date: $('#le-date').value, method: $('#le-method').value, source: $('#le-source').value, note: $('#le-note').value, values }, probs, '이 기록');
        if (!en) { toast(probs[0] || '넣을 값이 없어요'); break; }
        const id = b.dataset.id;
        if (id) { const i = S.me.bodyLog.findIndex((x) => x.id === id); if (i >= 0) { en.id = id; S.me.bodyLog[i] = en; } }
        else S.me.bodyLog.push(en);
        closeSheet(); commit(true); toast(probs.length ? probs[0] : '저장했어요');
      } break;
      case 'log-del': if (confirm('이 치수 기록을 지울까요?')) { S.me.bodyLog = S.me.bodyLog.filter((x) => x.id !== b.dataset.id); closeSheet(); commit(true); } break;
      case 'merge-read': readMerge(); break;
      case 'merge-apply': { if (!mem.merge) break; const r = PF.bodyLog.merge(S.me, mem.merge.entries); mem.merge = null; commit(true); toast(`${r.added}개 기록을 넣었어요${r.skipped ? ` · ${r.skipped}개는 이미 있어 건너뜀` : ''}`); } break;
      /* 옷장 */
      case 'garment-new': { const g = { id: PF.uid(10), name: '', cat: 'shirt', brand: '', size: '', url: '', values: {}, feel: {}, comfort: false, note: '', createdAt: PF.now() }; S.closet.unshift(g); commit(); location.hash = '#closet/' + g.id; setTimeout(() => { const i = $('[data-g="name"]'); if (i) i.focus(); }, 30); } break;
      case 'garment-del': if (confirm(`「${ctx.g.name || '이름 없는 옷'}」을 옷장에서 지울까요? 이미 만든 수선 의뢰에는 그대로 남아요.`)) { S.closet = S.closet.filter((x) => x !== ctx.g); commit(); location.hash = '#closet'; } break;
      case 'garment-order': case 'closet-order': {
        const g = a === 'closet-order' ? S.closet.find((x) => x.id === ($('#closet-order-g') || {}).value) : ctx.g;
        if (!g) { toast('옷을 골라 주세요'); break; }
        const ord = PF.store.newOrder(S, [orderDraft(g)], { example: !!g.example });
        commit(); location.hash = '#repair/' + ord.id;
        toast(ord.garments[0].targets.length ? '초안을 넣었어요 — 완성 치수와 요청 글을 확인하세요' : '빈 의뢰예요 — 「＋ 고칠 곳」으로 적어요');
      } break;
      /* 수선 */
      case 'order-add-garment': { if (PF.store.garmentsLocked(o)) { toast('보낸 링크가 살아 있어 옷 구성은 잠겨 있어요'); break; } const g = S.closet.find((x) => x.id === $('#add-g').value); if (g) { const dr = orderDraft(g); PF.store.addGarment(o, g, dr.targets, dr.cautions); markEdited(o); commit(true); } } break;
      case 'order-rm-garment': if (PF.store.garmentsLocked(o)) { toast('보낸 링크가 살아 있어 옷 구성은 잠겨 있어요'); break; } if (confirm('이 옷을 의뢰에서 뺄까요?')) { o.garments.splice(+b.dataset.gi, 1); markEdited(o); commit(true); } break;
      case 'order-unlock': if (confirm('지금 링크를 회수하고 옷 구성을 바꿀까요? 그 링크로 오는 회신은 더 받지 않고, 고친 뒤 새 링크(새 열쇠)를 다시 보내야 해요.')) { PF.store.revoke(o, 'changed'); delete mem.links[o.id]; commit(true); toast('링크를 회수했어요 — 옷을 넣거나 뺄 수 있어요'); } break;
      case 'target-add': { const g = o.garments[+b.dataset.gi]; const first = PF.fit.areas(PF.fit.groupOf(g.snap.cat))[0][0]; g.targets.push({ area: first, from: g.snap.values[first] != null ? g.snap.values[first] : null, to: null, how: '' }); markEdited(o); commit(true); } break;
      case 'target-del': o.garments[+b.dataset.gi].targets.splice(+b.dataset.ti, 1); markEdited(o); commit(true); break;
      case 'order-preview': { const probs = PF.store.validateOrder(o); sheet(`<header><h2>수선사가 보는 화면</h2><button class="iconbtn" data-act="sheet-close" aria-label="닫기">✕</button></header>${probs.length ? `<div class="banner bad"><span><b>이대로는 링크를 못 만들어요</b><br>${probs.map(e).join('<br>')}</span></div>` : ''}<p class="tiny">링크에 담기는 것이 이것뿐이에요. 내 메모·다른 옷·다른 의뢰·후기·지난 회신은 들어가지 않아요.</p>${PF.orderSheet(PF.store.orderPayload(S, o))}`); } break;
      case 'order-link': try { mem.links[o.id] = await PF.store.shareLink(S, o, BASE); o.editedAfterShare = false; commit(true); toast('링크·QR을 만들었어요 — 수선사에게 직접 보내세요'); } catch (err) { toast('링크를 못 만들었어요: ' + err.message); const pb = $('[data-live="oprob"]'); if (pb) pb.scrollIntoView({ block: 'center' }); } break;
      case 'copy-link': toast((await copy(mem.links[o.id])) ? '복사했어요' : '복사가 안 됐어요 — 글을 길게 눌러 복사하세요'); break;
      case 'share-link': try { await navigator.share({ title: '수선 의뢰서', text: `${o.title} 수선 의뢰서예요.`, url: mem.links[o.id] }); } catch (err) { /* 공유 창을 닫은 것 */ } break;
      case 'revoke': if (confirm('이 링크를 회수할까요? 이 링크로 오는 회신은 더 받지 않아요.')) { PF.store.revoke(o); delete mem.links[o.id]; commit(true); } break;
      case 'reply-paste': { const ta = b.closest('.stack').querySelector('textarea'); const r = await PF.store.applyReply(S, ta.value); if (r.ok) { commit(true); } toast(r.msg); } break;
      case 'receive': if (confirm(o.status === 'done' ? '옷을 받았다고 표시할까요?' : '수선사가 아직 「완료」를 보내지 않았어요. 그래도 받았다고 표시할까요?')) { PF.store.receive(o); commit(true); } break;
      case 'rate': { const d = mem.review[o.id]; d.per[b.dataset.k] = d.per[b.dataset.k] === v ? undefined : v; $$(`[data-act="rate"][data-k="${b.dataset.k}"]`).forEach((x) => x.setAttribute('aria-pressed', d.per[b.dataset.k] === x.dataset.v)); } break;
      case 'stars': mem.review[o.id].overall = +v; $$('[data-act="stars"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === v)); break;
      case 'review-submit': {
        const d = mem.review[o.id];
        const per = Object.entries(d.per).filter(([, r]) => r).map(([k, r]) => { const [gi, area] = k.split('.'); return { gi: +gi, area, rating: r }; });
        if (!per.length && !d.overall) { toast('한 곳이라도 골라 주세요'); break; }
        const ch = PF.store.review(S, o, { overall: d.overall, memo: d.memo, per });
        delete mem.review[o.id]; commit(true); toast(ch && ch.length ? `다음 추천에 ${ch.length}곳 반영했어요` : '후기를 남겼어요');
      } break;
      case 'order-cancel': if (confirm('이 의뢰를 취소할까요? 기록은 남아요.')) { PF.store.push(o, 'me', 'canceled', '의뢰 취소'); if (o.share) PF.store.revoke(o); commit(true); } break;
      case 'order-del': if (confirm(`「${o.title}」 의뢰를 지울까요? 되돌릴 수 없어요.`)) { S.orders = S.orders.filter((x) => x !== o); commit(); location.hash = '#repair'; } break;
      /* 설정 */
      case 'backup-export': {
        const pass = $('#bk-pass').value;
        const text = await PF.store.exportBackup(S, pass);
        const blob = new Blob([text], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const aa = document.createElement('a');
        const dt = new Date();
        aa.href = url; aa.download = `pinfit-backup-${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}.json`;
        document.body.appendChild(aa); aa.click(); aa.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
        toast(pass ? '암호 백업 파일을 내보냈어요' : '백업 파일을 내보냈어요 (암호 없음)');
      } break;
      case 'backup-import': {
        const f = $('#bk-file').files[0];
        if (!f) { toast('백업 파일을 골라 주세요'); break; }
        try {
          const st = await PF.store.readBackup(await f.text(), $('#bk-pass2').value);
          if (!confirm(`백업(옷 ${st.closet.length} · 담은 상품 ${st.candidates.length} · 의뢰 ${st.orders.length})으로 이 기기 기록(옷 ${S.closet.length} · 담은 상품 ${S.candidates.length} · 의뢰 ${S.orders.length})을 바꿀까요?`)) break;
          S = st; commit(true); toast('백업을 불러왔어요');
        } catch (err) { toast(err.message); }
      } break;
      case 'sheet-close': closeSheet(); break;
    }
  }
  /* 옷 한 벌 → 의뢰 초안: 고칠 곳은 수선으로 맞출 수 있는 곳만, 범위를 넘는 곳은 「주의할 점」에 상담 요청으로 */
  function orderDraft(g, state) {
    if (g.comfort) return { item: g, targets: [], cautions: '' };
    const ev = PF.fit.evaluate(state || S, g.cat, g.values);
    return { item: g, targets: PF.fit.draftTargets(ev), cautions: PF.fit.consultNote(ev) };
  }
  function garmentFrom(c, s, extra) {
    const values = {};
    for (const [k, v] of Object.entries(s.values || {})) if (PF.num(v) != null) values[k] = { v: PF.num(v), src: 'listed' };
    const g = Object.assign({ id: PF.uid(10), name: c.name, cat: c.cat, brand: c.brand || c.shop || '', size: s.label, url: c.url || '', img: imgSrc(c.img), values, feel: {}, comfort: false, note: Object.keys(values).length ? '쇼핑몰 표기 치수 — 받으면 직접 재서 고치기' : '사이즈표 없음 — 받으면 직접 재서 넣기', createdAt: PF.now() }, extra || {});
    S.closet.unshift(g);
    return g;
  }

  /* ── 시작 ── */
  async function boot() {
    const styleData = fetch('data/style.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    try {
      [C, EX, FEED, MALLS] = await Promise.all(['data/config.json', 'data/example.json', 'data/feed.json', 'data/malls.json'].map((u) => fetch(u, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); })));
    } catch (err) {
      view.innerHTML = `<div class="card"><h2>기준표를 못 읽었어요</h2><p class="fine">${e(err.message)} — 인터넷 연결을 보고 새로고침해 주세요.</p></div>`;
      return;
    }
    PF.fit.init(C);
    const sj = await styleData;
    if (sj) { try { PF.style.init(sj); } catch (err) { console.error(err); } }
    S = PF.store.load();
    const ok = PF.ls.put('pinfit.probe', 1);
    const sv = $('#saved');
    if (!ok && sv) { sv.className = 'saved bad'; sv.textContent = '이 브라우저는 저장을 막아요 — 닫으면 사라져요'; }
    else if (sv && S.updatedAt) sv.innerHTML = `<span class="sv-w">저장됨 </span>${e(PF.date(S.updatedAt).split(' ').pop())}`;
    if (PF.easy && PF.easy.mount) PF.easy.mount(view);
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; /* 뒤로·앞으로 때 브라우저가 먼저 스크롤을 옮기면 떠나는 화면의 자리를 못 잰다 — 자리는 render 가 되찾는다 */
    window.addEventListener('hashchange', route);
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    /* 몰 사진을 못 불러오면 옷 모양 그림으로 */
    document.addEventListener('error', (ev) => {
      const t = ev.target;
      if (t && t.tagName === 'IMG' && t.dataset.fallback) { t.dataset.fallback = ''; const ph = document.createElement('div'); ph.className = 'ph'; ph.innerHTML = PF.preview('shirt', {}, [], { label: '사진을 못 불러왔어요' }); t.replaceWith(ph); }
    }, true);
    window.addEventListener('storage', (ev) => { if (ev.key === PF.store.KEY) { S = PF.store.load(); render(); toast('다른 창에서 바뀐 기록을 불러왔어요'); } });
    route();
  }
  boot();
})();
