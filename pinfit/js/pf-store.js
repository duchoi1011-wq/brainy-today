/* 핀핏 내 기록 — 이 기기 저장소(pinfit.owner.v1) 한 문서. 서버에 보내지 않는다.
   수선 의뢰는 건마다 열쇠를 만들어 링크로만 나간다. 회신은 열쇠가 맞고, 허용한 칸만, 순서가 새로울 때만 받는다. */
(function (G) {
  const PF = (G.PF = G.PF || {});
  const KEY = 'pinfit.owner.v1';
  const C = () => PF.fit.cfg();

  /* 몸 치수 이력 기록(pf-body) · 내 스타일(style) · 쇼핑몰 바로가기 설정(malls: fav 즐겨찾기 · hidden 숨김 · order 순서 · custom 직접 넣은 몰)도 이 문서에 둔다 */
  const S = (PF.store = {
    KEY,
    blank() {
      return { v: 1, createdAt: PF.now(), updatedAt: PF.now(), me: { nick: '', sex: 'x', body: {}, bodyLog: [], fitPref: { top: 'regular', bottom: 'regular' }, fitAdjust: { top: {}, bottom: {} } }, closet: [], candidates: [], orders: [], malls: { fav: null, hidden: [], order: [], custom: [] }, style: { text: '', styles: [], occ: [], colors: [], fit: '', budget: null, excl: [], fb: {}, savedAt: '' }, seenIntro: false };
    },
    load() {
      const s = PF.ls.get(KEY);
      if (!s || s.v !== 1) return S.blank();
      return S.migrate(s);
    },
    migrate(s) {
      const b = S.blank();
      s.me = Object.assign(b.me, s.me || {});
      s.me.fitPref = Object.assign({ top: 'regular', bottom: 'regular' }, s.me.fitPref || {});
      s.me.fitAdjust = Object.assign({ top: {}, bottom: {} }, s.me.fitAdjust || {});
      for (const k of ['closet', 'candidates', 'orders']) if (!Array.isArray(s[k])) s[k] = [];
      if (!Array.isArray(s.me.bodyLog)) s.me.bodyLog = [];
      /* 옛 「몸 치수」 칸(예시 아님)은 날짜가 붙은 기록으로 옮긴다 — 같은 날 넣은 값은 한 기록으로 */
      const old = Object.entries(s.me.body || {}).filter(([k, v]) => v && v.src !== 'example' && PF.num(v.v) != null && C().body[k]);
      if (old.length) {
        const byDay = {};
        for (const [k, v] of old) {
          const day = /^\d{4}-\d{2}-\d{2}/.test(v.at || '') ? v.at.slice(0, 10) : PF.bodyLog.today();
          const method = v.src === 'estimated' ? 'estimate' : 'tape';
          const e = (byDay[day + method] = byDay[day + method] || { id: PF.uid(8), date: day, method, source: '예전 핀핏 입력', values: {}, note: '', at: PF.now() });
          e.values[k] = PF.num(v.v);
          delete s.me.body[k];
        }
        for (const e of Object.values(byDay)) s.me.bodyLog.push(e);
      }
      s.malls = Object.assign({ fav: null, hidden: [], order: [], custom: [] }, s.malls || {});
      for (const k of ['hidden', 'order', 'custom']) if (!Array.isArray(s.malls[k])) s.malls[k] = [];
      /* 내 스타일(pf-style): 설정 칸 + 좋아요·관심없음(fb). 옛 기록엔 없으니 빈 값으로 */
      s.style = Object.assign(b.style, s.style && typeof s.style === 'object' ? s.style : {});
      for (const k of ['styles', 'occ', 'colors', 'excl']) if (!Array.isArray(s.style[k])) s.style[k] = [];
      if (!s.style.fb || typeof s.style.fb !== 'object' || Array.isArray(s.style.fb)) s.style.fb = {};
      for (const o of s.orders) {
        /* 옛 의뢰: 옷마다 고유 표(gk) — 회신은 이 표로 옷을 찾는다. 몸 치수는 부위마다 다시 골라야 보냄(옛 「전부 보내기」는 끔) */
        for (const g of o.garments || []) { if (!g.gk) g.gk = PF.uid(8); g.snap = g.snap || {}; if (!g.snap.src) g.snap.src = {}; }
        if (!o.bodyShare || typeof o.bodyShare !== 'object') o.bodyShare = {};
        if (!Array.isArray(o.oldShares)) o.oldShares = [];
      }
      return s;
    },
    save(s) {
      s.updatedAt = PF.now();
      return PF.ls.put(KEY, s);
    },
  });

  /* ── 예시 자료: 모두 example 표시 → 한 번에 지운다 ── */
  S.addExample = function (s, ex) {
    const me = s.me;
    for (const [k, v] of Object.entries(ex.me.body)) if (!me.body[k]) me.body[k] = { v, src: 'example', at: PF.now() };
    if (!me.sex || me.sex === 'x') me.sex = ex.me.sex;
    const tag = (o) => Object.assign(JSON.parse(JSON.stringify(o)), { example: true, createdAt: PF.now() });
    for (const g of ex.closet) if (!s.closet.some((c) => c.id === g.id)) s.closet.push(tag(g));
    for (const c of ex.candidates) if (!s.candidates.some((x) => x.id === c.id)) s.candidates.push(tag(c));
    return s;
  };
  S.clearExample = function (s) {
    for (const [k, v] of Object.entries(s.me.body)) if (v && v.src === 'example') delete s.me.body[k];
    s.closet = s.closet.filter((x) => !x.example);
    s.candidates = s.candidates.filter((x) => !x.example);
    s.orders = s.orders.filter((x) => !x.example);
    s.me.bodyLog = (s.me.bodyLog || []).filter((x) => !x.example);
    return s;
  };
  S.hasExample = (s) => Object.values(s.me.body).some((v) => v && v.src === 'example') || s.closet.some((x) => x.example) || s.candidates.some((x) => x.example) || s.orders.some((x) => x.example);

  /* ── 수선 의뢰 ── */
  S.newOrder = function (s, garments, extra) {
    const o = Object.assign({
      id: PF.uid(10), title: '', tailorName: '', goal: '', due: '', budget: '', bodyShare: {}, privateNote: '',
      garments: [], status: 'draft', history: [{ at: PF.now(), by: 'me', status: 'draft', memo: '의뢰 초안 만듦' }], share: null, oldShares: [], tailor: null, createdAt: PF.now(),
    }, extra || {});
    for (const g of garments) S.addGarment(o, g.item, g.targets, g.cautions);
    if (!o.title) o.title = o.garments.map((g) => g.snap.name).join(' · ').slice(0, 60) || '수선 의뢰';
    s.orders.unshift(o);
    return o;
  };
  /* 옷 한 벌을 의뢰에 담는다. 치수마다 출처(실측·쇼핑몰 표기·예시…)를 같이 담아 수선사가 볼 수 있게 한다 */
  S.addGarment = function (o, item, targets, cautions) {
    const values = {}, src = {};
    for (const [a, x] of Object.entries(item.values || {})) {
      const n = PF.num(x && x.v);
      if (n != null && n > 0) { values[a] = n; src[a] = (x && x.src) || 'measured'; }
    }
    o.garments.push({
      gk: PF.uid(8), gid: item.id,
      snap: { name: item.name || '이름 없는 옷', cat: item.cat, size: item.size || '', brand: item.brand || '', url: PF.safeUrl(item.url), img: /^https:\/\//.test(PF.safeUrl(item.img)) ? PF.safeUrl(item.img) : '', values, src, example: !!item.example },
      targets: (targets || []).map((t) => ({ area: t.area, from: PF.num(t.from), to: PF.num(t.to), how: t.how || '' })),
      cautions: cautions || '', links: item.url ? [PF.safeUrl(item.url)].filter(Boolean) : [],
    });
  };
  S.push = function (o, by, status, memo) {
    o.history.push({ at: PF.now(), by, status, memo: memo || '' });
    if (status) o.status = status;
  };

  /* 고칠 부위에 걸린 몸 치수 후보 — 의뢰인이 부위마다 골라야(bodyShare) 의뢰서에 들어간다 */
  S.bodyChoices = function (s, o) {
    const out = [], seen = new Set();
    for (const g of o.garments) {
      const group = PF.fit.groupOf(g.snap.cat);
      for (const t of g.targets) {
        const def = PF.fit.areaDef(group, t.area);
        if (!def || !def.body || seen.has(def.body)) continue;
        seen.add(def.body);
        out.push({ key: def.body, label: C().body[def.body].label, b: PF.fit.body(s.me, def.body) });
      }
    }
    return out;
  };

  /* 수선사가 보는 것만 골라 담는다 — 내 다른 옷·다른 의뢰·메모·후기·지난 회신 기록(메모·견적)은 넣지 않는다.
     지난 회신에서는 이어 쓸 번호(seq)만 넘긴다. 몸 치수는 고른 부위만. */
  S.orderPayload = function (s, o) {
    const body = {};
    for (const c of S.bodyChoices(s, o)) if (o.bodyShare && o.bodyShare[c.key] && c.b) body[c.key] = { v: c.b.v, src: c.b.src };
    return {
      k: 'order', v: 1, orderId: o.id, at: PF.now(), expires: o.share && o.share.expires,
      title: o.title, ownerNick: (s.me.nick || '').slice(0, 20) || '의뢰인', tailorName: o.tailorName, goal: o.goal, due: o.due, budget: o.budget, example: !!o.example,
      garments: o.garments.map((g, gi) => ({
        gi, gk: g.gk, name: g.snap.name, cat: g.snap.cat, size: g.snap.size, brand: g.snap.brand, url: g.snap.url, img: g.snap.img || '', values: g.snap.values, src: g.snap.src || {}, example: !!g.snap.example,
        targets: g.targets.map((t) => ({ area: t.area, from: PF.num(t.from), to: PF.num(t.to), how: t.how || '' })),
        cautions: g.cautions, links: (g.links || []).map(PF.safeUrl).filter(Boolean),
      })),
      body: Object.keys(body).length ? body : null,
      seq: o.share ? o.share.lastSeq || 0 : 0,
    };
  };

  /* 보내기 전 검사 — 빈 요청 · 빠진 값 · 0 이하 · 같은 부위 두 번 · 너무 긴 글은 잘라 보내지 않고 막는다 */
  S.validateOrder = function (o) {
    const errs = [];
    if (!o.garments.length) errs.push('옷이 한 벌도 없어요');
    if ((o.goal || '').length > 600) errs.push('전체 요청 글이 600자를 넘어요');
    o.garments.forEach((g, gi) => {
      const name = `${gi + 1}벌째 「${g.snap.name || '이름 없는 옷'}」`;
      const group = PF.fit.groupOf(g.snap.cat);
      if (!g.targets.length && !(g.cautions || '').trim() && !(o.goal || '').trim()) errs.push(`${name}: 고칠 곳이나 요청 글이 없어요`);
      if ((g.cautions || '').length > 400) errs.push(`${name}: 주의할 점이 400자를 넘어요`);
      const seen = new Set();
      g.targets.forEach((t, ti) => {
        const def = PF.fit.areaDef(group, t.area);
        const lab = `${name} ${ti + 1}번`;
        if (!def) { errs.push(`${lab}: 부위를 골라 주세요`); return; }
        const to = PF.num(t.to), from = PF.num(t.from), how = (t.how || '').trim();
        if (seen.has(t.area)) errs.push(`${lab}: ${def.label}이(가) 두 번 들어 있어요`);
        seen.add(t.area);
        if (to == null && !how) errs.push(`${lab} ${def.label}: 완성 치수나 요청 글을 넣어 주세요`);
        if (to != null && !(to > 0 && to < 300)) errs.push(`${lab} ${def.label}: 완성 치수 ${PF.fmt(to)}cm는 쓸 수 없는 값이에요`);
        if (from != null && !(from > 0 && from < 300)) errs.push(`${lab} ${def.label}: 지금 치수 ${PF.fmt(from)}cm는 쓸 수 없는 값이에요`);
        if (to != null && from != null && to === from && !how) errs.push(`${lab} ${def.label}: 지금과 완성 치수가 같아요 — 바꿀 양이나 요청 글을 넣어 주세요`);
        if (how.length > 120) errs.push(`${lab} ${def.label}: 요청 글이 120자를 넘어요`);
      });
    });
    return errs;
  };

  S.shareExpired = (sh) => !!(sh && sh.expires && !(new Date(sh.expires) > new Date()));
  S.shareLive = (o) => !!(o.share && !o.share.revoked && !S.shareExpired(o.share));
  /* 보낸 링크가 살아 있으면 옷 구성(넣기·빼기)은 잠근다 — 옛 회신이 다른 옷에 붙지 않게. 바꾸려면 링크를 회수하고 새 열쇠로 다시 보낸다 */
  S.garmentsLocked = (o) => S.shareLive(o);

  /* 링크 만들기: 처음 · 회수 뒤 · 기한 지남이면 새 열쇠와 새 기한, 살아 있으면 같은 열쇠로 지금 내용을 다시 담는다 */
  S.shareLink = async function (s, o, base) {
    const errs = S.validateOrder(o);
    if (errs.length) { const err = new Error(errs[0] + (errs.length > 1 ? ` (외 ${errs.length - 1}건)` : '')); err.problems = errs; throw err; }
    const expired = !!(o.share && !o.share.revoked && S.shareExpired(o.share));
    if (!o.share || o.share.revoked || expired) {
      if (o.share) o.oldShares.push({ id: o.share.id, revokedAt: o.share.revokedAt || PF.now(), reason: expired ? 'expired' : o.share.reason || 'revoked' });
      const days = C().share.expireDays;
      o.share = { id: PF.uid(12), key: PF.crypto.newKey(), createdAt: PF.now(), expires: new Date(Date.now() + days * 864e5).toISOString(), revoked: false, lastSeq: 0 };
      if (o.status === 'draft') S.push(o, 'me', 'shared', '수선사용 링크를 만듦');
      else S.push(o, 'me', null, expired ? '기한이 지나 새 열쇠·새 기한으로 링크를 다시 만듦 (옛 링크 회신은 받지 않음)' : '새 링크를 만듦 (이전 링크 회수)');
    }
    o.share.gks = o.garments.map((g) => g.gk);
    const packet = await PF.crypto.seal(S.orderPayload(s, o), o.share.key, o.share.id, 'order');
    return `${base}tailor.html#o=${packet}&k=${o.share.key}`;
  };
  S.revoke = function (o, reason) {
    if (!o.share || o.share.revoked) return false;
    o.share.revoked = true;
    o.share.revokedAt = PF.now();
    o.share.reason = reason || 'revoked';
    S.push(o, 'me', null, reason === 'changed' ? '옷 구성을 바꾸려고 링크 회수 — 새 링크(새 열쇠)를 다시 보내야 해요' : '수선사 링크 회수 — 이 링크로 온 회신은 더 받지 않음');
    return true;
  };

  /* ── 회신 받기 ── */
  S.findShare = function (s, shareId) {
    for (const o of s.orders) {
      if (o.share && o.share.id === shareId) return { o, revoked: !!o.share.revoked, reason: o.share.reason || 'revoked' };
      const old = (o.oldShares || []).find((x) => x.id === shareId);
      if (old) return { o, revoked: true, reason: old.reason || 'revoked' };
    }
    return null;
  };
  const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  S.cleanReply = function (o, d) {
    const cfg = C();
    if (!d || d.k !== 'reply' || d.v !== 1) throw new Error('회신 형식이 아니에요');
    if (d.orderId !== o.id) throw new Error('다른 의뢰의 회신이에요');
    if (!Number.isInteger(d.seq) || d.seq < 1) throw new Error('회신 번호가 없어요');
    if (!cfg.tailorStatuses.includes(d.status)) throw new Error('수선사가 바꿀 수 없는 상태예요');
    const max = cfg.share.memoMax;
    const gks = (o.share && o.share.gks) || null;
    const sameShape = !gks || (gks.length === o.garments.length && gks.every((k, i) => k === o.garments[i].gk));
    const per = [], used = new Set();
    for (const p of Array.isArray(d.per) ? d.per.slice(0, o.garments.length) : []) {
      if (!p || typeof p !== 'object') continue;
      /* 옷은 고유 표(gk)로 찾는다. 표가 없는 옛 회신은 링크 만든 뒤 옷 구성이 그대로일 때만 순번으로 받는다 */
      let gi = -1;
      if (typeof p.gk === 'string') gi = o.garments.findIndex((g) => g.gk === p.gk);
      else if (Number.isInteger(p.gi) && sameShape) gi = p.gi;
      const g = o.garments[gi];
      if (!g || used.has(gi)) continue;
      used.add(gi);
      const group = PF.fit.groupOf(g.snap.cat);
      const actual = {};
      for (const [a, v] of Object.entries((p.actual && typeof p.actual === 'object') ? p.actual : {})) {
        const n = PF.num(v);
        if (PF.fit.areaDef(group, a) && n != null && n > 0 && n < 300) actual[a] = PF.r1(n);
      }
      per.push({ gi, gk: g.gk, memo: str(p.memo, max), actual });
    }
    return { seq: d.seq, at: str(d.at, 40), status: d.status, memo: str(d.memo, max), eta: str(d.eta, 40), quote: str(d.quote, 60), tailorName: str(d.tailorName, 40), per };
  };
  S.applyReply = async function (s, packetText) {
    const ref = PF.parseShare(packetText);
    const packet = ref ? ref.packet : String(packetText || '').trim();
    const id = PF.crypto.peekId(packet);
    if (!id) return { ok: false, msg: '회신 링크나 코드가 아니에요' };
    const hit = S.findShare(s, id);
    if (!hit) return { ok: false, msg: '이 기기에 없는 의뢰의 회신이에요 — 의뢰를 만든 기기·브라우저에서 열어 주세요' };
    const o = hit.o;
    if (hit.revoked) {
      const msg = hit.reason === 'expired' ? '기한이 지나 바꾼 옛 링크의 회신이라 반영하지 않았어요 — 새 링크로 다시 받아 주세요'
        : hit.reason === 'changed' ? '옷 구성을 바꾸기 전 링크(회수함)의 회신이라 반영하지 않았어요 — 새 링크로 다시 받아 주세요'
        : '회수한 링크로 온 회신이라 반영하지 않았어요';
      return { ok: false, o, msg };
    }
    if (S.shareExpired(o.share)) return { ok: false, o, expired: true, msg: '기한이 지난 링크의 회신이라 반영하지 않았어요 — 의뢰에서 「새 링크로 갱신」을 눌러 수선사에게 다시 보내 주세요' };
    let d;
    try { d = (await PF.crypto.open(packet, o.share.key, 'reply')).data; } catch (e) { return { ok: false, o, msg: e.message }; }
    let r;
    try { r = S.cleanReply(o, d); } catch (e) { return { ok: false, o, msg: e.message }; }
    if (r.seq <= (o.share.lastSeq || 0)) return { ok: false, o, same: true, msg: '이미 반영한 회신이에요' };
    if (['received', 'reviewed', 'canceled'].includes(o.status)) return { ok: false, o, msg: `이미 「${C().orderStatus[o.status].label}」 상태라 수선사 회신으로 바꾸지 않았어요` };
    o.share.lastSeq = r.seq;
    o.tailor = { name: r.tailorName, memo: r.memo, eta: r.eta, quote: r.quote, per: r.per, at: PF.now(), sentAt: r.at };
    if (r.tailorName && !o.tailorName) o.tailorName = r.tailorName;
    o.history.push({ at: PF.now(), by: 'tailor', status: r.status, memo: r.memo, eta: r.eta, quote: r.quote });
    o.status = r.status;
    return { ok: true, o, reply: r, msg: `수선사 회신 반영: ${C().orderStatus[r.status].label}` };
  };

  /* ── 받음 · 후기는 나만 ── */
  S.receive = function (o) {
    if (['draft', 'received', 'reviewed', 'canceled'].includes(o.status)) return false;
    const note = o.status === 'done' ? '옷을 받음' : '옷을 받음 (수선사 완료 표시 전)';
    o.received = { at: PF.now() };
    S.push(o, 'me', 'received', note);
    return true;
  };
  S.review = function (s, o, review) {
    if (o.status !== 'received') return null;
    for (const p of review.per) {
      const g = o.garments[p.gi];
      const act = o.tailor && (o.tailor.per || []).find((x) => x.gi === p.gi);
      const t = g && g.targets.find((x) => x.area === p.area);
      if (act && act.actual && act.actual[p.area] != null) { p.final = act.actual[p.area]; p.finalSrc = 'tailor'; }
      else if (t && t.to != null) { p.final = t.to; p.finalSrc = 'target'; }
    }
    const changes = PF.fit.applyReview(s, o, review);
    o.review = { at: PF.now(), overall: review.overall, memo: str(review.memo, 1000), per: review.per, changes };
    S.push(o, 'me', 'reviewed', `후기 남김 — 다음 추천에 ${changes.length ? changes.length + '곳 반영' : '그대로 (모두 딱 맞음)'}`);
    return changes;
  };

  /* ── 백업 파일: 다른 기기로 옮기기 ── */
  S.exportBackup = async function (s, pass) {
    if (!pass) return JSON.stringify({ app: 'pinfit', kind: 'backup', v: 1, at: PF.now(), state: s });
    const pk = await PF.crypto.passKey(pass);
    const id = PF.uid(10);
    return JSON.stringify({ app: 'pinfit', kind: 'backup-enc', v: 1, at: PF.now(), salt: pk.salt, packet: await PF.crypto.seal(s, pk.key, id, 'backup') });
  };
  S.readBackup = async function (text, pass) {
    let j;
    try { j = JSON.parse(text); } catch (e) { throw new Error('핀핏 백업 파일이 아니에요'); }
    if (!j || j.app !== 'pinfit') throw new Error('핀핏 백업 파일이 아니에요');
    let st;
    if (j.kind === 'backup') st = j.state;
    else if (j.kind === 'backup-enc') {
      if (!pass) throw new Error('암호를 넣어 주세요');
      const pk = await PF.crypto.passKey(pass, j.salt);
      try { st = (await PF.crypto.open(j.packet, pk.key, 'backup')).data; } catch (e) { throw new Error('암호가 맞지 않아요'); }
    } else throw new Error('모르는 백업 종류예요');
    if (!st || st.v !== 1) throw new Error('백업 판이 맞지 않아요');
    return S.migrate(st);
  };
})(globalThis);
