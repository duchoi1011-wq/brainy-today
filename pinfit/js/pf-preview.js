/* 수선 미리보기 그림 — 옷 단면 숫자로 펼친 옷 모양을 그리고, 목표는 점선으로 겹친다.
   그림은 모양 짐작용이다(실제 패턴 아님). 숫자는 그림 아래 목록이 정본. */
(function (G) {
  const PF = (G.PF = G.PF || {});
  const DEF = {
    shirt: { shoulder: 45, chest: 54, waist: 50, length: 74, sleeve: 62 },
    tee: { shoulder: 47, chest: 54, waist: 52, length: 70, sleeve: 21 },
    knit: { shoulder: 46, chest: 54, waist: 50, length: 66, sleeve: 61 },
    jacket: { shoulder: 46, chest: 55, waist: 50, length: 73, sleeve: 62 },
    coat: { shoulder: 47, chest: 58, waist: 55, length: 104, sleeve: 63 },
    pants: { waist: 41, hip: 52, thigh: 31, rise: 27, hem: 19, inseam: 76 },
    jeans: { waist: 41, hip: 51, thigh: 30, rise: 26, hem: 18, inseam: 78 },
  };
  const P = (x, y) => `${PF.r1(x)},${PF.r1(y)}`;

  function topShape(cat, v) {
    const d = Object.assign({}, DEF[cat] || DEF.shirt);
    for (const k in v) if (v[k] != null) d[k] = v[k];
    const hs = d.shoulder / 2, hc = d.chest / 2, hw = Math.min(d.waist / 2, hc + 3), L = d.length;
    const ah = cat === 'coat' || cat === 'jacket' ? 25 : 23;
    const th = (50 * Math.PI) / 180, dx = Math.cos(th), dy = Math.sin(th);
    const cw = d.sleeve < 35 ? 17 : 10;
    const sh = [hs, 4];
    const cuffT = [sh[0] + dx * d.sleeve, sh[1] + dy * d.sleeve];
    const cuffB = [cuffT[0] - Math.sin(th) * cw, cuffT[1] + Math.cos(th) * cw];
    const arm = [hc, 4 + ah];
    const wst = [hw, L * 0.62];
    const hem = [Math.max(hw, hc * 0.97), L];
    const R = [sh, cuffT, cuffB, arm, wst, hem];
    const Lf = R.slice().reverse().map(([x, y]) => [-x, y]);
    const path = `M${P(-9, 0)} Q${P(0, 8)} ${P(9, 0)} L` + R.map(([x, y]) => P(x, y)).join(' L') + ' L' + Lf.map(([x, y]) => P(x, y)).join(' L') + ' Z';
    const marks = { shoulder: [hs, 4], chest: [hc, 4 + ah + 2], waist: [hw, L * 0.62], length: [0, L], sleeve: [(cuffT[0] + cuffB[0]) / 2, (cuffT[1] + cuffB[1]) / 2] };
    const xs = [cuffT[0], cuffB[0], hem[0]].map(Math.abs);
    return { path, marks, w: Math.max(...xs), h: Math.max(L, cuffB[1]) };
  }

  function bottomShape(cat, v) {
    const d = Object.assign({}, DEF[cat] || DEF.pants);
    for (const k in v) if (v[k] != null) d[k] = v[k];
    const hw = d.waist / 2, hh = d.hip / 2, R = d.rise, I = d.inseam;
    const outT = Math.max(hh, d.thigh - 1), inT = Math.max(1, outT - d.thigh);
    const cT = (outT + inT) / 2, cH = cT + 1.5;
    const outH = cH + d.hem / 2, inH = Math.max(0.5, cH - d.hem / 2);
    const Rp = [[hw, 0], [hh, R * 0.72], [outT, R + 2], [outH, R + I], [inH, R + I], [inT, R + 2], [0.01, R]];
    const Lp = Rp.slice(0, -1).reverse().map(([x, y]) => [-x, y]);
    const path = `M${P(-hw, 0)} L${P(hw, 0)} L` + Rp.slice(1).map(([x, y]) => P(x, y)).join(' L') + ' L' + Lp.map(([x, y]) => P(x, y)).join(' L') + ' Z';
    const marks = { waist: [hw, 0], hip: [hh, R * 0.72], thigh: [outT, R + 2], rise: [0, R], hem: [outH, R + I], inseam: [(inT + inH) / 2, R + I * 0.5] };
    return { path, marks, w: Math.max(hw, hh, outT, outH), h: R + I };
  }

  /* values: {부위: 단면 cm} · targets: [{area, to}] · 반환: svg 글 */
  PF.preview = function (cat, values, targets, opts) {
    const group = PF.fit ? PF.fit.groupOf(cat) : (DEF[cat] && 'waist' in DEF[cat] && 'hip' in DEF[cat] ? 'bottom' : 'top');
    const shape = group === 'bottom' ? bottomShape : topShape;
    const now = {};
    for (const k in values || {}) now[k] = PF.num(typeof values[k] === 'object' && values[k] ? values[k].v : values[k]);
    const after = Object.assign({}, now);
    /* 번호는 목록과 같게 원래 순번을 쓴다. 지금 치수를 모르는 곳은 모양을 바꾸지 않고 번호만 찍는다(지어낸 변화량 없음) */
    const tl = (targets || []).map((t, i) => ({ t, n: i + 1 })).filter((x) => PF.num(x.t.to) != null);
    for (const { t } of tl) if (now[t.area] != null) after[t.area] = PF.num(t.to);
    const a = shape(cat, now), b = shape(cat, after);
    const W = Math.max(a.w, b.w) + 6, H = Math.max(a.h, b.h) + 6;
    const fs = Math.max(3.2, W / 11);
    let marks = '';
    tl.forEach(({ t, n }) => {
      const m = b.marks[t.area] || a.marks[t.area];
      if (!m) return;
      marks += `<g class="pv-mk"><circle cx="${PF.r1(m[0])}" cy="${PF.r1(m[1])}" r="${PF.r1(fs * 0.62)}"/><text x="${PF.r1(m[0])}" y="${PF.r1(m[1] + fs * 0.34)}" font-size="${PF.r1(fs * 0.85)}" text-anchor="middle">${n}</text></g>`;
    });
    const label = (opts && opts.label) || '수선 미리보기';
    return `<svg class="pv-svg" viewBox="${PF.r1(-W)} -4 ${PF.r1(W * 2)} ${PF.r1(H + 4)}" role="img" aria-label="${PF.esc(label)}">` +
      `<path class="pv-now" d="${a.path}"/>` + (tl.length ? `<path class="pv-after" d="${b.path}"/>` : '') + marks + '</svg>';
  };
})(globalThis);
