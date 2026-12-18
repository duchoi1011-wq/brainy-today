/* 핀핏 몸 치수 이력 — 날짜 · 측정 방식 · 출처가 붙은 기록(me.bodyLog)을 모으고, 옷 계산에 쓸 값을 고른다.
   고르는 순서: 최근 줄자·수선사 실측 → (허벅지는 좌우 실측 중 큰 값) → 그 밖의 가장 새 기록을 「과거 · 인바디 추정」으로만.
   복부둘레 ≠ 바지 허리 · 팔둘레 ≠ 팔길이 · 근육둘레는 참고만 — 서로 바꿔 쓰지 않는다. 저장은 하지 않는다(pf-store 몫). */
(function (G) {
  const PF = (G.PF = G.PF || {});
  const C = () => PF.fit.cfg();
  const DAY = 864e5;

  const B = (PF.bodyLog = {});
  B.today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  B.methodOf = (m) => (C().bodyMethods[m] ? m : 'other');
  B.kind = (e) => (C().bodyMethods[B.methodOf(e.method)] || {}).kind || 'old';
  /* recent = 날수 안 실측 · past = 오래된 실측이나 옛 기록 · est = 인바디·추정 */
  B.status = function (e, now) {
    const k = B.kind(e);
    if (k === 'estimated') return 'est';
    if (k === 'measured') {
      const age = ((now ? new Date(now) : new Date()) - new Date(e.date)) / DAY;
      return age <= C().bodyLog.freshDays ? 'recent' : 'past';
    }
    return 'past';
  };
  B.statusLabel = { recent: '최근 실측', past: '과거', est: '추정' };
  B.list = (me) => (Array.isArray(me && me.bodyLog) ? me.bodyLog.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.at || '').localeCompare(String(a.at || ''))) : []);

  /* 옷 계산에 쓸 값 하나 — 없으면 null. src: measured(최근 실측) · past(과거 실측·옛 기록) · inbody(인바디) · estimated(추정) */
  B.best = function (me, key, now) {
    const def = C().body[key];
    if (!def || def.ref) return null;
    const list = B.list(me);
    const pick = (e, v, st) => ({ v, src: st === 'recent' ? 'measured' : B.methodOf(e.method) === 'inbody' ? 'inbody' : st === 'est' ? 'estimated' : 'past', at: e.date, id: e.id, method: B.methodOf(e.method), status: st, why: `${(C().bodyMethods[B.methodOf(e.method)] || {}).short || ''} ${String(e.date || '').slice(0, 7).replace('-', '.')}`.trim() });
    const has = (e, k) => e.values && PF.num(e.values[k]) != null && PF.num(e.values[k]) > 0;
    for (const e of list) if (has(e, key) && B.status(e, now) === 'recent') return pick(e, PF.num(e.values[key]), 'recent');
    if (def.fromSides) {
      for (const e of list) {
        if (B.status(e, now) !== 'recent') continue;
        const vs = def.fromSides.filter((k) => has(e, k)).map((k) => PF.num(e.values[k]));
        if (vs.length) return Object.assign(pick(e, Math.max(...vs), 'recent'), { sides: true });
      }
    }
    /* 최근 실측이 없으면 가장 새 기록 하나(같은 기록 안에서는 그 부위 값 → 좌우 큰 값) */
    for (const e of list) {
      if (has(e, key)) return pick(e, PF.num(e.values[key]), B.status(e, now));
      const vs = (def.fromSides || []).filter((k) => has(e, k)).map((k) => PF.num(e.values[k]));
      if (vs.length) return Object.assign(pick(e, Math.max(...vs), B.status(e, now)), { sides: true });
    }
    return null;
  };

  /* 화면의 「지금 값」 칸에서 고친 값 — 오늘 줄자 실측 기록 하나에 모은다 */
  B.setToday = function (me, key, v) {
    me.bodyLog = Array.isArray(me.bodyLog) ? me.bodyLog : [];
    const today = B.today();
    let e = me.bodyLog.find((x) => x.date === today && x.method === 'tape' && x.quick);
    const n = PF.num(v);
    if (n == null || !(n > 0)) {
      if (e) { delete e.values[key]; if (!Object.keys(e.values).length) me.bodyLog = me.bodyLog.filter((x) => x !== e); }
      return null;
    }
    if (!e) { e = { id: PF.uid(8), date: today, method: 'tape', source: '직접 잼(빠른 입력)', values: {}, note: '', quick: true, at: PF.now() }; me.bodyLog.push(e); }
    e.values[key] = PF.r1(n);
    return e;
  };

  /* ── 붙여 넣은 글 · JSON 을 기록으로 ── */
  const norm = (s) => String(s || '').replace(/[\s()（）·_-]/g, '').toLowerCase();
  function keyOfLabel(label, method) {
    const w = norm(label);
    if (!w) return null;
    const body = C().body;
    if (body[label]) return label;
    let best = null, len = 0;
    for (const [k, d] of Object.entries(body)) {
      for (const a of [d.label].concat(d.aka || [])) {
        const n = norm(a);
        if (w === n) return fixKey(k, method);
        if (w.startsWith(n) && n.length > len) { best = k; len = n.length; }
      }
    }
    return best ? fixKey(best, method) : null;
  }
  /* 인바디·추정의 「허리」는 배 둘레(복부)다 — 바지 허리로 넣지 않는다 */
  const fixKey = (k, method) => (k === 'waist' && ['inbody', 'estimate'].includes(method) ? 'abdomen' : k);
  function methodOfWord(t) {
    const s = String(t || '');
    if (/인바디|inbody|체성분/i.test(s)) return 'inbody';
    if (/수선사|매장|테일러/.test(s)) return 'tailor';
    if (/추정/.test(s)) return 'estimate';
    if (/옛|과거|예전|old/i.test(s)) return 'old';
    if (/줄자|실측|직접/.test(s)) return 'tape';
    return null;
  }
  function dateOf(t) {
    const m = /(\d{4})[.\-/년\s]*(\d{1,2})?(?:[.\-/월\s]*(\d{1,2}))?/.exec(String(t || ''));
    if (!m || +m[1] < 1950 || +m[1] > 2100) return null;
    const mo = m[2] ? Math.min(12, Math.max(1, +m[2])) : 1, d = m[3] ? Math.min(31, Math.max(1, +m[3])) : 1;
    return { date: `${m[1]}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, raw: m[0], rough: !m[3] };
  }

  /* 한 기록을 안전한 모양으로 — 모르는 부위 · 0 이하 · 터무니없는 값은 빼고 문제로 알린다 */
  B.clean = function (x, problems, at) {
    const where = at || '기록';
    const method = B.methodOf(x && (C().bodyMethods[x.method] ? x.method : methodOfWord(x.method)) || 'other');
    const dt = dateOf(x && x.date);
    if (!dt) { problems.push(`${where}: 날짜를 못 읽었어요 (예: 2026-12-06)`); return null; }
    const values = {};
    for (const [k0, v] of Object.entries((x && x.values) || {})) {
      const k = C().body[k0] ? fixKey(k0, method) : keyOfLabel(k0, method);
      const n = PF.num(v);
      if (!k) { problems.push(`${where}: 「${String(k0).slice(0, 20)}」은 모르는 부위라 뺐어요`); continue; }
      if (n == null || !(n > 0)) continue;
      const max = k === 'weight' ? 400 : 260;
      if (n > max) { problems.push(`${where}: ${C().body[k].label} ${n}은 쓸 수 없는 값이라 뺐어요`); continue; }
      values[k] = PF.r1(n);
    }
    if (!Object.keys(values).length) { problems.push(`${where}: 넣을 숫자가 없어요`); return null; }
    return { id: PF.uid(8), date: dt.date, method, source: String((x && x.source) || '').slice(0, 40), values, note: String((x && x.note) || '').slice(0, 200), at: PF.now() };
  };

  /* 줄마다 「날짜 방식 | 부위 숫자 · 부위 숫자 …」. JSON({entries:[…]} 또는 배열)도 받는다 */
  B.parse = function (text) {
    const t = String(text || '').trim();
    const problems = [];
    if (!t) return { entries: [], problems: ['붙여 넣은 글이 없어요'] };
    if (/^[[{]/.test(t)) {
      let j;
      try { j = JSON.parse(t); } catch (e) { return { entries: [], problems: ['JSON 모양이 아니에요 — 괄호·쉼표를 확인해 주세요'] }; }
      const arr = Array.isArray(j) ? j : Array.isArray(j.entries) ? j.entries : Array.isArray(j.bodyLog) ? j.bodyLog : null;
      if (!arr) return { entries: [], problems: ['entries 목록을 못 찾았어요'] };
      const entries = arr.slice(0, 200).map((x, i) => B.clean(x, problems, `${i + 1}번째`)).filter(Boolean);
      return { entries, problems };
    }
    const entries = [];
    let cur = null;
    t.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !/^#|^\/\//.test(l)).forEach((line, i) => {
      const dt = dateOf(line.slice(0, 16));
      const pairs = [];
      const rest = dt ? line.slice(line.indexOf(dt.raw) + dt.raw.length) : line;
      const re = /([가-힣A-Za-z][가-힣A-Za-z\s()]*?)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*(?:cm|kg|센치|키로)?/g;
      let m;
      const head = rest.split(/[|:：]/)[0];
      while ((m = re.exec(rest))) pairs.push([m[1].trim(), m[2]]);
      if (dt) {
        const method = methodOfWord(head) || methodOfWord(line) || 'other';
        const src = head.replace(/^[\s\-–—:]+/, '').replace(/[|:：].*$/, '').trim();
        cur = { date: dt.date, method, source: /\d/.test(src) ? '' : src.slice(0, 40), values: {} };
        entries.push(cur);
      }
      if (!cur) { problems.push(`${i + 1}째 줄: 맨 앞에 날짜가 있어야 해요 (예: 2026-12-06 인바디 | 가슴 0)`); return; }
      for (const [lab, num] of pairs) {
        if (/^(인바디|줄자|실측|옛|과거|추정|기록|수선사|매장)$/.test(lab.replace(/\s/g, ''))) continue;
        const k = keyOfLabel(lab, cur.method);
        if (!k) {
          if (/팔둘레|상완|허벅지|근육/.test(lab.replace(/\s/g, ''))) problems.push(`${i + 1}째 줄: 「${lab}」은 왼·오른을 붙여 주세요 (예: 왼팔둘레)`);
          else problems.push(`${i + 1}째 줄: 「${lab}」은 모르는 부위라 뺐어요`);
          continue;
        }
        cur.values[k] = num;
      }
    });
    return { entries: entries.map((x, i) => B.clean(x, problems, `${i + 1}번째 기록`)).filter(Boolean), problems };
  };

  const finger = (e) => `${e.date}|${e.method}|${Object.keys(e.values).sort().map((k) => k + '=' + e.values[k]).join(',')}`;
  /* 이미 있는 기록(같은 날 · 같은 방식 · 같은 값)은 건너뛴다. 몸 치수 이력 말고는 아무것도 바꾸지 않는다 */
  B.merge = function (me, entries) {
    me.bodyLog = Array.isArray(me.bodyLog) ? me.bodyLog : [];
    const have = new Set(me.bodyLog.map(finger));
    let added = 0, skipped = 0;
    for (const e of entries) {
      if (have.has(finger(e))) { skipped++; continue; }
      me.bodyLog.push(e); have.add(finger(e)); added++;
    }
    return { added, skipped };
  };

  /* ── 기기 옮기기 링크: 치수 기록만 한 꾸러미로 암호화 → #body=<꾸러미>&k=<열쇠> ──
     수선 의뢰 링크와 따로(열쇠 · 공유 id · AAD 종류 'body'가 다름). 원문·열쇠·링크는 어디에도 남기지 않는다. */
  const SH = (B.share = {});
  SH.MAX_LEN = 200000;
  SH.payload = (entries) => ({ pinfit: 'body', v: 1, entries: (entries || []).filter((x) => x && x.values && !x.example).slice(0, 200).map((x) => {
    const o = { date: x.date, method: x.method, values: Object.assign({}, x.values) };
    if (x.source) o.source = x.source;
    if (x.note) o.note = x.note;
    return o;
  }) });
  SH.make = async function (entries, base) {
    const p = SH.payload(entries);
    if (!p.entries.length) throw new Error('옮길 치수 기록이 없어요');
    const key = PF.crypto.newKey();
    const packet = await PF.crypto.seal(p, key, PF.uid(12), 'body');
    return { link: `${base}#body=${packet}&k=${key}`, count: p.entries.length };
  };
  /* 주소 전체 · # 뒤 · 「body=…&k=…」 모두 받는다 */
  SH.extract = function (text) {
    const t = String(text || '').trim();
    if (!t || t.length > SH.MAX_LEN) return null;
    const m = /(?:^|[#&\s])body=([A-Za-z0-9_.-]+)/.exec(t);
    const k = /[&#\s]k=([A-Za-z0-9_-]+)/.exec(t);
    return m && k ? { packet: m[1], key: k[1] } : null;
  };
  /* → { entries(기록 모양으로 정리됨), problems } — 못 열면 Error(쉬운 말) */
  SH.open = async function (text) {
    const x = SH.extract(text);
    if (!x) throw new Error('치수 링크 모양이 아니에요 — 링크가 잘렸거나 열쇠(&k=…)가 빠졌어요');
    const { data } = await PF.crypto.open(x.packet, x.key, 'body').catch((err) => { throw new Error(/열쇠|바뀌었|잘렸|모양/.test(err.message) ? err.message : '치수 링크를 읽지 못했어요 — 링크가 바뀌었거나 일부만 복사됐을 수 있어요'); });
    if (!data || data.pinfit !== 'body' || data.v !== 1 || !Array.isArray(data.entries)) throw new Error('핀핏 치수 링크가 아니에요');
    const r = B.parse(JSON.stringify({ entries: data.entries }));
    if (!r.entries.length) throw new Error('링크 안에 쓸 수 있는 치수 기록이 없어요');
    return r;
  };
  /* 미리보기용: 건수 · 날짜 범위 · 대표 치수(가장 새 기록 기준) */
  SH.summary = function (entries) {
    const dates = entries.map((e) => e.date).sort();
    const tmp = { bodyLog: entries };
    const rep = ['height', 'weight', 'chest', 'waist', 'hip'].map((k) => { const b = B.best(tmp, k); return b ? { key: k, v: b.v, at: b.at } : null; }).filter(Boolean);
    return { count: entries.length, from: dates[0], to: dates[dates.length - 1], rep };
  };

  /* 형식 예시 — 숫자는 0 자리표시. 실제 값은 넣지 않는다(공개 저장소) */
  B.exampleText = '2026-12-06 인바디 | 가슴 0 · 복부 0 · 엉덩이 0 · 왼팔둘레 0 · 오른팔둘레 0 · 왼허벅지 0 · 오른허벅지 0 · 왼팔근육둘레 0 · 오른팔근육둘레 0\n2019-05 옛 기록 | 키 0 · 몸무게 0 · 머리 0 · 목 0 · 어깨 0 · 가슴 0 · 엉덩이 0 · 허벅지 0 · 종아리 0 · 발목 0\n2026-12-18 줄자 실측 | 바지허리 0 · 팔길이 0';
  B.exampleJson = JSON.stringify({ pinfit: 'body', v: 1, entries: [
    { date: '2026-12-06', method: 'inbody', source: '인바디 결과지', values: { chest: 0, abdomen: 0, hip: 0, armCircL: 0, armCircR: 0, thighL: 0, thighR: 0, armMuscleL: 0, armMuscleR: 0 } },
    { date: '2019-05-01', method: 'old', source: '옛 기록', values: { height: 0, weight: 0, head: 0, neck: 0, shoulder: 0, chest: 0, hip: 0, thigh: 0, calf: 0, ankle: 0 } },
  ] }, null, 1);
})(globalThis);
