/* 핀핏 수선사 화면 — 받은 의뢰 링크 하나만 연다. 의뢰인의 다른 기록은 이 화면에 오지 않는다.
   이 기기 저장(pinfit.tailor.v1)에는 내가 연 의뢰만 남는다. 회신은 같은 열쇠로 잠근 링크로 의뢰인에게 돌려준다. */
(function () {
  const PF = window.PF;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const e = PF.esc;
  const KEY = 'pinfit.tailor.v1';
  const BASE = new URL('./', location.href).href;
  const view = $('#view');
  let C;
  let T = { v: 1, orders: {} };
  let cur = null;
  let lastLink = '';

  const save = () => {
    const ok = PF.ls.put(KEY, T);
    const s = $('#saved');
    if (s) { s.className = 'saved' + (ok ? '' : ' bad'); s.textContent = ok ? '이 기기에 저장됨' : '저장 안 됨 — 창을 닫으면 사라져요'; }
    return ok;
  };
  function toast(msg) {
    $$('.toast').forEach((t) => t.remove());
    const t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3200);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (x) { ok = false; }
      ta.remove(); return ok;
    }
  }

  /* 기한이 지난 의뢰는 이 기기에서 내용을 지우고(열쇠 포함) 「기한 지남」 표만 남긴다 — 열람·회신 막기 */
  const expiredAt = (exp) => !!(exp && !(new Date(exp) > new Date()));
  function purgeExpired() {
    let changed = false;
    for (const [id, x] of Object.entries(T.orders)) {
      if (!x || x.expired || !x.p || !expiredAt(x.p.expires)) continue;
      T.orders[id] = { expired: true, expires: x.p.expires, openedAt: x.openedAt };
      changed = true;
    }
    if (changed) save();
  }

  async function openLink(text) {
    const ref = PF.parseShare(text);
    if (!ref || ref.type !== 'order' || !ref.key) throw new Error('의뢰 링크가 아니에요 — 의뢰인이 보낸 링크 전체를 붙여 넣어 주세요');
    const { shareId, data } = await PF.crypto.open(ref.packet, ref.key, 'order');
    if (!data || data.k !== 'order' || !Array.isArray(data.garments)) throw new Error('의뢰서 모양이 아니에요');
    if (expiredAt(data.expires)) {
      const prev = T.orders[shareId];
      T.orders[shareId] = { expired: true, expires: data.expires, openedAt: prev && prev.openedAt ? prev.openedAt : PF.now() };
      save();
      throw new Error(`기한(${PF.day(data.expires)})이 지난 의뢰 링크라 열지 않았어요 — 의뢰인에게 새 링크를 받아 주세요`);
    }
    const old = T.orders[shareId] && !T.orders[shareId].expired ? T.orders[shareId] : null;
    const newer = !old || String(data.at) >= String(old.p.at);
    /* 의뢰서에는 지난 회신 내용이 없고 이어 쓸 번호(seq)만 있다 */
    const seqIn = Number.isInteger(data.seq) ? data.seq : (data.last && Number.isInteger(data.last.seq)) ? data.last.seq : 0;
    T.orders[shareId] = {
      key: ref.key,
      p: newer ? data : old.p,
      seq: Math.max(old ? old.seq : 0, seqIn),
      state: old ? old.state : { status: '', memo: '', eta: '', quote: '', per: {} },
      replies: old ? old.replies : [],
      openedAt: old ? old.openedAt : PF.now(),
    };
    save();
    return shareId;
  }

  function route() {
    const h = location.hash.slice(1);
    const q = new URLSearchParams(h);
    if (q.get('o')) {
      const raw = location.hash;
      history.replaceState(null, '', location.pathname + location.search);
      openLink(raw).then((id) => { location.hash = '#s=' + id; }).catch((err) => renderList(err.message));
      return;
    }
    const id = q.get('s');
    purgeExpired();
    if (id && T.orders[id] && T.orders[id].expired) return renderList('이 의뢰는 기한이 지나 이 기기에서 내용을 지웠어요. 의뢰인에게 새 링크를 받아 주세요.');
    if (id && T.orders[id]) return renderOrder(id);
    renderList(id ? '이 기기에 없는 의뢰예요 — 의뢰인이 보낸 링크를 다시 열어 주세요' : '');
  }

  function renderList(err) {
    cur = null;
    const list = Object.entries(T.orders).sort((a, b) => String(b[1].openedAt).localeCompare(String(a[1].openedAt)));
    view.innerHTML = `<div><span class="eyebrow">핀핏 · 수선사용</span><h1>받은 수선 의뢰</h1></div>
      ${err ? `<div class="banner bad">${e(err)}</div>` : ''}
      <p class="fine">의뢰인이 보낸 링크를 열면 그 의뢰 한 건만 보여요. 이 화면은 이 기기에서 연 의뢰만 기억해요.</p>
      ${list.length ? `<section class="card"><div class="list">${list.map(([id, x]) => x.expired ? `<div class="item"><span class="grow"><b>기한 지난 의뢰</b><span class="tiny">${e(PF.day(x.expires))}에 끝남 · 내용은 이 기기에서 지웠어요 · 의뢰인에게 새 링크를 받아 주세요</span></span><button class="btn sm ghost" data-act="forget-id" data-id="${e(id)}">목록에서 빼기</button></div>` : `<a class="item" href="#s=${id}"><span class="thumb">${x.p.garments[0] ? PF.preview(x.p.garments[0].cat, x.p.garments[0].values, x.p.garments[0].targets) : ''}</span><span class="grow"><b>${e(x.p.title)}</b><span class="row"><span class="pill">${e(x.p.ownerNick)}</span>${x.state.status ? `<span class="pill brass">${e(C.orderStatus[x.state.status].label)}</span>` : '<span class="pill warn">아직 회신 안 함</span>'}</span></span><span class="chev">›</span></a>`).join('')}</div></section>` : ''}
      <section class="card"><h2>의뢰 링크 붙여넣기</h2><textarea id="paste" rows="3" placeholder="의뢰인이 보낸 링크"></textarea><button class="btn" data-act="paste">열기</button></section>`;
  }

  function renderOrder(id) {
    cur = id;
    const x = T.orders[id];
    const p = x.p;
    const st = x.state;
    const statusBtns = C.tailorStatuses.map((s) => `<button data-act="status" data-v="${s}" aria-pressed="${st.status === s}">${e(C.orderStatus[s].label)}</button>`).join('');
    const per = p.garments.map((g) => {
      const ps = st.per[g.gi] || {};
      const group = PF.fit.groupOf(g.cat);
      const tl = (g.targets || []).filter((t) => PF.fit.areaDef(group, t.area));
      return `<div class="stack s"><b>${e(g.name)}</b>
        <label class="field"><span>이 옷 메모</span><textarea data-per="${g.gi}" data-f="memo" rows="2" maxlength="${C.share.memoMax}" placeholder="예: 기장 4cm 줄임, 원래 밑단 살림">${e(ps.memo || '')}</textarea></label>
        ${tl.length ? `<div class="grid3">${tl.map((t) => { const def = PF.fit.areaDef(group, t.area) || { label: t.area }; return `<label class="field"><span>${e(def.label)} 수선 뒤${PF.num(t.to) != null ? ` (목표 ${PF.fmt(t.to)})` : ''}</span><input type="number" step="0.5" inputmode="decimal" data-per="${g.gi}" data-a="${t.area}" value="${ps.actual && ps.actual[t.area] != null ? PF.fmt(ps.actual[t.area]) : ''}"></label>`; }).join('')}</div>` : ''}</div>`;
    }).join('<div class="hr"></div>');
    view.innerHTML = `<a class="iconbtn" style="align-self:flex-start" href="#">← 받은 의뢰</a>
      ${PF.orderSheet(p)}
      <section class="card accent" id="work"><span class="eyebrow">수선사 회신</span><h2>진행 상황 알려 주기</h2>
        <p class="fine">상태와 메모를 고르고 「회신 링크 만들기」를 누른 뒤, 그 링크를 의뢰인에게 보내 주세요. <b>「받음」과 후기는 의뢰인만</b> 할 수 있어요.</p>
        <div class="seg" role="group" aria-label="진행 상태" style="width:100%">${statusBtns}</div>
        <div class="grid2"><label class="field"><span>완료 예정</span><input type="text" data-s="eta" maxlength="40" value="${e(st.eta)}" placeholder="예: 12월 23일 오후"></label>
        <label class="field"><span>견적</span><input type="text" data-s="quote" maxlength="60" value="${e(st.quote)}" placeholder="예: 15,000원"></label></div>
        <label class="field"><span>의뢰인에게 메모</span><textarea data-s="memo" maxlength="${C.share.memoMax}" placeholder="예: 접수했어요. 밑단은 체인 스티치로 할게요.">${e(st.memo)}</textarea></label>
        <details ${Object.keys(st.per).length ? 'open' : ''}><summary>옷마다 메모 · 수선 뒤 잰 값</summary><div class="stack">${per}</div></details>
        <button class="btn" data-act="reply">회신 링크 만들기</button>
        <div id="replyout">${lastLink ? replyOut(lastLink) : ''}</div></section>
      ${x.replies.length ? `<section class="card"><h2>보낸 회신</h2><ul class="timeline">${x.replies.slice().reverse().map((r) => `<li><time>${e(PF.date(r.at))}</time><span><b>${e(C.orderStatus[r.status].label)}</b> ${e(r.memo || '')} <span class="tiny">#${r.seq}</span></span></li>`).join('')}</ul></section>` : ''}
      <button class="btn sm danger" style="align-self:flex-start" data-act="forget">이 기기에서 이 의뢰 지우기</button>`;
  }
  function replyOut(link) {
    const qr = PF.qrSvg ? PF.qrSvg(link, '회신 링크 QR') : '';
    return `${qr ? `<div class="qr">${qr}<p class="tiny grow">의뢰인이 매장에 있으면 폰 카메라로 이 QR을 찍게 하세요 — 의뢰를 만든 그 폰에서 열려야 반영돼요.</p></div>` : ''}<div class="linkbox">${e(link)}</div><div class="row"><button class="btn sm" data-act="copy">복사</button>${navigator.share ? '<button class="btn sm ghost" data-act="share">공유…</button>' : ''}</div>
      <p class="tiny">이 링크는 의뢰인의 기기에서만 열려요(열쇠가 그 기기에 있음). 메신저로 의뢰인에게 보내 주세요.</p>`;
  }

  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (!cur) return;
    const x = T.orders[cur];
    if (t.dataset.s) { x.state[t.dataset.s] = t.value; save(); return; }
    if (t.dataset.per != null) {
      const ps = (x.state.per[t.dataset.per] = x.state.per[t.dataset.per] || { memo: '', actual: {} });
      if (t.dataset.f === 'memo') ps.memo = t.value;
      else if (t.dataset.a) { const n = PF.num(t.value); if (n == null) delete ps.actual[t.dataset.a]; else ps.actual[t.dataset.a] = n; }
      save();
    }
  });
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    const x = cur && T.orders[cur];
    if (a === 'paste') {
      try { const id = await openLink($('#paste').value); location.hash = '#s=' + id; } catch (err) { toast(err.message); }
    } else if (a === 'status') {
      x.state.status = b.dataset.v; save();
      $$('[data-act="status"]').forEach((y) => y.setAttribute('aria-pressed', y.dataset.v === b.dataset.v));
    } else if (a === 'reply') {
      $$('[data-s], [data-per]').forEach((el) => el.dispatchEvent(new Event('change', { bubbles: true })));
      if (expiredAt(x.p.expires)) { purgeExpired(); renderList('기한이 지난 의뢰라 회신을 만들지 않았어요 — 의뢰인에게 새 링크를 받아 주세요'); return; }
      if (!x.state.status) { toast('진행 상태를 먼저 골라 주세요'); return; }
      const seq = x.seq + 1;
      /* 옷은 고유 표(gk)로 알려 준다 — 의뢰인이 옷 구성을 바꿨다면 다른 옷에 잘못 붙지 않는다 */
      const per = Object.entries(x.state.per).map(([gi, v]) => { const g = x.p.garments.find((y) => y.gi === +gi) || {}; return { gi: +gi, gk: g.gk, memo: v.memo || '', actual: v.actual || {} }; }).filter((v) => v.memo || Object.keys(v.actual).length);
      const body = { k: 'reply', v: 1, orderId: x.p.orderId, seq, at: PF.now(), status: x.state.status, memo: x.state.memo, eta: x.state.eta, quote: x.state.quote, tailorName: x.p.tailorName || '', per };
      try {
        const packet = await PF.crypto.seal(body, x.key, cur, 'reply');
        x.seq = seq;
        x.replies.push({ seq, at: body.at, status: body.status, memo: body.memo });
        save();
        lastLink = `${BASE}#r=${packet}`;
        renderOrder(cur);
        $('#replyout').scrollIntoView({ block: 'center' });
        toast('회신 링크를 만들었어요 — 의뢰인에게 보내 주세요');
      } catch (err) { toast('회신을 못 만들었어요: ' + err.message); }
    } else if (a === 'copy') {
      toast((await copy(lastLink)) ? '복사했어요' : '복사가 안 됐어요 — 글을 길게 눌러 복사하세요');
    } else if (a === 'share') {
      try { await navigator.share({ title: '수선 진행 회신', text: `${x.p.title} — ${C.orderStatus[x.state.status].label}`, url: lastLink }); } catch (err) { /* 닫음 */ }
    } else if (a === 'forget-id') {
      delete T.orders[b.dataset.id]; save(); renderList('');
    } else if (a === 'forget') {
      if (confirm('이 기기에서 이 의뢰를 지울까요? 의뢰인 쪽 기록은 그대로예요.')) { delete T.orders[cur]; save(); location.hash = ''; }
    }
  });
  window.addEventListener('hashchange', () => { lastLink = ''; route(); });

  (async function boot() {
    try {
      const r = await fetch('data/config.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error('기준표 ' + r.status);
      C = await r.json();
    } catch (err) {
      view.innerHTML = `<div class="card"><h2>기준표를 못 읽었어요</h2><p class="fine">${e(err.message)} — 새로고침해 주세요.</p></div>`;
      return;
    }
    PF.fit.init(C);
    const saved = PF.ls.get(KEY);
    if (saved && saved.v === 1 && saved.orders) T = saved;
    purgeExpired();
    route();
  })();
})();
