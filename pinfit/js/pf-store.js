/* 핀핏 내 기록 — 이 기기 저장소(pinfit.owner.v1) 한 문서. 서버에 보내지 않는다.
   수선 의뢰는 건마다 열쇠를 만들어 링크로만 나간다. 회신은 열쇠가 맞고, 허용한 칸만, 순서가 새로울 때만 받는다. */
(function (G) {
  const PF = (G.PF = G.PF || {});
  const KEY = 'pinfit.owner.v1';
  const C = () => PF.fit.cfg();

  const S = (PF.store = {
    KEY,
    blank() {
      return { v: 1, createdAt: PF.now(), updatedAt: PF.now(), me: { nick: '', sex: 'x', body: {}, fitPref: { top: 'regular', bottom: 'regular' }, fitAdjust: { top: {}, bottom: {} } }, closet: [], candidates: [], orders: [], seenIntro: false };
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
    return s;
  };
  S.hasExample = (s) => Object.values(s.me.body).some((v) => v && v.src === 'example') || s.closet.some((x) => x.example) || s.candidates.some((x) => x.example) || s.orders.some((x) => x.example);

  /* ── 수선 의뢰 ── */
  S.newOrder = function (s, garments, extra) {
    const o = Object.assign({
      id: PF.uid(10), title: '', tailorName: '', goal: '', due: '', budget: '', includeBody: false, privateNote: '',
      garments: [], status: 'draft', history: [{ at: PF.now(), by: 'me', status: 'draft', memo: '의뢰 초안 만듦' }], share: null, oldShares: [], tailor: null, createdAt: PF.now(),
    }, extra || {});
    for (const g of garments) S.addGarment(o, g.item, g.targets);
    if (!o.title) o.title = o.garments.map((g) => g.snap.name).join(' · ').slice(0, 60) || '수선 의뢰';
    s.orders.unshift(o);
    return o;
  };
  S.addGarment = function (o, item, targets) {
    const values = {};
    for (const [a, x] of Object.entries(item.values || {})) if (PF.num(x && x.v) != null) values[a] = PF.num(x.v);
    o.garments.push({ gid: item.id, snap: { name: item.name, cat: item.cat, size: item.size || '', brand: item.brand || '', url: PF.safeUrl(item.url), values }, targets: (targets || []).map((t) => ({ area: t.area, from: PF.num(t.from), to: PF.num(t.to), how: t.how || '' })), cautions: '', links: item.url ? [PF.safeUrl(item.url)].filter(Boolean) : [] });
  };
  S.push = function (o, by, status, memo) {
    o.history.push({ at: PF.now(), by, status, memo: memo || '' });
    if (status) o.status = status;
  };

  /* 수선사가 보는 것만 골라 담는다 — 내 다른 옷·다른 의뢰·메모·후기는 넣지 않는다 */
  S.orderPayload = function (s, o) {
    const cfg = C();
    const body = {};
    if (o.includeBody) {
      for (const g of o.garments) {
        const group = PF.fit.groupOf(g.snap.cat);
        for (const t of g.targets) {
          const def = PF.fit.areaDef(group, t.area);
          if (def && def.body) { const b = PF.fit.body(s.me, def.body); if (b) body[def.body] = { v: b.v, src: b.src }; }
        }
      }
    }
    return {
      k: 'order', v: 1, orderId: o.id, at: PF.now(), expires: o.share && o.share.expires,
      title: o.title, ownerNick: (s.me.nick || '').slice(0, 20) || '의뢰인', tailorName: o.tailorName, goal: o.goal, due: o.due, budget: o.budget,
      garments: o.garments.map((g, gi) => ({ gi, name: g.snap.name, cat: g.snap.cat, size: g.snap.size, brand: g.snap.brand, url: g.snap.url, values: g.snap.values, targets: g.targets, cautions: g.cautions, links: (g.links || []).map(PF.safeUrl).filter(Boolean) })),
      body: o.includeBody ? body : null,
      history: o.history.filter((h) => h.by === 'tailor' || cfg.orderStatus[h.status]).map((h) => ({ at: h.at, by: h.by, status: h.status, memo: h.by === 'tailor' ? h.memo : '' })),
      last: o.tailor ? { status: o.status, memo: o.tailor.memo, eta: o.tailor.eta, quote: o.tailor.quote, per: o.tailor.per, seq: o.share ? o.share.lastSeq : 0 } : null,
    };
  };

  /* 링크 만들기: 처음이면 열쇠를 새로, 이미 있으면 같은 열쇠로 지금 내용을 다시 담는다 */
  S.shareLink = async function (s, o, base) {
    if (!o.garments.length) throw new Error('옷이 한 벌도 없어요');
    if (!o.share || o.share.revoked) {
      if (o.share) o.oldShares.push({ id: o.share.id, revokedAt: o.share.revokedAt || PF.now() });
      const days = C().share.expireDays;
      o.share = { id: PF.uid(12), key: PF.crypto.newKey(), createdAt: PF.now(), expires: new Date(Date.now() + days * 864e5).toISOString(), revoked: false, lastSeq: 0 };
      if (o.status === 'draft') S.push(o, 'me', 'shared', '수선사용 링크를 만듦');
      else S.push(o, 'me', null, '새 링크를 만듦 (이전 링크 회수)');
    }
    const packet = await PF.crypto.seal(S.orderPayload(s, o), o.share.key, o.share.id, 'order');
    return `${base}tailor.html#o=${packet}&k=${o.share.key}`;
  };
  S.revoke = function (o) {
    if (!o.share || o.share.revoked) return false;
    o.share.revoked = true;
    o.share.revokedAt = PF.now();
    S.push(o, 'me', null, '수선사 링크 회수 — 이 링크로 온 회신은 더 받지 않음');
    return true;
  };

  /* ── 회신 받기 ── */
  S.findShare = function (s, shareId) {
    for (const o of s.orders) {
      if (o.share && o.share.id === shareId) return { o, revoked: !!o.share.revoked };
      if ((o.oldShares || []).some((x) => x.id === shareId)) return { o, revoked: true };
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
    const per = [];
    for (const p of Array.isArray(d.per) ? d.per.slice(0, o.garments.length) : []) {
      const g = o.garments[p && p.gi];
      if (!g || !Number.isInteger(p.gi)) continue;
      const group = PF.fit.groupOf(g.snap.cat);
      const actual = {};
      for (const [a, v] of Object.entries((p.actual && typeof p.actual === 'object') ? p.actual : {})) {
        const n = PF.num(v);
        if (PF.fit.areaDef(group, a) && n != null && n > 0 && n < 300) actual[a] = PF.r1(n);
      }
      per.push({ gi: p.gi, memo: str(p.memo, max), actual });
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
    if (hit.revoked) return { ok: false, o, msg: '회수한 링크로 온 회신이라 반영하지 않았어요' };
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
