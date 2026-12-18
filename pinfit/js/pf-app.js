/* 핀핏 — 내 화면(본인용). 내 몸 · 옷장 · 고르기 · 수선 · 몰(시제품) · 설정.
   기록은 이 기기에만(pf-store). 수선사와는 의뢰 한 건짜리 암호 링크로만 오간다. */
(function () {
  const PF = window.PF;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const e = PF.esc;
  const BASE = new URL('./', location.href).href;
  const view = $('#view');
  let C, EX, SHOP, S;
  let LIVE = {};
  let ctx = {};
  const mem = { newCand: null, links: {}, review: {}, backupText: null };

  /* ── 공통 조각 ── */
  const srcPill = (src) => {
    if (!src) return '<span class="pill">비어 있음</span>';
    const t = C.srcLabels[src] || src;
    const cls = src === 'measured' || src === 'tailor' ? 'good' : src === 'estimated' ? 'warn' : src === 'example' ? 'ex' : 'brass';
    return `<span class="pill ${cls}">${e(t)}</span>`;
  };
  const exPill = (x) => (x && x.example ? '<span class="pill ex">예시</span>' : '');
  const stLabel = (st) => (C.orderStatus[st] || { label: st }).label;
  const stCls = (st) => ({ draft: '', shared: 'brass', accepted: 'brass', working: 'brass', question: 'warn', done: 'good', received: 'good', reviewed: 'ink', canceled: '' }[st] || '');
  const confPill = (c) => `<span class="pill ${c === 'high' ? 'good' : c === 'medium' ? 'warn' : 'bad'}">${PF.fit.confLabel[c]}</span>`;
  const thumb = (cat, values) => PF.preview(cat, values || {}, [], { label: PF.fit.catLabel(cat) });
  const catOptions = (sel) => Object.entries(C.categories).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${e(v.label)}</option>`).join('');
  const backLink = (href, txt) => `<a class="iconbtn" style="align-self:flex-start" href="${href}">← ${e(txt)}</a>`;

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
    const f = bg.querySelector('button, a, input, textarea');
    if (f) f.focus();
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
      el.textContent = ok ? `저장됨 ${PF.date(S.updatedAt).split(' ').pop()}` : '이 브라우저에 저장 못 함 — 설정에서 백업하세요';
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
    syncBodyHints();
  }
  function navDots() {
    const need = S.orders.some((o) => ['done', 'question', 'received'].includes(o.status));
    const d = $('#nav-repair .dot');
    if (d) d.hidden = !need;
  }

  /* ── 길찾기 ── */
  function route() {
    const h = location.hash || '#fit';
    if (h.startsWith('#r=')) return takeReply(h);
    render();
  }
  function render() {
    LIVE = {};
    ctx = {};
    const parts = (location.hash || '#fit').slice(1).split('/').map(decodeURIComponent);
    const [v, id] = parts;
    const tab = { fit: 'fit', closet: 'closet', pick: 'pick', repair: 'repair', shop: 'shop' }[v] || '';
    $$('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.tab === tab));
    let html;
    try {
      if (v === 'closet') html = id ? viewGarment(id) : viewCloset();
      else if (v === 'pick') html = id === 'new' ? viewNewCand() : id ? viewCand(id) : viewPick();
      else if (v === 'repair') html = id ? viewOrder(id) : viewRepair();
      else if (v === 'shop') html = id ? viewProduct(id) : viewShop();
      else if (v === 'settings') html = viewSettings();
      else html = viewFit();
    } catch (err) {
      html = `<div class="card"><h2>화면을 그리다 멈췄어요</h2><p class="fine">${e(err.message)}</p><a class="btn ghost" href="#fit">처음 화면</a></div>`;
      console.error(err);
    }
    view.innerHTML = html;
    refreshLive();
    navDots();
    const t = document.title.split(' · ').pop();
    document.title = (view.querySelector('h1') ? view.querySelector('h1').textContent + ' · ' : '') + t;
  }

  /* ════════ 내 핏 (첫 화면) ════════ */
  function nextStep() {
    const body = S.me.body;
    const has = (k) => body[k] && PF.num(body[k].v) != null;
    const act = S.orders.find((o) => o.status === 'question') || S.orders.find((o) => o.status === 'done') || S.orders.find((o) => o.status === 'received');
    if (act) {
      const t = { question: ['수선사가 물어본 게 있어요', '의뢰를 열어 메모를 확인하세요'], done: ['수선이 끝났대요', '옷을 받았으면 「받음」을 눌러 주세요'], received: ['받은 옷 후기를 남겨 주세요', '다음 추천이 내 몸에 더 맞춰져요'] }[act.status];
      return { title: t[0], text: `「${act.title}」 — ${t[1]}`, href: `#repair/${act.id}`, btn: '의뢰 열기' };
    }
    if (!has('height') || !has('weight')) return { title: '키와 몸무게부터', text: '둘만 있어도 나머지 치수를 대강 짐작해요(추정으로 표시).', href: '#fit/body', btn: '아래에 넣기', local: true };
    if (!S.closet.some((g) => g.comfort)) return { title: '가장 편한 옷 한 벌을 재 주세요', text: '실제로 편한 옷의 단면이 가장 믿을 만한 기준이에요.', href: '#closet', btn: '옷장 열기' };
    const open = S.candidates.filter((c) => c.status === 'open');
    if (open.length) return { title: `살까 고민 중인 옷 ${open.length}벌`, text: '사이즈별로 내 기준과 견준 결과를 보세요.', href: '#pick', btn: '후보 비교' };
    return { title: '사고 싶은 옷이 생기면', text: '쇼핑몰 링크와 사이즈표를 붙여 넣으면 맞는 사이즈를 골라 드려요.', href: '#pick/new', btn: '후보 넣기' };
  }

  function viewFit() {
    const first = !S.seenIntro && !S.closet.length && !Object.keys(S.me.body).length;
    let h = '';
    if (first) {
      h += `<section class="card ink"><span class="eyebrow">PINFIT · 내 몸에 맞는 옷</span><h1>내 치수로 옷을 고르고, 수선까지 한 번에</h1>
        <p class="sub">몸 치수와 편한 옷의 단면으로 다른 쇼핑몰 옷의 사이즈를 고르고, 고칠 곳은 수선사에게 링크 하나로 맡겨요. 기록은 이 기기에만 남아요.</p>
        <div class="row"><button class="btn brass" data-act="start-own">내 치수로 시작</button><button class="btn ghost" data-act="example-load">예시로 둘러보기</button></div></section>`;
    }
    if (PF.store.hasExample(S)) h += exBanner();
    const n = nextStep();
    h += `<section class="card accent"><span class="eyebrow">지금 할 일</span><h2>${e(n.title)}</h2><p class="fine">${e(n.text)}</p>
      <a class="btn" style="align-self:flex-start" href="${n.local ? '#fit' : n.href}" ${n.local ? 'data-act="focus-body"' : ''}>${e(n.btn)}</a></section>`;
    const active = S.orders.filter((o) => !['reviewed', 'canceled'].includes(o.status));
    if (active.length) {
      h += `<section class="card"><div class="row between"><h2>진행 중인 수선</h2><a href="#repair">전체</a></div><div class="list">${active.slice(0, 4).map(orderItem).join('')}</div></section>`;
    }
    h += bodyCard() + prefCard();
    return h;
  }
  function exBanner() {
    return `<div class="banner"><span class="grow"><b>예시 자료</b>가 섞여 있어요 — 「예시」 표시가 붙은 것은 실제 내 치수가 아니에요.</span><button class="btn sm ghost" data-act="example-clear">예시 지우기</button></div>`;
  }

  function bodyCard() {
    const rows = Object.entries(C.body).map(([k, d]) => {
      const m = S.me.body[k];
      const unit = d.unit || 'cm';
      return `<div class="mrow"><label class="lab" for="b-${k}"><b>${e(d.label)}</b> <small>${e(d.how)}</small></label>
        <input id="b-${k}" type="number" inputmode="decimal" step="0.5" min="0" data-body="${k}" value="${m && PF.num(m.v) != null ? PF.fmt(m.v) : ''}" aria-label="${e(d.label)} ${unit}">
        <span class="src" data-src="${k}"></span></div>`;
    }).join('');
    const sex = S.me.sex || 'x';
    return `<section class="card" id="body"><div class="row between"><h2>몸 실측 <span class="tiny">둘레 · cm</span></h2></div>
      <p class="fine">줄자로 몸을 잰 값이에요. <b>옷 단면(펴서 잰 폭)과 다릅니다</b> — 옷 치수는 옷장에 넣어요. 빈칸은 키·몸무게로 짐작한 값을 흐리게 보여 줘요(추정).</p>
      <div class="row"><span class="tiny">짐작 기준</span><div class="seg" role="group" aria-label="짐작 기준">${[['m', '남성 체형'], ['f', '여성 체형'], ['x', '안 정함']].map(([k, l]) => `<button data-act="sex" data-v="${k}" aria-pressed="${sex === k}">${l}</button>`).join('')}</div></div>
      <div>${rows}</div></section>`;
  }
  function syncBodyHints() {
    for (const inp of $$('input[data-body]')) {
      const k = inp.dataset.body;
      const b = PF.fit.body(S.me, k);
      const m = S.me.body[k];
      inp.placeholder = b && b.src === 'estimated' ? `추정 ${PF.fmt(b.v)}` : '';
      const sp = document.querySelector(`[data-src="${k}"]`);
      if (sp) sp.innerHTML = m && PF.num(m.v) != null ? srcPill(m.src) : b ? srcPill('estimated') : srcPill(null);
    }
  }
  function prefCard() {
    const groups = Object.entries(C.groups).map(([g, label]) => {
      const cur = S.me.fitPref[g] || 'regular';
      const comf = S.closet.filter((x) => x.comfort && PF.fit.groupOf(x.cat) === g);
      return `<div class="stack s"><div class="row between"><b>${e(label)}</b>
        <div class="seg" role="group" aria-label="${e(label)} 핏">${Object.entries(C.fitPrefs).map(([k, l]) => `<button data-act="pref" data-g="${g}" data-v="${k}" aria-pressed="${cur === k}">${e(l)}</button>`).join('')}</div></div>
        <p class="tiny">${comf.length ? `기준 옷: ${comf.map((x) => `<a href="#closet/${x.id}">「${e(x.name)}」</a>${exPill(x)}`).join(' ')} — 편한 옷이 있으면 이 옷 단면이 먼저, 위 선택은 그 옷에 없는 부위에만 써요.` : '편한 옷이 아직 없어서 몸 치수 + 기본 여유로 견줘요. 옷장에서 편한 옷을 표시하면 그 옷이 기준이 돼요.'}</p></div>`;
    }).join('<div class="hr"></div>');
    LIVE.adjust = () => {
      const list = [];
      for (const [g, m] of Object.entries(S.me.fitAdjust || {})) for (const [a, v] of Object.entries(m || {})) if (v) list.push(`${C.groups[g]} ${(PF.fit.areaDef(g, a) || {}).label || a} ${PF.sign(v)}cm`);
      return list.length ? `<p class="fine">후기로 배운 보정: ${e(list.join(' · '))}</p><button class="btn sm ghost" data-act="adjust-reset">보정 되돌리기</button>` : '<p class="tiny">후기를 남기면 몸 기준 여유가 조금씩 옮겨져요(한 번에 둘레 2cm · 길이 1cm).</p>';
    };
    return `<section class="card"><h2>편한 옷 기준</h2>${groups}<div class="hr"></div><div data-live="adjust"></div></section>`;
  }

  /* ════════ 옷장 ════════ */
  function viewCloset() {
    let h = `<div class="row between"><div><span class="eyebrow">Closet</span><h1>옷장</h1></div><button class="btn" data-act="garment-new">＋ 옷 넣기</button></div>
      <p class="fine">옷을 바닥에 평평하게 펴고 잰 <b>단면·길이</b>를 넣어요. 「편한 옷」으로 표시한 옷이 추천의 기준이 돼요.</p>`;
    if (PF.store.hasExample(S)) h += exBanner();
    if (!S.closet.length) return h + `<div class="card empty"><p>아직 옷이 없어요. 가장 편하게 입는 셔츠나 바지 한 벌부터 재 보세요.</p><button class="btn" data-act="garment-new">＋ 첫 옷 넣기</button></div>`;
    h += `<section class="card"><h2>수선 맡기기</h2><p class="fine">어느 옷이든 바로 의뢰를 만들 수 있어요. 치수가 없거나 편한 옷이어도 돼요 — 고칠 부위·완성 치수·요청 글은 의뢰에서 직접 적어요.</p>
      <div class="row"><select id="closet-order-g" class="grow" style="width:auto" aria-label="수선 맡길 옷">${S.closet.map((x) => `<option value="${e(x.id)}">${e(x.name || '이름 없는 옷')} (${e(PF.fit.catLabel(x.cat))})</option>`).join('')}</select><button class="btn brass" data-act="closet-order">수선 의뢰 만들기</button></div></section>`;
    for (const [g, label] of Object.entries(C.groups)) {
      const list = S.closet.filter((x) => PF.fit.groupOf(x.cat) === g);
      if (!list.length) continue;
      h += `<section class="card"><h2>${e(label)} <span class="tiny">${list.length}벌</span></h2><div class="list">${list.map((x) => `<a class="item" href="#closet/${x.id}"><span class="thumb">${thumb(x.cat, x.values)}</span><span class="grow"><b>${e(x.name || '이름 없는 옷')}</b><span class="row">${x.comfort ? '<span class="pill good">편한 옷 기준</span>' : ''}<span class="pill">${e(PF.fit.catLabel(x.cat))}${x.size ? ' · ' + e(x.size) : ''}</span>${exPill(x)}</span></span><span class="chev">›</span></a>`).join('')}</div></section>`;
    }
    return h;
  }

  function viewGarment(id) {
    const g = S.closet.find((x) => x.id === id);
    if (!g) return `${backLink('#closet', '옷장')}<div class="card empty"><p>이 옷을 찾을 수 없어요.</p></div>`;
    ctx.g = g;
    const group = PF.fit.groupOf(g.cat);
    const rows = PF.fit.areas(group).map(([a, def]) => {
      const v = (g.values || {})[a] || {};
      const src = v.src || 'measured';
      return `<div class="mrow"><label class="lab" for="gv-${a}"><b>${e(def.label)}</b> <small>${e(def.flat)}${def.kind === 'circ' ? ' · 단면' : ''}</small></label>
        <input id="gv-${a}" type="number" inputmode="decimal" step="0.5" min="0" data-gv="${a}" value="${PF.num(v.v) != null ? PF.fmt(v.v) : ''}">
        <span class="src"><select data-gsrc="${a}" aria-label="${e(def.label)} 값 출처" style="min-height:36px;padding:2px 6px;font-size:12.5px;width:auto">${['measured', 'listed', 'tailor', 'target'].concat(src === 'example' ? ['example'] : []).map((k) => `<option value="${k}"${k === src ? ' selected' : ''}>${C.srcLabels[k]}</option>`).join('')}</select>
        <select data-feel="${a}" aria-label="${e(def.label)} 입어 본 느낌" style="min-height:36px;padding:2px 6px;font-size:12.5px;width:auto"><option value="">느낌 —</option>${[['tight', '끼임·짧음'], ['good', '딱 좋음'], ['loose', '큼·김']].map(([k, l]) => `<option value="${k}"${(g.feel || {})[a] === k ? ' selected' : ''}>${l}</option>`).join('')}</select></span></div>`;
    }).join('');
    LIVE.gpv = () => `<div class="pv">${PF.preview(g.cat, g.values, [], { label: g.name })}</div>`;
    LIVE.gcmp = () => garmentCompare(g);
    LIVE.gorderhint = () => { const ev = PF.fit.evaluate(S, g.cat, g.values); const n = g.comfort ? 0 : PF.fit.draftTargets(ev).length; return n ? `내 기준과 견줘 고칠 곳 ${n}곳을 초안으로 넣어 드려요. 의뢰에서 부위·완성 치수·요청 글을 고칠 수 있어요.` : '자동 초안 없이 빈 의뢰로 시작해요. 의뢰에서 부위·완성 치수(또는 줄일 양)·요청 글을 직접 적어요.'; };
    return `${backLink('#closet', '옷장')}
      <div class="row between"><div><span class="eyebrow">${e(PF.fit.catLabel(g.cat))}</span><h1>${e(g.name || '이름 없는 옷')}</h1></div>${exPill(g)}</div>
      <section class="card accent"><div class="row between"><h2>수선 맡기기</h2><button class="btn brass" data-act="garment-order">수선 의뢰 만들기</button></div><p class="tiny" data-live="gorderhint"></p></section>
      <section class="card"><div class="grid2">
        <label class="field"><span>이름</span><input type="text" data-g="name" value="${e(g.name)}" placeholder="예: 네이비 옥스퍼드 셔츠" maxlength="60"></label>
        <label class="field"><span>종류</span><select data-g="cat">${catOptions(g.cat)}</select></label>
        <label class="field"><span>브랜드</span><input type="text" data-g="brand" value="${e(g.brand || '')}" maxlength="40"></label>
        <label class="field"><span>표기 사이즈</span><input type="text" data-g="size" value="${e(g.size || '')}" maxlength="12"></label></div>
        <label class="field"><span>상품·참고 링크</span><input type="url" data-g="url" value="${e(g.url || '')}" placeholder="https://"></label>
        <label class="check"><input type="checkbox" data-gc ${g.comfort ? 'checked' : ''}><span><b>편한 옷 — 추천 기준으로 쓰기</b><br><span class="tiny">실제로 입어서 편한 옷만 표시하세요. 느낌이 「끼임」이면 기준을 조금 크게, 「큼」이면 조금 작게 잡아요.</span></span></label></section>
      <section class="card"><h2>옷 단면 <span class="tiny">펴서 잰 cm</span></h2><p class="fine">가슴·허리·엉덩이·허벅지는 <b>단면</b>(옆선→옆선 폭)이에요. 둘레가 아니에요. 쇼핑몰 표를 옮겨 적었다면 출처를 「표기」로 두세요.</p><div>${rows}</div></section>
      <section class="card"><h2>모양</h2><div data-live="gpv"></div></section>
      <section class="card" data-live="gcmp"></section>
      <section class="card"><label class="field"><span>메모 (나만 봄)</span><textarea data-g="note" maxlength="500">${e(g.note || '')}</textarea></label>
        <button class="btn danger sm" style="align-self:flex-start" data-act="garment-del">이 옷 지우기</button></section>`;
  }
  function garmentCompare(g) {
    const ev = PF.fit.evaluate(S, g.cat, g.values);
    if (g.comfort) return `<h2>내 기준과 견주기</h2><p class="fine">이 옷이 「편한 옷 기준」이라 다른 옷을 이 옷에 견줘요. ${ev.compared ? '' : ''}</p>`;
    if (!ev.compared) return `<h2>내 기준과 견주기</h2><p class="fine">치수를 넣고, 몸 치수나 편한 옷이 있으면 어디가 크고 작은지 보여 드려요.</p>`;
    const sum = PF.fit.sizeSummary(ev);
    return `<div class="row between"><h2>내 기준과 견주기</h2><span class="row">${confPill(ev.confidence)}<span class="pill">${ev.score}점</span></span></div>
      <p class="${sum.tone === 'bad' ? 'banner bad' : 'fine'}">${e(sum.text)}</p>
      <ul class="reasons">${ev.rows.filter((r) => r.status !== 'nodata').map((r) => { const x = PF.fit.reason(r); return `<li class="${x.tone}">${e(x.text)}<br><span class="tiny">기준: ${e(r.basis.text)}</span></li>`; }).join('')}</ul>
      <p class="tiny">기준 숫자는 짐작이에요. 맡길 때는 위 「수선 의뢰 만들기」에서 완성 치수를 직접 정할 수 있어요.</p>`;
  }

  /* ════════ 고르기 (다른 쇼핑몰 후보) ════════ */
  function viewPick() {
    let h = `<div class="row between"><div><span class="eyebrow">Compare</span><h1>살까 말까 — 후보 비교</h1></div><a class="btn" href="#pick/new">＋ 후보 넣기</a></div>
      <p class="fine">다른 쇼핑몰 옷의 링크와 사이즈표를 붙여 넣으면, 사이즈마다 내 기준과 견줘 가장 맞는 사이즈와 이유를 보여 줘요. 표는 직접 붙여 넣어요(자동으로 긁어 오지 않음).</p>`;
    if (PF.store.hasExample(S)) h += exBanner();
    const open = S.candidates.filter((c) => c.status === 'open');
    const rest = S.candidates.filter((c) => c.status !== 'open');
    if (!S.candidates.length) return h + `<div class="card empty"><p>아직 후보가 없어요.</p><a class="btn" href="#pick/new">＋ 첫 후보 넣기</a></div>`;
    const ranked = open.map((c) => ({ c, r: PF.fit.recommend(S, c) })).sort((a, b) => ((b.r.best && b.r.best.ev.score) || -1) - ((a.r.best && a.r.best.ev.score) || -1));
    if (ranked.length) h += `<section class="card"><h2>잘 맞는 순서 <span class="tiny">${ranked.length}벌</span></h2><div class="list">${ranked.map(({ c, r }) => candItem(c, r)).join('')}</div></section>`;
    if (rest.length) h += `<details class="card"><summary>산 것 · 뺀 것 ${rest.length}벌</summary><div class="list">${rest.map((c) => candItem(c, PF.fit.recommend(S, c))).join('')}</div></details>`;
    return h;
  }
  function candItem(c, r) {
    const b = r.best;
    const top = r.reasons && r.reasons.find((x) => x.tone !== 'good' && x.tone !== 'none');
    const values = b ? (c.sizes.find((s) => s.label === b.label) || {}).values : (c.sizes[0] || {}).values;
    return `<a class="item" href="#pick/${c.id}"><span class="thumb">${thumb(c.cat, values)}</span><span class="grow"><b>${e(c.name || '이름 없는 후보')}</b>
      <span class="row">${b ? (r.verdict === 'hold' ? `<span class="pill bad">추천 보류 · 가장 근접 ${e(b.label)}</span>` : `<span class="pill ink">${e(b.label)} 추천 · ${b.ev.score}점</span>`) + confPill(b.ev.confidence) : '<span class="pill">견줄 기준이나 사이즈표 없음</span>'}${c.status === 'bought' ? `<span class="pill good">${e(c.boughtSize || '')} 삼</span>` : c.status === 'dropped' ? '<span class="pill">뺌</span>' : ''}${exPill(c)}</span>
      <span class="tiny">${e(c.shop || PF.host(c.url) || '')}${top ? ' · ' + e(top.text) : b ? ' · ' + e(PF.fit.sizeSummary(b.ev).text) : ''}</span></span><span class="chev">›</span></a>`;
  }

  function viewNewCand() {
    const d = (mem.newCand = mem.newCand || { name: '', shop: '', url: '', cat: 'shirt', chart: '', force: '', parsed: null });
    ctx.nc = d;
    LIVE.ncparse = () => {
      if (!d.chart.trim()) return '<p class="tiny">표를 붙여 넣으면 여기서 바로 읽어 보여 줘요.</p>';
      const p = PF.fit.parseChart(d.chart, PF.fit.groupOf(d.cat), d.force);
      d.parsed = p.error ? null : p;
      if (p.error) return `<p class="fine" style="color:var(--bad)">${e(p.error)}</p>`;
      const areas = PF.fit.areas(PF.fit.groupOf(d.cat)).filter(([a]) => p.used.includes(a));
      return `<div class="row"><span class="pill ${p.guessed ? 'warn' : 'good'}">${p.kind === 'circ' ? '둘레 표 → 단면으로 바꿈' : '단면 표'}${p.guessed ? ' (짐작)' : ''}</span>${p.ignored.length ? `<span class="pill">못 쓴 칸: ${e(p.ignored.join(', '))}</span>` : ''}</div>
        <div class="tblwrap"><table class="tbl"><thead><tr><th>사이즈</th>${areas.map(([, def]) => `<th>${e(def.label)}</th>`).join('')}</tr></thead><tbody>${p.sizes.map((s) => `<tr><td>${e(s.label)}</td>${areas.map(([a]) => `<td>${PF.fmt(s.values[a])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="row"><span class="tiny">단면/둘레가 틀렸으면</span><div class="seg">${[['', '자동'], ['flat', '단면'], ['circ', '둘레']].map(([k, l]) => `<button data-act="nc-force" data-v="${k}" aria-pressed="${d.force === k}">${l}</button>`).join('')}</div></div>`;
    };
    return `${backLink('#pick', '후보 비교')}<div><span class="eyebrow">New candidate</span><h1>후보 넣기</h1></div>
      <section class="card"><label class="field"><span>상품 링크</span><input type="url" data-nc="url" value="${e(d.url)}" placeholder="https://쇼핑몰 상품 주소"></label>
        <div class="grid2"><label class="field"><span>이름</span><input type="text" data-nc="name" value="${e(d.name)}" maxlength="60" placeholder="예: 코튼 셔츠"></label>
        <label class="field"><span>종류</span><select data-nc="cat">${catOptions(d.cat)}</select></label></div>
        <label class="field"><span>쇼핑몰</span><input type="text" data-nc="shop" value="${e(d.shop)}" maxlength="40" placeholder="비우면 링크 주소로"></label></section>
      <section class="card"><h2>사이즈표 붙여넣기</h2><p class="fine">상품 페이지의 실측 표를 그대로 복사해 붙여 넣어요. 첫 줄은 부위 이름(어깨·가슴단면·총장…), 다음 줄부터 사이즈별 숫자.</p>
        <textarea data-nc="chart" rows="6" placeholder="사이즈  어깨  가슴단면  총장  소매&#10;M  45  55  72  61&#10;L  47  57.5  74  62">${e(d.chart)}</textarea>
        <div data-live="ncparse"></div></section>
      <div class="row"><button class="btn" data-act="nc-save">후보로 저장</button><button class="btn ghost" data-act="nc-manual">표 없이 직접 넣기</button></div>`;
  }

  function viewCand(id) {
    const c = S.candidates.find((x) => x.id === id);
    if (!c) return `${backLink('#pick', '후보 비교')}<div class="card empty"><p>이 후보를 찾을 수 없어요.</p></div>`;
    ctx.c = c;
    const url = PF.safeUrl(c.url);
    LIVE.crec = () => recBlock(c, 'cand');
    const group = PF.fit.groupOf(c.cat);
    const areas = PF.fit.areas(group);
    return `${backLink('#pick', '후보 비교')}
      <div class="row between"><div><span class="eyebrow">${e(c.shop || PF.host(url) || '후보')} · ${e(PF.fit.catLabel(c.cat))}</span><h1>${e(c.name || '이름 없는 후보')}</h1></div><span class="row">${exPill(c)}${c.status === 'bought' ? `<span class="pill good">${e(c.boughtSize)} 삼</span>` : c.status === 'dropped' ? '<span class="pill">뺌</span>' : ''}</span></div>
      ${url ? `<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(PF.host(url))}에서 상품 보기 ↗</a>` : ''}
      <div data-live="crec" class="stack l"></div>
      <details class="card"><summary>후보 정보 · 사이즈표 고치기</summary><div class="stack">
        <div class="grid2"><label class="field"><span>이름</span><input type="text" data-c="name" value="${e(c.name)}" maxlength="60"></label>
        <label class="field"><span>종류</span><select data-c="cat">${catOptions(c.cat)}</select></label>
        <label class="field"><span>쇼핑몰</span><input type="text" data-c="shop" value="${e(c.shop || '')}" maxlength="40"></label>
        <label class="field"><span>링크</span><input type="url" data-c="url" value="${e(c.url || '')}"></label></div>
        <p class="fine">숫자는 <b>단면</b>(펴서 잰 폭)으로 적어요. 둘레 표라면 반으로 나눠 넣거나 새로 붙여 넣으세요.</p>
        <div class="tblwrap"><table class="tbl"><thead><tr><th>사이즈</th>${areas.map(([, d]) => `<th>${e(d.label)}</th>`).join('')}<th></th></tr></thead><tbody>
        ${c.sizes.map((s, i) => `<tr><td><input type="text" data-cl="${i}" value="${e(s.label)}" style="width:64px;min-height:38px" maxlength="12" aria-label="사이즈 이름"></td>${areas.map(([a, d]) => `<td><input type="number" step="0.5" inputmode="decimal" data-cs="${i}.${a}" value="${s.values[a] != null ? PF.fmt(s.values[a]) : ''}" style="width:70px;min-height:38px;text-align:right" aria-label="${e(s.label)} ${e(d.label)}"></td>`).join('')}<td><button class="btn sm ghost" data-act="cs-del" data-i="${i}" aria-label="${e(s.label)} 줄 지우기">✕</button></td></tr>`).join('')}
        </tbody></table></div><button class="btn sm ghost" style="align-self:flex-start" data-act="cs-add">＋ 사이즈 줄</button>
        <label class="field"><span>메모 (나만 봄)</span><textarea data-c="note" maxlength="500">${e(c.note || '')}</textarea></label>
        <div class="row">${c.status === 'open' ? '<button class="btn sm ghost" data-act="cand-drop">후보에서 빼기</button>' : '<button class="btn sm ghost" data-act="cand-reopen">다시 후보로</button>'}<button class="btn sm danger" data-act="cand-del">지우기</button></div></div></details>`;
  }

  /* 추천 덩어리 — 후보와 몰 상품이 같이 쓴다 */
  function recBlock(item, kind) {
    const r = PF.fit.recommend(S, item);
    if (!item.sizes.length) return '<div class="card"><p class="fine">사이즈표가 없어요. 아래 「사이즈표 고치기」에서 넣어 주세요.</p></div>';
    if (!r.best) return `<div class="card"><h2>견줄 기준이 없어요</h2><p class="fine">몸 치수(키·몸무게만이라도)나 편한 옷을 넣으면 사이즈를 골라 드려요.</p><a class="btn ghost" href="#fit">몸 치수 넣기</a></div>`;
    const b = r.best;
    const sel = kind === 'shop' ? (mem.shopSize && mem.shopSize[item.id]) || b.label : b.label;
    const selS = r.sizes.find((s) => s.label === sel) || b;
    const drafts = PF.fit.draftTargets(selS.ev);
    const sum = PF.fit.sizeSummary(selS.ev);
    const hold = r.verdict === 'hold';
    const group = PF.fit.groupOf(item.cat);
    const head = r.sizes.map((s) => `<th class="${s.label === b.label ? 'best' : ''}">${e(s.label)}${s.label === b.label ? ' ★' : ''}</th>`).join('');
    const rows = PF.fit.areas(group).map(([a, def]) => {
      const any = r.sizes.some((s) => (s.ev.rows.find((x) => x.area === a) || {}).status !== 'nodata');
      if (!any) return '';
      const t = (r.sizes[0].ev.rows.find((x) => x.area === a) || {}).basis;
      return `<tr><td>${e(def.label)}${def.kind === 'circ' ? '<span class="tiny"> 둘레</span>' : ''}<br><span class="tiny">기준 ${t ? PF.fmt(t.v) : '—'}</span></td>${r.sizes.map((s) => {
        const x = s.ev.rows.find((y) => y.area === a);
        if (!x || x.status === 'nodata') return '<td>—</td>';
        const cls = x.status === 'good' ? 'good' : x.fix && x.fix.ok ? 'warn' : 'bad';
        return `<td class="${cls}">${PF.sign(x.diff)}</td>`;
      }).join('')}</tr>`;
    }).join('');
    return `<section class="card accent"><span class="eyebrow">내 사이즈</span>
        ${hold ? '<div class="banner bad"><b>추천 보류</b> 모든 사이즈에 수선 가능 범위를 넘는 곳이 있어요. 아래는 가장 근접한 사이즈예요 — 사기 전에 실측·수선 상담을 받아 보세요.</div>' : ''}
        <div class="row between"><div class="score"><b>${e(b.label)}</b><span class="num">${hold ? '가장 근접 · ' : ''}${b.ev.score}점</span></div>${confPill(b.ev.confidence)}</div>
        <ul class="reasons">${r.reasons.map((x) => `<li class="${x.tone}">${e(x.text)}</li>`).join('')}</ul></section>
      <section class="card"><h2>사이즈별 차이 <span class="tiny">기준 대비 cm</span></h2>
        <div class="tblwrap"><table class="tbl"><thead><tr><th>부위</th>${head}</tr></thead><tbody>${rows}</tbody></table></div>
        <p class="tiny">초록 = 기준 안 · 주황 = 수선으로 맞춤 · 빨강 = 수선으로 못 맞춤. 둘레 부위는 단면×2 로 견줘요.</p></section>
      <section class="card"><div class="row between"><h2>${e(sel)} 사이즈로 사면</h2>${kind === 'shop' ? `<div class="seg">${r.sizes.map((s) => `<button data-act="shop-size" data-id="${item.id}" data-v="${e(s.label)}" aria-pressed="${s.label === sel}">${e(s.label)}</button>`).join('')}</div>` : ''}</div>
        <div class="pv">${PF.preview(item.cat, (item.sizes.find((s) => s.label === sel) || {}).values, drafts, { label: sel + ' 사이즈 수선 미리보기' })}</div>
        <p class="${sum.tone === 'bad' ? 'banner bad' : sum.tone === 'good' ? '' : 'fine'}">${e(sum.text)}</p>
        ${selS.ev.blocked.length ? `<ul class="reasons">${selS.ev.blocked.map((x) => `<li class="bad">${e(PF.fit.reason(x).text)}</li>`).join('')}</ul>` : ''}
        ${drafts.length ? `<div class="legend"><span><i></i>${e(sel)} 그대로</span><span><i class="after"></i>수선하면</span></div>${PF.garmentTargets({ cat: item.cat, targets: drafts })}` : ''}
        ${kind === 'cand' ? (item.status === 'bought' ? `<p class="fine">${e(item.boughtSize)} 사이즈를 샀어요 — <a href="#closet/${e(item.closetId || '')}">옷장에서 보기</a></p>` : `<div class="row"><button class="btn" data-act="cand-bought" data-v="${e(sel)}">${e(sel)}로 샀어요 → 옷장에</button><button class="btn brass" data-act="cand-bought" data-v="${e(sel)}" data-order="1">사고 수선 의뢰까지</button></div>${selS.ev.blocked.length ? '<p class="tiny">수선 범위를 넘는 곳은 의뢰서 「주의할 점」에 상담 요청으로 적어 드려요.</p>' : ''}`)
          : `<div class="row"><button class="btn ghost" data-act="shop-cand" data-id="${item.id}" data-v="${e(sel)}">후보로 담기</button><button class="btn brass" data-act="shop-order" data-id="${item.id}" data-v="${e(sel)}">${drafts.length ? '수선까지 맞춰 주문' : '이 사이즈로 주문'} (시제품)</button></div><p class="tiny">시제품이라 실제 결제·배송이 없어요. 주문하면 옷장과 수선 의뢰에 「예시」로 들어가요.</p>`}</section>`;
  }

  /* ════════ 수선 ════════ */
  const FLOW = ['draft', 'shared', 'accepted', 'working', 'done', 'received', 'reviewed'];
  function orderItem(o) {
    return `<a class="item" href="#repair/${o.id}"><span class="thumb">${o.garments[0] ? thumb(o.garments[0].snap.cat, o.garments[0].snap.values) : ''}</span><span class="grow"><b>${e(o.title)}</b>
      <span class="row"><span class="pill ${stCls(o.status)}">${e(stLabel(o.status))}</span>${o.tailorName ? `<span class="tiny">${e(o.tailorName)}</span>` : ''}${exPill(o)}</span></span><span class="chev">›</span></a>`;
  }
  function viewRepair() {
    let h = `<div class="row between"><div><span class="eyebrow">Alteration</span><h1>수선</h1></div></div>
      <p class="fine">의뢰 한 건마다 수선사용 링크가 따로 만들어져요. 수선사는 그 건만 보고, 진행 상황을 회신 링크로 돌려줘요. 옷을 받았다는 표시와 후기는 나만 할 수 있어요.</p>
      <details class="card"><summary>수선사 회신 붙여넣기</summary><div class="stack"><textarea id="reply-in" rows="3" placeholder="수선사가 보낸 회신 링크나 코드"></textarea><button class="btn" data-act="reply-paste">회신 반영</button></div></details>`;
    if (!S.orders.length) return h + `<div class="card empty"><p>의뢰가 없어요. 옷장에서 옷을 열어 「수선 의뢰 만들기」를 누르세요.</p><a class="btn" href="#closet">옷장 열기</a></div>`;
    const act = S.orders.filter((o) => !['reviewed', 'canceled'].includes(o.status));
    const done = S.orders.filter((o) => ['reviewed', 'canceled'].includes(o.status));
    if (act.length) h += `<section class="card"><h2>진행 중 <span class="tiny">${act.length}건</span></h2><div class="list">${act.map(orderItem).join('')}</div></section>`;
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
    h += `<section class="card accent"><span class="eyebrow">지금 할 일</span><p>${e(o.share && !o.share.revoked && PF.store.shareExpired(o.share) && !locked ? '수선사 링크 기한이 지났어요. 아래 「새 링크로 갱신」으로 새 링크를 만들어 다시 보내세요.' : orderNext(o))}</p></section>`;
    if (o.tailor) h += tailorCard(o);
    if (o.status === 'done' || ((o.share || o.tailor) && !locked)) {
      h += `<section class="card"><h2>옷 받음</h2><p class="fine">수선사 「완료」와 내 「받음」은 따로예요. 옷을 실제로 받았을 때만 누르세요.</p><button class="btn${o.status === 'done' ? ' brass' : ' ghost'}" data-act="receive">옷을 받았어요</button></section>`;
    }
    if (o.status === 'received') h += reviewCard(o);
    if (o.status === 'reviewed' && o.review) h += `<section class="card"><h2>후기</h2><p>${'★'.repeat(o.review.overall || 0)}${'☆'.repeat(5 - (o.review.overall || 0))}</p>${o.review.memo ? `<p class="fine">${e(o.review.memo)}</p>` : ''}<ul class="reasons">${(o.review.changes.length ? o.review.changes : ['모두 딱 맞아서 기준은 그대로']).map((c) => `<li class="good">${e(c)}</li>`).join('')}</ul><a href="#fit">다음 추천 기준 보기 →</a></section>`;
    LIVE.obody = () => {
      const ch = PF.store.bodyChoices(S, o);
      if (!ch.length) return '<p class="tiny">몸 치수 보내기: 고칠 부위에 걸린 몸 치수가 없어요. (기본은 옷 치수와 목표만 보내요)</p>';
      return `<div class="stack s"><b>내 몸 치수 보내기 <span class="tiny">고른 부위만 · 기본은 안 보냄</span></b>${ch.map((c) => `<label class="check"><input type="checkbox" data-obody="${e(c.key)}" ${o.bodyShare && o.bodyShare[c.key] ? 'checked' : ''} ${locked || !c.b ? 'disabled' : ''}><span>${e(c.label)} ${c.b ? `${PF.fmt(c.b.v)}cm ${PF.srcTag(c.b.src)}` : '<span class="tiny">값 없음</span>'}</span></label>`).join('')}<p class="tiny">고른 것만 의뢰서에 들어가요. 미리보기로 확인하세요.</p></div>`;
    };
    if (!locked) h += shareCard(o);
    h += `<section class="card"><h2>의뢰 내용</h2>${o.share && o.editedAfterShare ? '<div class="banner">링크를 만든 뒤에 고쳤어요 — 위에서 「링크 새로 담기」를 눌러 다시 보내야 수선사에게 보여요.</div>' : ''}
      <div class="grid2"><label class="field"><span>의뢰 이름</span><input type="text" data-o="title" value="${e(o.title)}" maxlength="60" ${locked ? 'disabled' : ''}></label>
      <label class="field"><span>수선사(받는 곳)</span><input type="text" data-o="tailorName" value="${e(o.tailorName)}" maxlength="40" placeholder="예: 동네 수선실" ${locked ? 'disabled' : ''}></label>
      <label class="field"><span>희망 날짜</span><input type="text" data-o="due" value="${e(o.due)}" maxlength="30" placeholder="예: 12월 24일까지" ${locked ? 'disabled' : ''}></label>
      <label class="field"><span>예산</span><input type="text" data-o="budget" value="${e(o.budget)}" maxlength="30" placeholder="예: 3만 원 안" ${locked ? 'disabled' : ''}></label></div>
      <label class="field"><span>전체 요청 (수선사가 봄)</span><textarea data-o="goal" maxlength="600" placeholder="예: 편한 슬랙스 기장처럼, 신발 위에 살짝 닿게" ${locked ? 'disabled' : ''}>${e(o.goal)}</textarea></label>
      <div data-live="obody"></div>
      <label class="field"><span>내 메모 (나만 봄 — 수선사에게 안 감)</span><textarea data-o="privateNote" maxlength="500">${e(o.privateNote || '')}</textarea></label></section>`;
    o.garments.forEach((g, gi) => { h += garmentBlock(o, g, gi, locked); });
    if (!locked && PF.store.garmentsLocked(o)) {
      h += `<section class="card"><h3>옷 구성 잠김</h3><p class="fine">수선사에게 보낸 링크가 살아 있어서 옷을 넣거나 뺄 수 없어요 — 옛 회신이 다른 옷에 붙지 않게요. 치수·요청 글은 고친 뒤 「링크 새로 담기」로 다시 보내면 돼요.</p><button class="btn sm ghost" style="align-self:flex-start" data-act="order-unlock">옷 구성 바꾸기 (지금 링크 회수)</button><p class="tiny">회수하면 그 링크로 오는 회신은 받지 않고, 다음 링크는 새 열쇠로 만들어요. 이미 보낸 의뢰서 내용은 받은 사람 기기에서 지울 수 없어요.</p></section>`;
    } else if (!locked) {
      const avail = S.closet.filter((x) => !o.garments.some((g) => g.gid === x.id));
      h += `<section class="card"><h3>옷 더 넣기</h3>${avail.length ? `<div class="row"><select id="add-g" class="grow" style="width:auto">${avail.map((x) => `<option value="${x.id}">${e(x.name || '이름 없는 옷')} (${e(PF.fit.catLabel(x.cat))})</option>`).join('')}</select><button class="btn ghost" data-act="order-add-garment">넣기</button></div>` : '<p class="tiny">옷장에 더 넣을 옷이 없어요.</p>'}</section>`;
    }
    h += `<section class="card"><h2>기록</h2><ul class="timeline">${o.history.slice().reverse().map((x) => `<li><time>${e(PF.date(x.at))}</time><span><span class="who ${x.by}">${x.by === 'tailor' ? '수선사' : '나'}</span>${x.status ? `<b>${e(stLabel(x.status))}</b> ` : ''}${e(x.memo || '')}${x.eta ? ` · 예정 ${e(x.eta)}` : ''}${x.quote ? ` · 견적 ${e(x.quote)}` : ''}</span></li>`).join('')}</ul></section>`;
    h += `<div class="row">${!locked ? '<button class="btn sm ghost" data-act="order-cancel">의뢰 취소</button>' : ''}<button class="btn sm danger" data-act="order-del">의뢰 지우기</button></div>`;
    return h;
  }
  function orderNext(o) {
    return {
      draft: '고칠 곳과 주의할 점을 확인하고, 아래 「수선사에게 보낼 링크」를 만들어 직접 전달하세요.',
      shared: '링크를 수선사에게 보냈다면 회신을 기다려요. 회신 링크를 받으면 열거나 붙여 넣으세요.',
      accepted: '수선사가 접수했어요. 작업 진행 회신을 기다려요.',
      working: '작업 중이에요. 완료 회신이 오면 옷을 찾으러 가세요.',
      question: '수선사가 물어본 게 있어요. 아래 회신 메모를 보고 연락하거나, 의뢰를 고쳐 링크를 새로 담아 보내세요.',
      done: '수선이 끝났대요. 옷을 받으면 「옷을 받았어요」를 누르세요.',
      received: '입어 보고 부위마다 어땠는지 후기를 남기면 다음 추천이 바뀌어요.',
      reviewed: '끝난 의뢰예요. 후기는 다음 추천에 반영됐어요.',
      canceled: '취소한 의뢰예요.',
    }[o.status] || '';
  }
  function tailorCard(o) {
    const t = o.tailor;
    return `<section class="card"><div class="row between"><h2>수선사 회신</h2><span class="tiny">${e(PF.date(t.at))} 받음</span></div>
      ${t.name ? `<p class="tiny">${e(t.name)}</p>` : ''}
      ${t.memo ? `<p>${e(t.memo)}</p>` : ''}
      <div class="row">${t.eta ? `<span class="pill brass">완료 예정 ${e(t.eta)}</span>` : ''}${t.quote ? `<span class="pill">견적 ${e(t.quote)}</span>` : ''}</div>
      ${(t.per || []).map((p) => { const g = o.garments[p.gi]; if (!g) return ''; const grp = PF.fit.groupOf(g.snap.cat); const act = Object.entries(p.actual || {}); return (p.memo || act.length) ? `<div class="stack s"><b>${e(g.snap.name)}</b>${p.memo ? `<p class="fine">${e(p.memo)}</p>` : ''}${act.length ? `<p class="tiny">수선 뒤 잰 값: ${act.map(([a, v]) => `${e((PF.fit.areaDef(grp, a) || {}).label || a)} ${PF.fmt(v)}`).join(' · ')}</p>` : ''}</div>` : ''; }).join('')}</section>`;
  }
  function shareCard(o) {
    const sh = o.share;
    const expired = !!(sh && !sh.revoked && PF.store.shareExpired(sh));
    const link = expired ? '' : mem.links[o.id];
    const live = sh && !sh.revoked && !expired;
    LIVE.oprob = () => { const pr = PF.store.validateOrder(o); return pr.length ? `<div class="banner"><span><b>링크 만들기 전에 채울 것</b><br>${pr.map(e).join('<br>')}</span></div>` : ''; };
    return `<section class="card"><h2>수선사에게 보낼 링크</h2>
      ${expired ? `<div class="banner bad"><span><b>링크 기한(${e(PF.day(sh.expires))})이 지났어요.</b> 수선사 화면은 이 의뢰를 더 열지 않고, 이 링크로 오는 회신도 받지 않아요. 「새 링크로 갱신」을 누르면 새 열쇠·새 기한으로 다시 만들어요. 이미 보낸 의뢰서가 받은 사람 기기에 남은 것은 지울 수 없어요.</span></div>` : ''}
      <div data-live="oprob"></div>
      <p class="fine">이 의뢰 한 건만 담긴 암호 링크예요. 열쇠는 링크의 # 뒤에만 있어 서버에 남지 않아요. <b>링크를 가진 사람은 누구나 이 의뢰를 볼 수 있으니 수선사에게만</b> 직접 보내세요. 앱이 대신 보내지 않아요.</p>
      ${live ? `<p class="tiny">링크 만든 날 ${e(PF.day(sh.createdAt))} · ${e(PF.day(sh.expires))}까지 열림 · 받은 회신 ${sh.lastSeq || 0}번</p>` : sh && sh.revoked ? '<p class="tiny">이전 링크는 회수했어요. 새 링크를 만들면 새 열쇠로 바뀌어요.</p>' : ''}
      <div class="row"><button class="btn ghost" data-act="order-preview">수선사 화면 미리보기</button><button class="btn${expired ? ' brass' : ''}" data-act="order-link">${expired ? '새 링크로 갱신' : live ? '링크 새로 담기' : '링크 만들기'}</button></div>
      ${link ? `<div class="linkbox" id="linkbox">${e(link)}</div><div class="row"><button class="btn sm" data-act="copy-link">복사</button>${navigator.share ? '<button class="btn sm ghost" data-act="share-link">공유…</button>' : ''}<a class="btn sm ghost" href="${e(link)}" target="_blank" rel="noopener">이 기기에서 수선사 화면 열기</a></div>` : ''}
      ${live ? '<button class="btn sm danger" style="align-self:flex-start" data-act="revoke">링크 회수</button><p class="tiny">회수하면 그 링크로 오는 회신을 받지 않아요. 이미 보낸 링크의 내용은 받은 사람 기기에서 계속 보일 수 있어요(서버가 없어서 지울 수 없음).</p>' : ''}
      <details><summary>회신 링크·코드 붙여넣기</summary><div class="stack"><textarea id="reply-in" rows="3" placeholder="수선사가 보낸 회신 링크"></textarea><button class="btn" data-act="reply-paste">회신 반영</button></div></details></section>`;
  }
  function garmentBlock(o, g, gi, locked) {
    const group = PF.fit.groupOf(g.snap.cat);
    const areaOpts = (sel) => PF.fit.areas(group).map(([a, d]) => `<option value="${a}"${a === sel ? ' selected' : ''}>${e(d.label)}</option>`).join('');
    LIVE['opv' + gi] = () => `<div class="pv">${PF.preview(g.snap.cat, g.snap.values, g.targets, { label: g.snap.name })}</div>`;
    const dis = locked ? 'disabled' : '';
    return `<section class="card"><div class="row between"><div><span class="eyebrow">${gi + 1}벌째 · ${e(PF.fit.catLabel(g.snap.cat))}${g.snap.size ? ' · ' + e(g.snap.size) : ''}</span><h2>${e(g.snap.name)}</h2></div>${!locked && o.garments.length > 1 && !PF.store.garmentsLocked(o) ? `<button class="btn sm ghost" data-act="order-rm-garment" data-gi="${gi}">빼기</button>` : ''}</div>
      <div data-live="opv${gi}"></div><div class="legend"><span><i></i>지금</span><span><i class="after"></i>목표 (모양 짐작)</span></div>
      <h3>고칠 곳 <span class="tiny">단면·길이 cm · 지금 치수를 모르면 완성 치수만 적어요</span></h3>
      ${g.targets.map((t, ti) => `<div class="tg"><span class="n">${ti + 1}</span><div class="stack s">
        <div class="grid2"><label class="field"><span>부위</span><select data-ot="${gi}.${ti}.area" ${dis}>${areaOpts(t.area)}</select></label>
        <label class="field"><span>지금 치수 ${g.snap.src && g.snap.src[t.area] && t.from != null ? PF.srcTag(g.snap.src[t.area]) : ''}</span><input type="number" step="0.5" min="0" inputmode="decimal" data-ot="${gi}.${ti}.from" value="${t.from != null ? PF.fmt(t.from) : ''}" placeholder="모르면 비움" ${dis}></label>
        <label class="field"><span>완성 치수</span><input type="number" step="0.5" min="0" inputmode="decimal" data-ot="${gi}.${ti}.to" value="${t.to != null ? PF.fmt(t.to) : ''}" ${dis}></label>
        <label class="field"><span>바꿀 양 <span class="tiny">줄이면 −</span></span><input type="number" step="0.5" inputmode="decimal" data-ot="${gi}.${ti}.delta" value="${t.to != null && t.from != null ? PF.fmt(t.to - t.from) : ''}" placeholder="${t.from != null ? '예: -5' : '지금 치수 먼저'}" ${dis || (t.from == null ? 'disabled' : '')}></label></div>
        <label class="field"><span>요청 글 (수선사가 봄)</span><input type="text" data-ot="${gi}.${ti}.how" value="${e(t.how || '')}" maxlength="120" placeholder="예: 소매 5cm 줄이고 커프스 다시 달기" ${dis}></label></div>
        ${locked ? '<span></span>' : `<button class="btn sm ghost" data-act="target-del" data-gi="${gi}" data-ti="${ti}" aria-label="${ti + 1}번 지우기">✕</button>`}</div>`).join('') || '<p class="tiny">고칠 곳이 없어요.</p>'}
      ${locked ? '' : `<button class="btn sm ghost" style="align-self:flex-start" data-act="target-add" data-gi="${gi}">＋ 고칠 곳</button>`}
      <label class="field"><span>주의할 점 (수선사가 봄)</span><textarea data-og="${gi}.cautions" maxlength="400" placeholder="예: 밑단 원래 스티치 살려 주세요 · 체인 스티치" ${dis}>${e(g.cautions || '')}</textarea></label>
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
        rows.push(`<div class="row between" style="padding:6px 0"><span>${e(g.snap.name)} · <b>${e(def.label)}</b>${areas.has(a) ? ' <span class="pill brass">수선한 곳</span>' : ''}</span><div class="seg">${[['tight', '작음·짧음'], ['good', '딱'], ['loose', '큼·김']].map(([v, l]) => `<button data-act="rate" data-k="${k}" data-v="${v}" aria-pressed="${d.per[k] === v}">${l}</button>`).join('')}</div></div>`);
      }
    });
    return `<section class="card accent"><h2>입어 보니 어때요?</h2><p class="fine">고른 것만 반영돼요. 「작음」이면 다음에 그 부위를 조금 크게, 「큼」이면 조금 작게 추천하고, 옷장의 이 옷 치수는 수선 뒤 값으로 바뀌어요.</p>
      ${rows.join('')}
      <div class="row"><span>전체</span><div class="seg">${[1, 2, 3, 4, 5].map((n) => `<button data-act="stars" data-v="${n}" aria-pressed="${d.overall === n}">${n}</button>`).join('')}</div></div>
      <label class="field"><span>한 줄 후기 (나만 봄)</span><textarea data-rv="memo" maxlength="500">${e(d.memo)}</textarea></label>
      <button class="btn brass" data-act="review-submit">후기 남기고 다음 추천에 반영</button></section>`;
  }

  async function takeReply(hash) {
    history.replaceState(null, '', '#repair');
    render();
    const r = await PF.store.applyReply(S, hash);
    if (r.ok) commit(true);
    const o = r.o;
    sheet(`<header><h2>${r.ok ? '수선사 회신을 받았어요' : '회신을 반영하지 않았어요'}</h2><button class="iconbtn" data-act="sheet-close" aria-label="닫기">✕</button></header>
      <p class="${r.ok ? '' : 'fine'}">${e(r.msg)}</p>
      ${r.ok && r.reply.memo ? `<div class="card"><p>${e(r.reply.memo)}</p>${r.reply.eta ? `<span class="pill brass">완료 예정 ${e(r.reply.eta)}</span>` : ''}</div>` : ''}
      ${!r.ok && !o ? '<p class="tiny">의뢰를 만든 기기·브라우저에서 열어야 해요. 메신저 안 브라우저로 열렸다면, 링크를 복사해 평소 쓰는 브라우저의 핀핏 「수선 → 회신 붙여넣기」에 넣어 주세요.</p>' : ''}
      ${o ? `<a class="btn" href="#repair/${o.id}" data-act="sheet-close">의뢰 열기</a>` : ''}`);
  }

  /* ════════ 몰 (시제품) ════════ */
  function viewShop() {
    let h = `<div><span class="eyebrow">PINFIT Store · Prototype</span><h1>내 치수로 고르는 몰</h1></div>
      <div class="banner"><span><b>쇼핑몰 시제품</b> — 상품은 예시이고 판매·결제·배송이 없어요. 내 기준으로 사이즈와 수선을 미리 맞춰 보는 흐름만 시험해요.</span></div>
      <div class="shopgrid">`;
    for (const p of SHOP.products) {
      const r = PF.fit.recommend(S, p);
      const b = r.best;
      const vals = (p.sizes.find((s) => b && s.label === b.label) || p.sizes[0]).values;
      h += `<a class="prod" href="#shop/${p.id}"><div class="img" style="background:${e(p.color)}22">${PF.preview(p.cat, vals, [], { label: p.name }).replace('class="pv-now"', `class="pv-now" style="fill:${e(p.color)}"`)}</div>
        <div class="info"><span class="tiny">${e(PF.fit.catLabel(p.cat))} · ${e(p.colorName)}</span><b>${e(p.name)}</b><span><span class="num">${p.price.toLocaleString('ko-KR')}원</span> <span class="tiny">예시 가격</span></span>
        ${b ? (() => { const k = PF.fit.sizeSummary(b.ev).kind; return `<span class="row">${r.verdict === 'hold' ? `<span class="pill bad">추천 보류 · 근접 ${e(b.label)}</span>` : `<span class="pill ink">내 사이즈 ${e(b.label)}</span>`}${k === 'fix' ? `<span class="pill warn">수선 ${b.ev.fixes.length}곳</span>` : k === 'ok' ? '<span class="pill good">그대로 맞음</span>' : k === 'partial' ? '<span class="pill warn">일부만 견줌</span>' : ''}</span>`; })() : '<span class="tiny">치수를 넣으면 내 사이즈가 보여요</span>'}</div></a>`;
    }
    return h + '</div>';
  }
  function viewProduct(id) {
    const p = SHOP.products.find((x) => x.id === id);
    if (!p) return `${backLink('#shop', '몰')}<div class="card empty"><p>상품을 찾을 수 없어요.</p></div>`;
    LIVE.prec = () => recBlock(p, 'shop');
    return `${backLink('#shop', '몰')}<div><span class="eyebrow">${e(PF.fit.catLabel(p.cat))} · 예시 상품</span><h1>${e(p.name)}</h1></div>
      <section class="card"><div class="pv" style="background:${e(p.color)}22">${PF.preview(p.cat, p.sizes[0].values, [], { label: p.name }).replace('class="pv-now"', `class="pv-now" style="fill:${e(p.color)}"`)}</div>
        <div class="row between"><span>${e(p.colorName)} · ${e(p.fabric)}</span><span><span class="num">${p.price.toLocaleString('ko-KR')}원</span> <span class="tiny">예시 가격</span></span></div></section>
      <div data-live="prec" class="stack l"></div>`;
  }

  /* ════════ 설정 ════════ */
  function viewSettings() {
    const counts = `옷 ${S.closet.length} · 후보 ${S.candidates.length} · 의뢰 ${S.orders.length}`;
    return `<div><span class="eyebrow">Settings</span><h1>설정 · 기기 옮기기</h1></div>
      <section class="card"><label class="field"><span>수선사에게 보일 내 이름</span><input type="text" data-me="nick" value="${e(S.me.nick)}" maxlength="20" placeholder="비우면 「의뢰인」"></label><p class="tiny">실명 대신 별명도 돼요. 의뢰서에만 들어가요.</p></section>
      <section class="card"><h2>다른 기기로 옮기기 · 백업</h2><p class="fine">기록은 이 브라우저에만 있어요(${e(counts)}). 폰과 맥에서 같이 쓰려면 백업 파일을 내보내 다른 기기에서 불러오세요. 파일에는 수선 링크 열쇠도 들어 있어요 — <b>암호를 걸기를 권해요.</b></p>
        <label class="field"><span>백업 암호 (선택)</span><input type="password" id="bk-pass" autocomplete="new-password" placeholder="비우면 암호 없이"></label>
        <button class="btn" data-act="backup-export" style="align-self:flex-start">백업 파일 내보내기</button>
        <div class="hr"></div>
        <label class="field"><span>백업 파일 불러오기</span><input type="file" id="bk-file" accept=".json,application/json"></label>
        <label class="field"><span>그 파일의 암호</span><input type="password" id="bk-pass2" autocomplete="off"></label>
        <button class="btn ghost" data-act="backup-import" style="align-self:flex-start">불러와서 이 기기 기록 바꾸기</button></section>
      <section class="card"><h2>예시 자료</h2><p class="fine">예시는 실제 사람 치수가 아니에요. 화면을 익히는 용도예요.</p><div class="row"><button class="btn ghost" data-act="example-load">예시 넣기</button>${PF.store.hasExample(S) ? '<button class="btn danger" data-act="example-clear">예시 모두 지우기</button>' : ''}</div></section>
      <section class="card"><h2>이 앱이 하는 것 · 못 하는 것</h2><ul class="reasons">
        <li class="good">몸 실측(둘레)과 옷 단면을 나눠 받고, 편한 옷 → 몸 + 여유 순서로 기준을 정해 사이즈를 골라요. 추정·예시 값은 표시가 붙어요.</li>
        <li class="good">수선 의뢰는 건마다 암호 링크 하나. 수선사는 그 건만 보고, 접수·작업·완료와 메모를 회신 링크로 돌려줘요. 받음·후기는 나만.</li>
        <li class="warn">다른 쇼핑몰 상품 정보·사이즈표는 자동으로 가져오지 않아요 — 붙여 넣어야 해요.</li>
        <li class="warn">서버가 없어서 기기끼리 자동으로 맞춰지지 않아요. 링크·백업 파일로 옮겨요. 이미 보낸 링크는 지울 수 없고 회신만 막을 수 있어요.</li>
        <li class="warn">쇼핑몰은 시제품이에요. 결제·배송·실제 상품이 없어요.</li>
        <li class="warn">그림은 모양 짐작용이에요. 수선은 숫자 목록이 기준이에요.</li></ul></section>`;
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
    if (d.body) { setNum(S.me.body, d.body, t.value, 'measured'); return commit(); }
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
      if (d.c) { c[d.c] = t.value; return commit(d.c === 'cat'); }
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
        /* 부위를 바꾸면 지금 치수는 그 옷의 그 부위 값으로 다시 맞추고(없으면 비움), 완성 치수는 비운다 */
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
  }

  async function onClick(ev) {
    const b = ev.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    const v = b.dataset.v;
    const o = ctx.o;
    switch (a) {
      case 'start-own': S.seenIntro = true; commit(true); $('#b-height') && $('#b-height').focus(); break;
      case 'focus-body': ev.preventDefault(); { const i = $('#b-height'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } } break;
      case 'example-load': S.seenIntro = true; PF.store.addExample(S, EX); commit(true); toast('예시 자료를 넣었어요 — 「예시」 표시가 붙어 있어요'); break;
      case 'example-clear': if (confirm('예시 표시가 붙은 몸 치수·옷·후보·의뢰를 모두 지울까요? 내가 넣은 기록은 그대로예요.')) { PF.store.clearExample(S); commit(true); toast('예시를 지웠어요'); } break;
      case 'sex': S.me.sex = v; commit(true); break;
      case 'pref': S.me.fitPref[b.dataset.g] = v; commit(true); break;
      case 'adjust-reset': if (confirm('후기로 옮긴 몸 기준 보정을 0으로 되돌릴까요? 옷장 옷의 느낌 기록은 그대로예요.')) { S.me.fitAdjust = { top: {}, bottom: {} }; commit(true); } break;
      case 'garment-new': { const g = { id: PF.uid(10), name: '', cat: 'shirt', brand: '', size: '', url: '', values: {}, feel: {}, comfort: false, note: '', createdAt: PF.now() }; S.closet.unshift(g); commit(); location.hash = '#closet/' + g.id; setTimeout(() => { const i = $('[data-g="name"]'); if (i) i.focus(); }, 30); } break;
      case 'garment-del': if (confirm(`「${ctx.g.name || '이름 없는 옷'}」을 옷장에서 지울까요? 이미 만든 수선 의뢰에는 그대로 남아요.`)) { S.closet = S.closet.filter((x) => x !== ctx.g); commit(); location.hash = '#closet'; } break;
      case 'garment-order': case 'closet-order': {
        const g = a === 'closet-order' ? S.closet.find((x) => x.id === ($('#closet-order-g') || {}).value) : ctx.g;
        if (!g) { toast('옷을 골라 주세요'); break; }
        const ord = PF.store.newOrder(S, [orderDraft(g)], { example: !!g.example });
        commit(); location.hash = '#repair/' + ord.id;
        toast(ord.garments[0].targets.length ? '초안을 넣었어요 — 완성 치수와 요청 글을 확인하세요' : '빈 의뢰예요 — 「＋ 고칠 곳」으로 부위·완성 치수·요청 글을 적어요');
      } break;
      case 'nc-force': ctx.nc.force = v; refreshLive(); $$('[data-act="nc-force"]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === v)); break;
      case 'nc-save': case 'nc-manual': {
        const d = ctx.nc;
        if (a === 'nc-save' && !(d.parsed && d.parsed.sizes.length)) { toast('사이즈표를 먼저 붙여 넣어 주세요 (또는 「표 없이 직접 넣기」)'); break; }
        const c = { id: PF.uid(10), name: d.name.trim() || '이름 없는 후보', shop: d.shop.trim() || PF.host(PF.safeUrl(d.url)), url: PF.safeUrl(d.url), cat: d.cat, price: '', chartKind: a === 'nc-save' ? d.parsed.kind : 'flat', status: 'open', note: '', createdAt: PF.now(),
          sizes: a === 'nc-save' ? d.parsed.sizes : [{ label: 'M', values: {} }] };
        S.candidates.unshift(c); mem.newCand = null; commit(); location.hash = '#pick/' + c.id;
        if (a === 'nc-manual') setTimeout(() => { const det = $('details.card'); if (det) det.open = true; }, 30);
      } break;
      case 'cs-add': ctx.c.sizes.push({ label: '', values: {} }); commit(true); $('details.card').open = true; break;
      case 'cs-del': ctx.c.sizes.splice(+b.dataset.i, 1); commit(true); $('details.card').open = true; break;
      case 'cand-drop': ctx.c.status = 'dropped'; commit(true); break;
      case 'cand-reopen': ctx.c.status = 'open'; commit(true); break;
      case 'cand-del': if (confirm('이 후보를 지울까요?')) { S.candidates = S.candidates.filter((x) => x !== ctx.c); commit(); location.hash = '#pick'; } break;
      case 'cand-bought': {
        const c = ctx.c; const s = c.sizes.find((x) => x.label === v); if (!s) break;
        const g = garmentFrom(c, s, { example: !!c.example });
        c.status = 'bought'; c.boughtSize = v; c.closetId = g.id;
        if (b.dataset.order) { const ord = PF.store.newOrder(S, [orderDraft(g)], { example: !!c.example }); commit(); location.hash = '#repair/' + ord.id; }
        else { commit(true); toast('옷장에 넣었어요 — 받으면 직접 재서 값을 고쳐 주세요'); }
      } break;
      case 'shop-size': mem.shopSize = mem.shopSize || {}; mem.shopSize[b.dataset.id] = v; refreshLive(); break;
      case 'shop-cand': { const p = SHOP.products.find((x) => x.id === b.dataset.id); if (S.candidates.some((x) => x.id === 'shop-' + p.id)) { toast('이미 후보에 있어요'); break; } S.candidates.unshift({ id: 'shop-' + p.id, name: p.name, shop: '핀핏 몰 (시제품)', url: '', cat: p.cat, price: p.price, chartKind: 'flat', status: 'open', note: '', example: true, createdAt: PF.now(), sizes: JSON.parse(JSON.stringify(p.sizes)) }); commit(); toast('후보에 담았어요 (예시)'); } break;
      case 'shop-order': {
        const p = SHOP.products.find((x) => x.id === b.dataset.id); const s = p.sizes.find((x) => x.label === v);
        const g = garmentFrom({ name: p.name, cat: p.cat, url: '', shop: '핀핏 몰' }, s, { example: true, brand: '핀핏 몰 (시제품)' });
        const ord = PF.store.newOrder(S, [orderDraft(g)], { example: true, title: `${p.name} ${v} 수선 (시제품 주문)` });
        PF.store.push(ord, 'me', null, '몰 시제품 주문 — 결제·배송 없음');
        commit(); location.hash = '#repair/' + ord.id; toast('시제품 주문을 만들었어요 — 결제 없음');
      } break;
      case 'order-add-garment': { if (PF.store.garmentsLocked(o)) { toast('보낸 링크가 살아 있어 옷 구성은 잠겨 있어요'); break; } const g = S.closet.find((x) => x.id === $('#add-g').value); if (g) { const dr = orderDraft(g); PF.store.addGarment(o, g, dr.targets, dr.cautions); markEdited(o); commit(true); } } break;
      case 'order-rm-garment': if (PF.store.garmentsLocked(o)) { toast('보낸 링크가 살아 있어 옷 구성은 잠겨 있어요'); break; } if (confirm('이 옷을 의뢰에서 뺄까요?')) { o.garments.splice(+b.dataset.gi, 1); markEdited(o); commit(true); } break;
      case 'order-unlock': if (confirm('지금 링크를 회수하고 옷 구성을 바꿀까요? 그 링크로 오는 회신은 더 받지 않고, 고친 뒤 새 링크(새 열쇠)를 수선사에게 다시 보내야 해요.')) { PF.store.revoke(o, 'changed'); delete mem.links[o.id]; commit(true); toast('링크를 회수했어요 — 옷을 넣거나 뺄 수 있어요'); } break;
      case 'target-add': { const g = o.garments[+b.dataset.gi]; const first = PF.fit.areas(PF.fit.groupOf(g.snap.cat))[0][0]; g.targets.push({ area: first, from: g.snap.values[first] != null ? g.snap.values[first] : null, to: null, how: '' }); markEdited(o); commit(true); } break;
      case 'target-del': o.garments[+b.dataset.gi].targets.splice(+b.dataset.ti, 1); markEdited(o); commit(true); break;
      case 'order-preview': { const probs = PF.store.validateOrder(o); sheet(`<header><h2>수선사가 보는 화면</h2><button class="iconbtn" data-act="sheet-close" aria-label="닫기">✕</button></header>${probs.length ? `<div class="banner bad"><span><b>이대로는 링크를 못 만들어요</b><br>${probs.map(e).join('<br>')}</span></div>` : ''}<p class="tiny">링크에 담기는 것이 이것뿐이에요. 내 메모·다른 옷·다른 의뢰·후기·지난 회신 메모와 견적은 들어가지 않아요.</p>${PF.orderSheet(PF.store.orderPayload(S, o))}`); } break;
      case 'order-link': try { mem.links[o.id] = await PF.store.shareLink(S, o, BASE); o.editedAfterShare = false; commit(true); toast('링크를 만들었어요 — 복사해서 수선사에게 직접 보내세요'); } catch (err) { toast('링크를 못 만들었어요: ' + err.message); const pb = $('[data-live="oprob"]'); if (pb) pb.scrollIntoView({ block: 'center' }); } break;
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
          if (!confirm(`백업(옷 ${st.closet.length} · 후보 ${st.candidates.length} · 의뢰 ${st.orders.length})으로 이 기기 기록(옷 ${S.closet.length} · 후보 ${S.candidates.length} · 의뢰 ${S.orders.length})을 바꿀까요?`)) break;
          S = st; commit(true); toast('백업을 불러왔어요');
        } catch (err) { toast(err.message); }
      } break;
      case 'sheet-close': closeSheet(); break;
    }
  }
  /* 옷 한 벌 → 의뢰 초안: 고칠 곳은 수선으로 맞출 수 있는 곳만, 범위를 넘는 곳은 「주의할 점」에 상담 요청으로. 편한 옷·치수 없는 옷은 빈 초안 */
  function orderDraft(g) {
    if (g.comfort) return { item: g, targets: [], cautions: '' };
    const ev = PF.fit.evaluate(S, g.cat, g.values);
    return { item: g, targets: PF.fit.draftTargets(ev), cautions: PF.fit.consultNote(ev) };
  }
  function garmentFrom(c, s, extra) {
    const values = {};
    for (const [k, v] of Object.entries(s.values || {})) if (PF.num(v) != null) values[k] = { v: PF.num(v), src: 'listed' };
    const g = Object.assign({ id: PF.uid(10), name: c.name, cat: c.cat, brand: c.shop || '', size: s.label, url: c.url || '', values, feel: {}, comfort: false, note: '쇼핑몰 표기 치수 — 받으면 직접 재서 고치기', createdAt: PF.now() }, extra || {});
    S.closet.unshift(g);
    return g;
  }

  /* ── 시작 ── */
  async function boot() {
    try {
      [C, EX, SHOP] = await Promise.all(['data/config.json', 'data/example.json', 'data/shop-sample.json'].map((u) => fetch(u, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); })));
    } catch (err) {
      view.innerHTML = `<div class="card"><h2>기준표를 못 읽었어요</h2><p class="fine">${e(err.message)} — 인터넷 연결을 보고 새로고침해 주세요.</p></div>`;
      return;
    }
    PF.fit.init(C);
    S = PF.store.load();
    const ok = PF.ls.put('pinfit.probe', 1);
    const sv = $('#saved');
    if (!ok && sv) { sv.className = 'saved bad'; sv.textContent = '이 브라우저는 저장을 막아요 — 닫으면 사라져요'; }
    else if (sv && S.updatedAt) sv.textContent = `저장됨 ${PF.date(S.updatedAt).split(' ').pop()}`;
    window.addEventListener('hashchange', route);
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    window.addEventListener('storage', (ev) => { if (ev.key === PF.store.KEY) { S = PF.store.load(); render(); toast('다른 창에서 바뀐 기록을 불러왔어요'); } });
    route();
  }
  boot();
})();
