/* 핀핏 내 스타일 — 이 기기 안에서만 도는 작은 추천 모델. 서버·계정·생성 AI·유료 API 없음.
   ① 글자 조각(2~3글자) TF-IDF + 최근접 이웃(kNN): data/style.json 의 직접 쓴 한국어 예문과 견줘 자유 문장의 스타일·상황을 짐작한다.
   ② 같은 모델로 상품 이름을 스타일로 나눈다 — 새 상품도 이름만 있으면 자동으로.
   ③ 좋아요 · 관심없음으로 취향을 옮긴다(Rocchio 되먹임: 좋아요한 상품 쪽으로 당기고 관심없음 쪽에서 민다).
   ④ 명시한 제외 · 벌당 예산은 점수보다 먼저 거른다. 체형(내 치수 판정)과 취향이 둘 다 맞는 것을 먼저 놓는다.
   한계: 예문에 없는 말 · 은어 · 사진 속 모양은 모른다. 색 · 핏 · 무늬 · 예산 · 제외는 낱말 규칙으로 읽는다(모델 아님). */
(function (G) {
  const PF = (G.PF = G.PF || {});
  const ST = (PF.style = {});
  let D = null;
  let M = null;
  const featCache = new Map();

  /* ── 글 → 글자 조각 → TF-IDF ── */
  // 와/과: 마지막 한글 글자에 받침이 있으면 「과」, 없거나 영문이면 「와」
  const wa = (t) => { const c = String(t || '').trim().slice(-1).charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '과' : '와'; };
  const norm = (t) => String(t || '').normalize('NFC').toLowerCase().replace(/[^0-9a-z가-힣]+/g, ' ').trim();
  function grams(t) {
    const out = [];
    for (const w of norm(t).split(' ')) {
      if (!w) continue;
      const p = ` ${w} `;
      for (let n = 2; n <= 3; n++) for (let i = 0; i + n <= p.length; i++) out.push(p.slice(i, i + n));
    }
    return out;
  }
  function vec(text) {
    const tf = new Map();
    for (const g of grams(text)) tf.set(g, (tf.get(g) || 0) + 1);
    const v = new Map();
    let n2 = 0;
    for (const [g, c] of tf) { const w = (1 + Math.log(c)) * (M.idf.get(g) || M.idfMax); v.set(g, w); n2 += w * w; }
    const n = Math.sqrt(n2) || 1;
    for (const [g, w] of v) v.set(g, w / n);
    return v;
  }
  const cos = (a, b) => { if (!a || !b) return 0; if (a.size > b.size) [a, b] = [b, a]; let s = 0; for (const [g, w] of a) { const x = b.get(g); if (x) s += w * x; } return s; };
  const dcos = (a, b) => { let s = 0, na = 0, nb = 0; for (const k of new Set(Object.keys(a).concat(Object.keys(b)))) { const x = a[k] || 0, y = b[k] || 0; s += x * y; na += x * x; nb += y * y; } return na && nb ? s / Math.sqrt(na * nb) : 0; };

  /* 최근접 이웃: 가장 비슷한 예문 k개가 비슷한 만큼 표를 던진다. skip 은 자기 자신을 빼고 맞혀 보기(정확도 재기)용 */
  function knn(v, set, k, skip) {
    const sims = [];
    set.forEach((x, i) => { if (i === skip) return; const s = cos(v, x.v); if (s > 0) sims.push([s, i]); });
    sims.sort((a, b) => b[0] - a[0]);
    const top = sims.slice(0, k);
    const votes = {};
    for (const [s, i] of top) votes[set[i].y] = (votes[set[i].y] || 0) + s;
    const tot = Object.values(votes).reduce((a, b) => a + b, 0) || 1;
    const dist = {};
    for (const [y, w] of Object.entries(votes)) dist[y] = w / tot;
    const best = Object.entries(dist).sort((a, b) => b[1] - a[1])[0];
    return { dist, label: best ? best[0] : null, p: best ? best[1] : 0, conf: top.length ? top[0][0] : 0, near: top.slice(0, 3).map(([s, i]) => ({ t: set[i].t, y: set[i].y, s })) };
  }

  ST.init = function (data) {
    D = data;
    featCache.clear();
    const all = [].concat(D.prefs, D.occasions, D.items);
    const df = new Map();
    for (const ex of all) for (const g of new Set(grams(ex.t))) df.set(g, (df.get(g) || 0) + 1);
    const N = all.length;
    const idf = new Map();
    for (const [g, d] of df) idf.set(g, Math.log((N + 1) / (d + 1)) + 1);
    M = { idf, idfMax: Math.log(N + 1) + 1, N };
    for (const k of ['prefs', 'occasions', 'items']) M[k] = D[k].map((x) => ({ t: x.t, y: x.y, v: vec(x.t) }));
    /* 예문을 하나씩 빼고 나머지로 맞혀 본 정확도 — 화면 설명에 그대로 보인다 */
    const loo = (set) => { let ok = 0; set.forEach((x, i) => { if (knn(x.v, set, D.k, i).label === x.y) ok++; }); return set.length ? ok / set.length : 0; };
    M.acc = { prefs: loo(M.prefs), items: loo(M.items), occasions: loo(M.occasions) };
    M.re = {};
    for (const [grp, m] of Object.entries({ colors: D.lex.colors, fits: D.lex.fits, patterns: D.lex.patterns })) M.re[grp] = Object.entries(m).map(([k, x]) => [k, new RegExp(typeof x === 'string' ? x : x.re, 'i')]);
    M.intent = Object.entries(D.intents || {}).map(([k, x]) => [k, new RegExp(x.re, 'i')]);
    M.neg = new RegExp(D.lex.neg);
    M.swap = new RegExp(`^(.*?)(${D.lex.swap})(.*)$`);
    M.split = new RegExp(D.lex.split, 'g');
    return ST;
  };
  ST.ready = () => !!M;
  ST.data = () => D;
  ST.about = () => ({ n: D.prefs.length + D.occasions.length + D.items.length, k: D.k, acc: M.acc });
  ST.styleLabel = (s) => (D.styles[s] || {}).label || s;

  const hits = (text, grp) => (text ? M.re[grp].filter(([, re]) => re.test(text)).map(([k]) => k) : []);
  const fitOfText = (t) => { const h = hits(t, 'fits'); return h.includes('over') ? 'over' : h.includes('slim') ? 'slim' : h.includes('relaxed') ? 'relaxed' : h.includes('regular') ? 'regular' : ''; };
  const catOf = (t) => (t && PF.imp && PF.imp.guessCat ? PF.imp.guessCat(t) : null);

  /* 문장 나누기: 「싫어 · 빼고 · 말고 · 않게」가 붙은 조각은 피할 것, 나머지는 원하는 것 */
  ST.clauses = function (text) {
    const pos = [], neg = [];
    for (let c of String(text || '').slice(0, 400).split(M.split)) {
      c = (c || '').trim();
      if (!c) continue;
      const m = c.match(M.swap);
      if (m) { if (m[1].trim()) neg.push(m[1].trim()); if (m[3].trim()) (M.neg.test(m[3]) ? neg : pos).push(m[3].trim()); continue; }
      (M.neg.test(c) ? neg : pos).push(c);
    }
    return { pos: pos.join(' · '), neg: neg.join(' · ') };
  };
  /* 예산: 「5만원 이하」「3만 원까지」「10만원 안」「5만원대」 → 벌당 최대 원 */
  ST.budget = function (text) {
    const m = String(text || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(만|천)?\s*원?\s*(대|이하|까지|안쪽|안|아래|미만|내외|정도|선|짜리)?/g) || [];
    for (const s of m) {
      const r = s.match(/(\d+(?:\.\d+)?)\s*(만|천)?\s*(원)?\s*(대|이하|까지|안쪽|안|아래|미만|내외|정도|선|짜리)?/);
      if (!r || (!r[2] && !r[3])) continue;
      let v = parseFloat(r[1]) * (r[2] === '만' ? 10000 : r[2] === '천' ? 1000 : 1);
      if (v < 1000 || v > 10000000) continue;
      if (r[4] === '대') v += (r[2] === '만' ? 10000 : 1000) - 1;
      return Math.round(v);
    }
    return null;
  };

  /* 자유 문장 읽기 — 모델(스타일 · 상황)과 낱말 규칙(색 · 핏 · 무늬 · 종류 · 예산)을 나눠 돌려준다 */
  ST.read = function (text) {
    const { pos, neg } = ST.clauses(text);
    const r = { text: String(text || '').trim(), pos, neg, style: null, occ: null, avoid: null,
      colors: hits(pos, 'colors'), colorsOff: hits(neg, 'colors'), fit: fitOfText(pos), fitOff: hits(neg, 'fits').filter((x) => x === 'over' || x === 'slim'),
      pats: hits(pos, 'patterns'), patsOff: hits(neg, 'patterns'), cat: catOf(pos), catOff: catOf(neg), budget: ST.budget(text) };
    if (pos) {
      const v = vec(pos);
      const st = knn(v, M.prefs, D.k);
      if (st.conf >= D.minConf) r.style = st;
      const oc = knn(v, M.occasions, D.k);
      if (oc.conf >= D.minConf) r.occ = oc;
      r.v = v;
    }
    /* 피할 스타일: 「싫어 · 빼고」 같은 말을 떼고 꽤 비슷할 때만(「스트릿은 싫어」) */
    const negCore = neg.replace(new RegExp(D.lex.neg, 'g'), ' ').replace(/(은|는|이|가|을|를|도)\s/g, ' ').trim();
    if (negCore) { const av = knn(vec(negCore), M.prefs, D.k); if (av.conf >= 0.3) r.avoid = av; }
    return r;
  };

  /* 상품 하나의 특징 — 이름으로 스타일 분포(kNN) · 색 · 핏 · 무늬 */
  ST.features = function (item) {
    const name = `${item.name || ''} ${item.brand || ''}`;
    const key = `${name}|${item.cat}`;
    if (featCache.has(key)) return featCache.get(key);
    const text = `${name} ${PF.fit ? PF.fit.catLabel(item.cat) : ''}`;
    const v = vec(text);
    const k = knn(v, M.items, D.k);
    const f = { v, sdist: k.dist, slabel: k.label, sp: k.p, near: k.near[0] || null, colors: hits(name, 'colors'), fit: fitOfText(name), pats: hits(name, 'patterns'), cat: item.cat, group: PF.fit ? PF.fit.groupOf(item.cat) : 'top',
      intent: M.intent.filter(([, re]) => re.test(name)).map(([x]) => x) };
    featCache.set(key, f);
    return f;
  };

  /* 크롭 · 오버핏처럼 일부러 짧거나 크게 만든 실루엣 — 일반 핏 기준 판정(짧음 · 큼 · 수선)과 다를 수 있다는 안내 */
  ST.intentNote = function (item) {
    const it = ST.features(item).intent;
    if (!it.length) return '';
    return `${it.map((x) => D.intents[x].label).join(' · ')}은 일부러 만든 실루엣이에요. 사이즈 판정은 일반 핏 기준이라 「짧음 · 큼 · 수선」이 실제 의도와 다를 수 있어요 — 맡기기 전에 원하는 실루엣인지 먼저 정하세요.`;
  };

  /* 내 스타일 설정(저장본 또는 고치는 중) + 좋아요 기록 → 취향 하나 */
  ST.blank = () => PF.store.blank().style; /* 빈 모양은 pf-store 한 곳 */
  ST.isSet = (st) => !!(st && (String(st.text || '').trim() || (st.styles || []).length || (st.occ || []).length || (st.colors || []).length || st.fit || st.budget || (st.excl || []).length));
  ST.profile = function (st, feats) {
    st = Object.assign(ST.blank(), st || {});
    const rd = ST.read(st.text);
    const sw = {};
    const add = (s, w) => { if (D.styles[s]) sw[s] = (sw[s] || 0) + w; };
    for (const s of st.styles) add(s, 1);
    if (rd.style) for (const [s, p] of Object.entries(rd.style.dist)) add(s, p * 0.9);
    const occ = Array.from(new Set(st.occ.concat(rd.occ ? [rd.occ.label] : []))).filter((o) => D.occasionMeta[o]);
    for (const o of occ) for (const [s, p] of Object.entries(D.occasionMeta[o].prior)) add(s, p * 0.5);
    /* 되먹임: 좋아요 상품의 스타일 쪽으로 + , 관심없음 쪽으로 − */
    const liked = [], passed = [];
    for (const [key, val] of Object.entries(st.fb || {})) { const f = feats && feats[key]; if (!f) continue; (val === 'like' ? liked : passed).push(f); }
    const mean = (arr) => { const m = {}; for (const f of arr) for (const [s, p] of Object.entries(f.sdist)) m[s] = (m[s] || 0) + p / arr.length; return m; };
    if (liked.length) for (const [s, p] of Object.entries(mean(liked))) add(s, p * 0.6);
    if (passed.length) for (const [s, p] of Object.entries(mean(passed))) add(s, -p * 0.4);
    for (const s of Object.keys(sw)) if (sw[s] <= 0) delete sw[s];
    if (rd.avoid) for (const [s, p] of Object.entries(rd.avoid.dist)) if (sw[s]) sw[s] = Math.max(0, sw[s] - p * 0.8);
    const ex = new Set(st.excl);
    for (const x of rd.fitOff) ex.add('fit:' + x);
    if (rd.patsOff.length) ex.add('pat:any');
    if (rd.catOff) ex.add('cat:' + rd.catOff);
    return {
      st, read: rd, sw, occ, liked, passed,
      colors: Array.from(new Set(st.colors.concat(rd.colors))).filter((c) => !rd.colorsOff.includes(c)),
      colorsOff: rd.colorsOff,
      fit: st.fit || (rd.fit === 'over' ? 'relaxed' : rd.fit),
      fitFromText: !st.fit && !!rd.fit,
      cat: rd.cat,
      budget: PF.num(st.budget) || rd.budget || null,
      budgetFromText: !PF.num(st.budget) && !!rd.budget,
      excl: Array.from(ex),
      has: ST.isSet(st) || Object.keys(st.fb || {}).length > 0,
    };
  };

  const won = (n) => `${Math.round(n).toLocaleString('ko-KR')}원`;
  const man = (n) => (n % 10000 === 0 ? `${n / 10000}만 원` : n % 10000 === 9999 ? `${(n + 1) / 10000 - 1}만 원대` : won(n));
  ST.money = man;

  /* 내 치수 판정 → 체형 칸. 수선 보류 · 표 없음 · 추정을 섞지 않고 따로 이름 붙인다 */
  ST.bodyOf = function (S, c) {
    if (c.sizes && c.sizes.length) {
      const r = PF.fit.recommend(S, c);
      if (!r.best) return { tier: 'nobody', cls: '', txt: '내 치수 넣으면 사이즈 판정', why: '내 치수(키·몸무게만이라도)를 넣으면 사이즈까지 견줘요' };
      const b = r.best;
      const est = b.ev.rows.some((x) => x.basis && x.basis.est) || b.ev.confidence === 'low';
      if (r.verdict === 'hold') return { tier: 'hold', cls: 'bad', txt: `수선 보류 · 근접 ${b.label}`, why: `모든 사이즈가 ${b.ev.blocked.map((x) => x.label).join('·')}에서 수선 범위를 넘어 추천 보류 (가장 근접 ${b.label})`, est, size: b.label };
      const sm = PF.fit.sizeSummary(b.ev);
      if (sm.kind === 'ok') return { tier: 'ok', cls: 'good', txt: `${b.label} 잘 맞음`, why: `${b.label} 사이즈가 수선 없이 내 기준 안이에요`, est, size: b.label };
      if (sm.kind === 'fix') return { tier: 'fix', cls: 'warn', txt: `${b.label} · 수선 ${b.ev.fixes.length}곳`, why: `${b.label} 사면 ${b.ev.fixes.map((x) => x.label).join('·')} 수선으로 맞춰요`, est, size: b.label };
      return { tier: 'partial', cls: '', txt: `${b.label} · 일부만 견줌`, why: `${b.label} — 견준 부위만 맞아요. 나머지는 실측 확인`, est: true, size: b.label };
    }
    if (c.bodyChart) {
      const rb = PF.fit.recommendBody(S, c);
      return rb.best ? { tier: 'est', cls: '', txt: `몸 기준표 · ${rb.best.label}`, why: `몰의 몸 치수 기준표로 고른 ${rb.best.label} — 옷 실측이 아니라 추정`, est: true, size: rb.best.label } : { tier: 'nobody', cls: '', txt: '몸 치수 필요', why: '이 상품은 몸 치수 기준표라 내 몸 치수가 있어야 골라요' };
    }
    return { tier: 'nochart', cls: '', txt: '사이즈표 없음', why: '사이즈표가 없어 체형은 못 견줬어요 — 상세에서 표를 붙여 넣으면 견줘요' };
  };
  const BODY = { ok: 0.3, fix: 0.18, partial: 0.08, est: 0.05, nochart: 0, nobody: 0 };

  /* 거르기 — 명시한 제외 · 예산이 점수보다 먼저 */
  function blockOf(p, f, price) {
    if (p.budget && PF.num(price) && PF.num(price) > p.budget) return `벌당 ${man(p.budget)} 넘음 (${won(price)})`;
    for (const x of p.excl) {
      const [k, v] = x.split(':');
      if (k === 'fit' && f.fit === v) return `제외: ${D.excludes[x] || x}`;
      if (k === 'pat' && f.pats.length) return `제외: ${D.excludes[x] || '무늬'}`;
      if (k === 'cat' && f.cat === v) return `제외: ${D.excludes[x] || PF.fit.catLabel(v)}`;
    }
    const off = f.colors.find((c) => p.colorsOff.includes(c));
    if (off) return `제외한 색: ${D.lex.colors[off].label}`;
    return '';
  }

  /* 순위 — pool: [{ key, item, href, saved }] (item 은 후보 모양: name · brand · cat · price · sizes …) */
  ST.rank = function (S, st, pool) {
    const feats = {};
    for (const e of pool) feats[e.key] = ST.features(e.item);
    const p = ST.profile(st, feats);
    const fb = (st && st.fb) || {};
    const totalW = Object.values(p.sw).reduce((a, b) => a + b, 0);
    const out = [], passed = [], list = [], held = [];
    const likedE = pool.filter((e) => fb[e.key] === 'like');
    const passedE = pool.filter((e) => fb[e.key] === 'pass');
    for (const e of pool) {
      const f = feats[e.key];
      const body = ST.bodyOf(S, e.item);
      if (fb[e.key] === 'pass') { passed.push({ e, f, body }); continue; }
      const block = blockOf(p, f, e.item.price);
      if (block) { out.push({ e, f, body, why: block }); continue; }
      /* 수선 보류(모든 사이즈가 수선 범위 밖)는 추천 목록에 섞지 않는다 — 따로 이유와 함께 */
      const why = [];
      let score = 0;
      const sMatch = totalW ? dcos(p.sw, f.sdist) : 0;
      score += 0.45 * sMatch;
      const topS = Object.entries(p.sw).sort((a, b) => b[1] - a[1])[0];
      if (totalW && sMatch >= 0.35) why.push({ k: 'style', tone: 'good', text: `${ST.styleLabel(f.slabel)} 성향 ${Math.round(f.sp * 100)}% — 이름이 예문 「${f.near ? f.near.t : ''}」${wa(f.near ? f.near.t : '')} 가까워요${topS && topS[0] === f.slabel ? '' : ` · 내 취향 ${ST.styleLabel(topS[0])}${wa(ST.styleLabel(topS[0]))}도 겹쳐요`}` });
      else if (totalW && sMatch < 0.15) why.push({ k: 'style', tone: 'none', text: `${ST.styleLabel(f.slabel)} 쪽 상품이라 내 취향과는 거리가 있어요` });
      const tSim = p.read.v ? cos(p.read.v, f.v) : 0;
      score += 0.25 * tSim;
      if (p.colors.length) {
        const hit = f.colors.find((c) => p.colors.includes(c));
        if (hit) { score += 0.25; why.push({ k: 'color', tone: 'good', text: `색 ${D.lex.colors[hit].label} — 원하는 색` }); }
        else if (f.colors.length) score -= 0.1;
      }
      if (p.cat) {
        if (f.cat === p.cat) { score += 0.25; why.push({ k: 'cat', tone: 'good', text: `찾는 종류 ${PF.fit.catLabel(f.cat)}` }); }
        else score -= 0.15;
      }
      if (p.fit && f.fit) {
        const m = { slim: { slim: 0.1, over: -0.15 }, regular: { regular: 0.1, over: -0.1 }, relaxed: { relaxed: 0.1, over: 0.1, slim: -0.1 } }[p.fit] || {};
        const d = m[f.fit] || 0;
        score += d;
        if (d > 0) why.push({ k: 'fit', tone: 'good', text: `핏 ${f.fit === 'over' ? '오버' : D.fits[f.fit] ? D.fits[f.fit].label : f.fit} — 원하는 ${D.fits[p.fit].label} 핏에 맞아요` });
      }
      /* 좋아요와 닮은 상품은 올리고, 관심없음과 닮은 상품은 내린다 */
      let near = null, nearS = 0, farS = 0;
      for (const l of likedE) { if (l.key === e.key) continue; const s = cos(f.v, feats[l.key].v) * 0.6 + dcos(f.sdist, feats[l.key].sdist) * 0.4; if (s > nearS) { nearS = s; near = l; } }
      for (const l of passedE) { const s = cos(f.v, feats[l.key].v) * 0.6 + dcos(f.sdist, feats[l.key].sdist) * 0.4; if (s > farS) farS = s; }
      score += 0.3 * nearS - 0.2 * farS;
      if (near && nearS >= 0.45) why.push({ k: 'like', tone: 'good', text: `좋아요한 「${short(near.item.name)}」와 비슷해요` });
      if (fb[e.key] === 'like') { score += 0.15; why.push({ k: 'like', tone: 'good', text: '내가 좋아요 한 상품' }); }
      score += BODY[body.tier] || 0;
      why.push({ k: 'body', tone: body.tier === 'ok' ? 'good' : body.tier === 'fix' ? 'warn' : body.tier === 'hold' ? 'bad' : 'none', text: body.why + (body.est && body.tier !== 'est' && body.tier !== 'partial' ? ' (추정 치수 섞임)' : '') + (f.intent.length && ['fix', 'partial'].includes(body.tier) ? ` · ${f.intent.map((x) => D.intents[x].label).join('·')}은 일반 핏 기준 수선과 다를 수 있어요` : '') });
      if (p.budget && PF.num(e.item.price)) why.push({ k: 'budget', tone: 'good', text: `${won(e.item.price)} — 벌당 ${man(p.budget)} 안` });
      else if (p.budget) why.push({ k: 'budget', tone: 'none', text: '가격 모름 — 몰에서 확인' });
      const styleOk = !totalW || sMatch >= 0.35 || why.some((w) => ['color', 'cat', 'like'].includes(w.k));
      const both = styleOk && (body.tier === 'ok' || body.tier === 'fix');
      /* 수선 보류(모든 사이즈가 수선 범위 밖)는 추천 목록에 섞지 않는다 — 취향 순으로 따로, 이유와 함께 */
      if (body.tier === 'hold') { held.push({ e, f, body, score, sMatch, both: false, why, hold: body.why + (f.intent.length ? ` · ${f.intent.map((x) => D.intents[x].label).join('·')}은 일반 핏 기준 판정과 다를 수 있어요` : '') }); continue; }
      list.push({ e, f, body, score, sMatch, both, why });
    }
    list.sort((a, b) => (b.both ? 1 : 0) - (a.both ? 1 : 0) || b.score - a.score);
    held.sort((a, b) => b.score - a.score);
    return { p, list, out, passed, held, feats, combos: combos(p, list), search: ST.searchWords(p, list) };
  };
  const short = (t) => { const s = String(t || ''); return s.length > 18 ? s.slice(0, 17) + '…' : s; };

  /* 조합 — 상의 + 하의. 체형 보류는 빼고, 둘 다 높은 점수 + 색 어울림 + 스타일이 겹칠수록 */
  function harmony(a, b) {
    const ca = a.colors[0], cb = b.colors[0];
    if (!ca || !cb) return { s: 0, text: '' };
    const na = D.lex.colors[ca].neutral, nb = D.lex.colors[cb].neutral;
    const la = D.lex.colors[ca].label, lb = D.lex.colors[cb].label;
    if (ca === cb) return { s: na ? 0.06 : -0.05, text: `${la} 톤온톤` };
    if (na && nb) return { s: 0.1, text: `${la}·${lb} 기본색끼리라 무난해요` };
    if (na || nb) return { s: 0.08, text: `${la}+${lb} — 한쪽이 기본색이라 잘 받쳐요` };
    return { s: -0.03, text: `${la}+${lb} — 색이 둘 다 튀어요` };
  }
  function combos(p, list) {
    /* 수선 보류는 이미 목록에서 빠져 있다 */
    const tops = list.filter((x) => x.f.group === 'top').slice(0, 5);
    const bots = list.filter((x) => x.f.group === 'bottom').slice(0, 5);
    const pairs = [];
    for (const a of tops) for (const b of bots) {
      const h = harmony(a.f, b.f);
      const sc = (a.score + b.score) / 2 + h.s + 0.15 * dcos(a.f.sdist, b.f.sdist);
      const why = [];
      if (a.f.slabel === b.f.slabel) why.push(`둘 다 ${ST.styleLabel(a.f.slabel)} 성향`);
      else why.push(`${ST.styleLabel(a.f.slabel)} 상의 + ${ST.styleLabel(b.f.slabel)} 하의`);
      if (h.text) why.push(h.text); else why.push('색 이름이 없어 사진으로 확인');
      const pa = PF.num(a.e.item.price), pb = PF.num(b.e.item.price);
      if (pa && pb) why.push(`합계 ${won(pa + pb)}${p.budget ? ` (벌당 ${man(p.budget)} 안)` : ''}`);
      why.push(`체형: 상의 ${a.body.txt} · 하의 ${b.body.txt}`);
      pairs.push({ top: a, bottom: b, score: sc, why });
    }
    pairs.sort((x, y) => y.score - x.score);
    const outp = [];
    const usedT = new Set();
    for (const x of pairs) { if (usedT.has(x.top.e.key)) continue; usedT.add(x.top.e.key); outp.push(x); if (outp.length >= 2) break; }
    return { pairs: outp, tops: tops.length, bottoms: bots.length };
  }

  /* 몰 검색어 — 사전에 있는 낱말(색 · 핏 · 종류 · 스타일 대표 품목)로만 만든다. 내가 쓴 글 · 치수는 넣지 않는다 */
  ST.searchWords = function (p, list) {
    const color = p.colors[0] ? D.lex.colors[p.colors[0]].label : '';
    const top = Object.entries(p.sw).sort((a, b) => b[1] - a[1])[0];
    const sty = top ? D.styles[top[0]] : null;
    const fitW = p.fit && D.fits[p.fit] && !p.excl.includes('fit:' + (p.fit === 'relaxed' ? 'over' : p.fit)) ? D.fits[p.fit].search : '';
    const catW = p.cat ? PF.fit.catLabel(p.cat).split('·')[0] : '';
    const out = [];
    const mk = (words) => words.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    if (catW || sty) out.push({ part: '상의·찾는 것', q: mk([color, fitW, catW || (sty ? sty.top : '')]) });
    const bots = (list || []).filter((x) => x.f.group === 'bottom').length;
    if (sty && (!p.cat || PF.fit.groupOf(p.cat) === 'top') && bots < 2) out.push({ part: '하의', q: mk([sty.bottom]) });
    if (!out.length && color) out.push({ part: '찾는 것', q: mk([color, '셔츠']) });
    return out.filter((x) => x.q);
  };

  /* 수선 의뢰에 넣을 실루엣 한 줄 — 고른 핏 · 스타일 이름만(내 글 원문 · 치수는 안 넣음) */
  ST.silhouette = function (st) {
    if (!st) return '';
    const p = ST.profile(st, {});
    const top = (st.styles || [])[0] || (p.read.style ? p.read.style.label : '');
    const fitP = p.fit && D.fits[p.fit] ? D.fits[p.fit].phrase : '';
    const styP = top && D.styles[top] ? D.styles[top] : null;
    if (!fitP && !styP) return '';
    return `원하는 실루엣: ${fitP || styP.silhouette}${styP ? ` (${styP.label} 스타일)` : ''}`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
