/* 핀핏 핏 계산 — 몸 실측(둘레)과 옷 단면을 나눠 받고, 편한 옷 기준 → 몸 + 여유 순으로 목표를 정해 견준다.
   기준 숫자는 data/config.json 한 곳. 이 파일은 계산만 하고 저장·화면은 하지 않는다. */
(function (G) {
  const PF = (G.PF = G.PF || {});
  let C = null;

  const F = (PF.fit = {
    init(cfg) { C = cfg; return F; },
    cfg: () => C,
    groupOf: (cat) => (C.categories[cat] || {}).group || 'top',
    catLabel: (cat) => (C.categories[cat] || {}).label || cat,
    areas: (group) => Object.entries(C.areas[group] || {}),
    areaDef: (group, a) => (C.areas[group] || {})[a],
    /* 둘레 부위는 단면×2, 길이 부위는 그대로 — 견주는 눈금 */
    cmp(def, flat) { return flat == null ? null : def.kind === 'circ' ? flat * 2 : flat; },
    flatOf(def, cmpV) { return cmpV == null ? null : def.kind === 'circ' ? cmpV / 2 : cmpV; },
  });

  /* ── 몸 치수: 직접 잰 값이 먼저, 없으면 키·몸무게로 짐작(추정) ── */
  F.body = function (me, key) {
    const b = (me && me.body) || {};
    const m = b[key];
    if (m && PF.num(m.v) != null) return { v: PF.num(m.v), src: m.src || 'measured' };
    const h = PF.num(b.height && b.height.v);
    const w = PF.num(b.weight && b.weight.v);
    if (!h || !w || key === 'height' || key === 'weight') return null;
    const sex = me.sex === 'f' ? ['f'] : me.sex === 'm' ? ['m'] : ['m', 'f'];
    const bmi = w / Math.pow(h / 100, 2);
    let sum = 0;
    for (const s of sex) {
      const e = C.estimate[s];
      const k = e[key];
      if (!k) return null;
      sum += k[0] * h + k[1] * (bmi - e.base);
    }
    return { v: PF.r05(sum / sex.length), src: 'estimated' };
  };

  /* ── 편한 옷 기준: 같은 묶음(상의/하의)에서 「편한 옷」 표시한 옷. 총장은 같은 종류·같은 아우터 여부끼리만 ── */
  F.comfort = function (state, cat, a) {
    const group = F.groupOf(cat);
    const def = F.areaDef(group, a);
    const outer = !!(C.categories[cat] || {}).outer;
    const all = (state.closet || []).filter((g) => g.comfort && F.groupOf(g.cat) === group && g.values && PF.num((g.values[a] || {}).v) != null);
    let pool = all.filter((g) => g.cat === cat);
    if (!pool.length) pool = a === 'length' ? all.filter((g) => !!(C.categories[g.cat] || {}).outer === outer) : all;
    if (!pool.length) return null;
    let sum = 0;
    for (const g of pool) {
      let v = F.cmp(def, PF.num(g.values[a].v));
      const feel = (g.feel || {})[a];
      if (feel === 'tight') v += def.tol * 1.5;
      if (feel === 'loose') v -= def.tol * 1.5;
      sum += v;
    }
    return { v: sum / pool.length, names: pool.map((g) => g.name), example: pool.some((g) => g.example) };
  };

  /* ── 목표값(견주는 눈금): 편한 옷 → 몸 + 여유 → 키로 짐작 ── */
  F.target = function (state, cat, a) {
    const group = F.groupOf(cat);
    const def = F.areaDef(group, a);
    if (!def) return null;
    const me = state.me || {};
    const c = F.comfort(state, cat, a);
    if (c) {
      const names = c.names.slice(0, 2).map((n) => `「${n}」`).join('·') + (c.names.length > 2 ? ` 외 ${c.names.length - 2}` : '');
      return { v: c.v, basis: 'comfort', approx: false, example: c.example, text: `편한 옷 ${names}` };
    }
    const pref = ((me.fitPref || {})[group]) || 'regular';
    const adj = PF.num((((me.fitAdjust || {})[group]) || {})[a]) || 0;
    const outer = !!(C.categories[cat] || {}).outer;
    if (def.body) {
      const b = F.body(me, def.body);
      if (!b) return null;
      const ease = ((def.ease || {})[pref] || 0) + (outer ? def.outerExtra || 0 : 0);
      const est = b.src === 'estimated';
      let text = `몸 ${C.body[def.body].label} ${PF.fmt(b.v)}${est ? '(추정)' : ''} ${ease >= 0 ? '+' : '−'} 여유 ${PF.fmt(Math.abs(ease))}`;
      if (adj) text += ` · 후기 보정 ${PF.sign(adj)}`;
      return { v: b.v + ease + adj, basis: 'body', approx: true, est, example: b.src === 'example', text };
    }
    if (def.estimate && def.estimate[cat]) {
      const h = F.body(me, 'height');
      if (!h) return null;
      return { v: h.v * def.estimate[cat] + adj, basis: 'estimate', approx: true, est: true, text: `키로 짐작한 ${def.label}${adj ? ` · 후기 보정 ${PF.sign(adj)}` : ''}` };
    }
    return null;
  };

  /* ── 한 사이즈 판정 ── values: {부위: 단면/길이 cm} ── */
  F.evaluate = function (state, cat, values) {
    const group = F.groupOf(cat);
    const outer = !!(C.categories[cat] || {}).outer;
    const rows = [];
    let wsum = 0, psum = 0, approx = 0;
    for (const [a, def] of F.areas(group)) {
      const flat = PF.num(values && (typeof values[a] === 'object' && values[a] ? values[a].v : values[a]));
      const t = F.target(state, cat, a);
      const row = { area: a, label: def.label, kind: def.kind, flat, value: F.cmp(def, flat), target: t ? t.v : null, basis: t, weight: def.weight };
      if (row.value == null || !t) { row.status = 'nodata'; rows.push(row); continue; }
      const d = row.value - t.v;
      row.diff = d;
      const tol = def.tol;
      let p;
      if (Math.abs(d) <= tol) {
        row.status = 'good';
        p = 0.3 * Math.abs(d) / tol;
      } else if (d > 0) {
        row.status = 'loose';
        const lim = def.loose || {};
        let level = lim.level || 'hard';
        if (a === 'length' && outer && level === 'easy') level = 'moderate';
        row.fix = { ok: d <= (lim.max || 0), level, how: lim.how, amount: d, max: lim.max || 0 };
        p = row.fix.ok ? 0.6 + C.levelCost[level] : 3 + (d - (lim.max || 0)) / tol;
      } else {
        row.status = 'tight';
        const lim = def.tight || {};
        const need = -d;
        row.fix = { ok: (lim.max || 0) > 0 && need <= lim.max, level: lim.level || 'hard', how: lim.how, amount: need, max: lim.max || 0 };
        p = row.fix.ok ? 1.5 + C.levelCost[row.fix.level] : 4 + need / tol;
      }
      row.penalty = p;
      wsum += def.weight;
      psum += def.weight * p;
      if (t.approx) approx++;
      rows.push(row);
    }
    const compared = rows.filter((r) => r.status !== 'nodata').length;
    const score = compared ? Math.round(100 * Math.exp(-(psum / wsum) * 0.8)) : null;
    const blocked = rows.filter((r) => r.fix && !r.fix.ok);
    const fixes = rows.filter((r) => r.fix && r.fix.ok);
    const confidence = compared < 2 ? 'low' : approx / compared > 0.5 ? 'medium' : 'high';
    return { cat, group, rows, score, compared, approx, blocked, fixes, confidence };
  };

  F.confLabel = { high: '근거 충분', medium: '추정 섞임', low: '근거 부족' };

  /* 한 줄 이유 */
  F.reason = function (r) {
    const u = r.kind === 'circ' ? '둘레 ' : '';
    const base = `${r.label} ${u}${PF.fmt(r.value)} · 기준 ${PF.fmt(r.target)}`;
    if (r.status === 'good') return { tone: 'good', text: `${base} — 잘 맞아요 (${PF.sign(r.diff)})` };
    if (r.status === 'loose') {
      const what = ['length', 'sleeve', 'inseam', 'rise'].includes(r.area) ? '길어요' : '커요';
      return r.fix.ok
        ? { tone: 'warn', text: `${base} — ${PF.fmt(r.diff)} ${what} → ${r.fix.how} (${C.levels[r.fix.level]})` }
        : { tone: 'bad', text: `${base} — ${PF.fmt(r.diff)} ${what}. 수선으로 ${PF.fmt(r.fix.max)}까지만 줄일 수 있어요 — 실측·수선 상담 필요` };
    }
    if (r.status === 'tight') {
      const what = ['length', 'sleeve', 'inseam', 'rise'].includes(r.area) ? '짧아요' : '작아요';
      return r.fix.ok
        ? { tone: 'warn', text: `${base} — ${PF.fmt(-r.diff)} ${what} → ${r.fix.how} (${C.levels[r.fix.level]})` }
        : { tone: 'bad', text: `${base} — ${PF.fmt(-r.diff)} ${what}. ${r.fix.how}` };
    }
    return { tone: 'none', text: `${r.label} — 견줄 값 없음` };
  };

  /* ── 후보 한 벌: 사이즈마다 판정 → 가장 나은 사이즈와 이유 ── */
  F.recommend = function (state, cand) {
    const sizes = (cand.sizes || []).map((s) => ({ label: s.label, ev: F.evaluate(state, cand.cat, s.values) }));
    const ok = sizes.filter((s) => s.ev.score != null);
    if (!ok.length) return { sizes, best: null, verdict: 'none' };
    /* 수선으로 못 맞추는 곳(blocked)이 없는 사이즈를 먼저, 그 안에서 점수 순 */
    ok.sort((x, y) => (x.ev.blocked.length ? 1 : 0) - (y.ev.blocked.length ? 1 : 0) || y.ev.score - x.ev.score || x.ev.blocked.length - y.ev.blocked.length || x.ev.fixes.length - y.ev.fixes.length);
    const best = ok[0];
    const reasons = [];
    const ev = best.ev;
    /* 판정: hold = 모든 사이즈가 수선 범위를 넘음(가장 근접한 것만 보여 줌) · check = 견줄 값이 모자람 · ok */
    const verdict = ev.blocked.length ? 'hold' : ev.confidence === 'low' || ev.rows.some((r) => r.status === 'nodata') ? 'check' : 'ok';
    const sum = F.sizeSummary(ev);
    if (verdict === 'hold') reasons.push({ tone: 'bad', text: `추천 보류 — 모든 사이즈에 수선 가능 범위를 넘는 곳이 있어요. ${best.label} 사이즈가 가장 근접해요(${ev.blocked.map((r) => r.label).join('·')}). 사기 전에 실측·수선 상담을 받아 보세요.` });
    else if (sum.tone !== 'good') reasons.push(sum);
    const good = ev.rows.filter((r) => r.status === 'good').sort((a, b) => b.weight - a.weight);
    if (good.length) reasons.push({ tone: 'good', text: `${good.map((r) => r.label).join('·')} — 기준 안에 들어와요` });
    for (const r of ev.rows.filter((r) => r.status === 'loose' || r.status === 'tight').sort((a, b) => b.penalty * b.weight - a.penalty * a.weight)) reasons.push(F.reason(r));
    const other = ok[1];
    if (other) reasons.push({ tone: 'none', text: `다음 후보 ${other.label}(${other.ev.score}점): ${other.ev.blocked.length ? other.ev.blocked.map((r) => r.label).join('·') + ' 수선으로 못 맞춤' : other.ev.fixes.length ? '수선 ' + other.ev.fixes.length + '곳 필요' : '점수가 조금 낮음'}` });
    const bases = new Set(ev.rows.filter((r) => r.basis).map((r) => r.basis.basis));
    if (bases.has('comfort')) reasons.push({ tone: 'none', text: '기준: 옷장의 편한 옷 단면 (실제로 입어 본 옷이라 가장 믿을 만해요)' });
    if (bases.has('body') || bases.has('estimate')) reasons.push({ tone: 'none', text: `기준: 몸 치수 + 기본 여유${ev.rows.some((r) => r.basis && r.basis.est) ? ' — 추정 치수가 섞여 있어요' : ''}` });
    return { sizes, best, reasons, verdict };
  };

  /* 한 사이즈(또는 옷 한 벌) 판정 한 줄 — 「수선 없이 맞아요」는 못 맞추는 곳이 없고 모든 부위를 견줬을 때만 단정한다 */
  F.sizeSummary = function (ev) {
    const missing = ev.rows.filter((r) => r.status === 'nodata').map((r) => r.label);
    const miss = missing.length ? ` ${missing.join('·')} 부위는 견줄 값이 없어 확인 못 했어요.` : '';
    if (!ev.compared) return { tone: 'none', kind: 'nodata', text: '견줄 값이 없어 맞는지 판단하지 못했어요. 몸 치수나 편한 옷, 이 옷의 치수를 넣어 주세요.' };
    if (ev.blocked.length) return { tone: 'bad', kind: 'blocked', text: `구매 주의 — ${ev.blocked.map((r) => r.label).join('·')} 부위가 수선 가능 범위를 넘어요. 사기 전에 실측하고 수선사와 상담하세요.${miss}` };
    const compared = ev.rows.filter((r) => r.status !== 'nodata').map((r) => r.label).join('·');
    if (ev.fixes.length) return { tone: 'warn', kind: 'fix', text: `수선 ${ev.fixes.length}곳이면 맞아요 (견준 부위: ${compared}).${miss}` };
    if (missing.length || ev.confidence === 'low') return { tone: 'warn', kind: 'partial', text: `견준 부위(${compared})만 보면 수선 없이 맞아요.${miss} 근거가 모자라니 실측으로 확인하세요.` };
    return { tone: 'good', kind: 'ok', text: '모든 부위가 기준 안이라 수선 없이 입을 수 있어요.' };
  };

  /* 수선 목표 초안: 수선으로 맞출 수 있는 곳만, 단면 눈금으로 0.5cm 단위 */
  F.draftTargets = function (ev) {
    return ev.rows.filter((r) => r.fix && r.fix.ok).map((r) => {
      const def = F.areaDef(ev.group, r.area);
      return { area: r.area, from: PF.r05(r.flat), to: PF.r05(F.flatOf(def, r.target)), how: r.fix.how };
    });
  };

  /* 수선 범위를 넘는 곳 — 의뢰서 「주의할 점」에 상담 요청으로 적는다(목표 치수로 단정하지 않음) */
  F.consultNote = function (ev) {
    if (!ev || !ev.blocked.length) return '';
    return '수선 가능 범위를 넘을 수 있는 곳: ' + ev.blocked.map((r) => {
      const amt = PF.fmt(r.fix.amount);
      const lab = r.label + (r.kind === 'circ' ? ' 둘레' : '');
      return r.status === 'loose' ? `${lab} 약 ${amt}cm 큼·김(보통 ${PF.fmt(r.fix.max)}cm까지)` : `${lab} 약 ${amt}cm 작음·짧음`;
    }).join(', ') + ' — 실물을 보고 가능한지 알려 주세요.';
  };

  /* ── 후기 반영: 몸 기준 여유를 옮기고, 그 옷의 느낌·치수를 고친다 ── */
  F.applyReview = function (state, order, review) {
    const me = (state.me = state.me || {});
    me.fitAdjust = me.fitAdjust || { top: {}, bottom: {} };
    const changes = [];
    for (const p of review.per || []) {
      const g = (order.garments || [])[p.gi];
      if (!g || !['tight', 'loose', 'good'].includes(p.rating)) continue;
      const group = F.groupOf(g.snap.cat);
      const def = F.areaDef(group, p.area);
      if (!def) continue;
      if (p.rating !== 'good') {
        const step = def.kind === 'circ' ? C.learn.circStep : C.learn.straightStep;
        const cur = PF.num((me.fitAdjust[group] = me.fitAdjust[group] || {})[p.area]) || 0;
        const next = Math.max(-C.learn.limit, Math.min(C.learn.limit, cur + (p.rating === 'tight' ? step : -step)));
        me.fitAdjust[group][p.area] = next;
        changes.push(`${C.groups[group]} ${def.label}: 몸 기준 목표 ${PF.sign(next - cur)}cm`);
      }
      const item = (state.closet || []).find((c) => c.id === g.gid);
      if (item) {
        item.feel = item.feel || {};
        item.feel[p.area] = p.rating;
        const fin = PF.num(p.final);
        if (fin != null) { item.values = item.values || {}; item.values[p.area] = { v: fin, src: p.finalSrc || 'target' }; }
      }
    }
    return changes;
  };

  /* ── 쇼핑몰 사이즈표 붙여넣기 → {kind, sizes:[{label, values(단면)}]} ── */
  const KEYS = {
    top: { shoulder: ['어깨'], chest: ['가슴'], waist: ['허리'], sleeve: ['소매', '팔길이', '팔'], length: ['총장', '총기장', '기장'] },
    bottom: { waist: ['허리'], hip: ['엉덩이', '힙'], thigh: ['허벅지'], rise: ['밑위'], hem: ['밑단'], inseam: ['인심', '안쪽', '안기장', '인seam'] },
  };
  function areaOfWord(group, w) {
    const s = String(w).replace(/\s/g, '');
    for (const [a, ks] of Object.entries(KEYS[group])) if (ks.some((k) => s.includes(k))) return a;
    return null;
  }
  F.parseChart = function (text, group, force) {
    const QUAL = /^(\(?단면\)?|\(?둘레\)?|너비|길이|반폭|\(?cm\)?)$/i;
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
      const out = [];
      for (const t of l.split(/[\t|,]+|\s+/).filter(Boolean)) {
        if (QUAL.test(t) && out.length && PF.num(out[out.length - 1]) == null) out[out.length - 1] += t;
        else out.push(t);
      }
      return out;
    });
    if (lines.length < 2) return { error: '첫 줄 머리글 + 사이즈 줄이 한 줄 이상 있어야 해요' };
    const head = lines[0];
    const rows = lines.slice(1);
    const transposed = rows.every((r) => areaOfWord(group, r[0]));
    let table;
    if (transposed) {
      const labels = head.filter((h) => !areaOfWord(group, h) && !/사이즈|size|부위|^\(?cm\)?$/i.test(h));
      table = labels.map((lab, i) => ({ label: lab, cells: rows.map((r) => ({ word: r[0], v: PF.num(r.slice(r.length - labels.length)[i]) })) }));
    } else {
      const width = Math.max(...rows.map((r) => r.length));
      const words = head.length >= width ? head.slice(head.length - (width - 1)) : head;
      table = rows.map((r) => ({ label: r[0], cells: r.slice(1).map((v, i) => ({ word: words[i] || '', v: PF.num(v) })) }));
    }
    const headTxt = transposed ? rows.map((r) => r[0]).join(' ') : head.join(' ');
    const used = new Set(), ignored = new Set();
    const sizes = table.filter((t) => t.label).map((t) => {
      const values = {};
      for (const c of t.cells) {
        const a = areaOfWord(group, c.word);
        if (!a || c.v == null) { if (c.word) ignored.add(c.word); continue; }
        if (values[a] != null) continue;
        values[a] = c.v; used.add(a);
      }
      return { label: String(t.label).slice(0, 12), values };
    }).filter((s) => Object.keys(s.values).length);
    if (!sizes.length) return { error: '머리글에서 부위 이름(어깨·가슴·총장·허리·허벅지…)을 못 찾았어요' };
    let kind = force === 'circ' || force === 'flat' ? force : /둘레/.test(headTxt) ? 'circ' : /단면|반폭/.test(headTxt) ? 'flat' : null;
    let guessed = false;
    if (!kind) {
      guessed = true;
      const probe = group === 'top' ? sizes.map((s) => s.values.chest).find((v) => v != null) : sizes.map((s) => s.values.waist).find((v) => v != null);
      kind = probe != null && probe > (group === 'top' ? 75 : 55) ? 'circ' : 'flat';
    }
    if (kind === 'circ') {
      for (const s of sizes) for (const a of Object.keys(s.values)) if (F.areaDef(group, a).kind === 'circ') s.values[a] = PF.r1(s.values[a] / 2);
    }
    return { kind, guessed, sizes, used: [...used], ignored: [...ignored].filter((w) => !/사이즈|size/i.test(w)) };
  };
})(globalThis);
