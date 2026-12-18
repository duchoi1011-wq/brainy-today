/* 수선 의뢰서 한 장 — 수선사 화면과 「보내기 전 미리보기」가 같은 함수로 그린다(보이는 것이 곧 보내는 것). */
(function (G) {
  const PF = (G.PF = G.PF || {});
  const e = (s) => PF.esc(s);

  PF.garmentTargets = function (g) {
    const group = PF.fit.groupOf(g.cat);
    const C = PF.fit.cfg();
    const tl = (g.targets || []).filter((t) => PF.num(t.to) != null);
    if (!tl.length) return '<p class="fine">목표 치수 없음 — 아래 요청 글을 봐 주세요.</p>';
    return '<div>' + tl.map((t, i) => {
      const def = PF.fit.areaDef(group, t.area) || { label: t.area, flat: '' };
      const d = PF.num(t.to) - PF.num(t.from);
      return `<div class="tg"><span class="n">${i + 1}</span><div><b>${e(def.label)}</b> <span class="num">${PF.fmt(t.from)} → <b>${PF.fmt(t.to)}</b> cm</span> <span class="pill ${d < 0 ? 'brass' : 'warn'}">${d < 0 ? PF.fmt(-d) + ' 줄임' : d > 0 ? PF.fmt(d) + ' 늘림' : '그대로'}</span>` +
        `<div class="tiny">${e(def.flat ? '재는 곳: ' + def.flat : '')}${def.kind === 'circ' ? ' · 단면(펴서 잰 폭) 기준' : ''}</div>${t.how ? `<div class="fine">${e(t.how)}</div>` : ''}</div><span></span></div>`;
    }).join('') + '</div>';
  };

  PF.orderSheet = function (p) {
    const C = PF.fit.cfg();
    const exp = p.expires ? new Date(p.expires) : null;
    let h = `<div class="card accent"><span class="eyebrow">Alteration order · 수선 의뢰서</span><h1>${e(p.title || '수선 의뢰')}</h1>` +
      `<div class="row"><span class="pill ink">${p.ownerNick && p.ownerNick !== '의뢰인' ? '의뢰인 ' + e(p.ownerNick) : '의뢰인'}</span>${p.tailorName ? `<span class="pill">받는 곳 ${e(p.tailorName)}</span>` : ''}<span class="pill">${p.garments.length}벌</span>${p.due ? `<span class="pill warn">희망일 ${e(p.due)}</span>` : ''}${p.budget ? `<span class="pill">예산 ${e(p.budget)}</span>` : ''}</div>` +
      (p.goal ? `<p class="sub">${e(p.goal)}</p>` : '') +
      `<p class="tiny">숫자는 옷을 바닥에 펴서 잰 단면·길이(cm)예요.${exp ? ` 이 의뢰서는 ${PF.day(p.expires)}까지 열려요.` : ''}</p></div>`;
    p.garments.forEach((g, i) => {
      const url = PF.safeUrl(g.url);
      const links = (g.links || []).map(PF.safeUrl).filter((u) => u && u !== url);
      h += `<div class="card"><div class="row between"><span class="eyebrow">${i + 1}벌째 · ${e(PF.fit.catLabel(g.cat))}</span>${g.size ? `<span class="pill">사이즈 ${e(g.size)}</span>` : ''}</div>` +
        `<h2>${e(g.name)}</h2>${g.brand ? `<p class="tiny">${e(g.brand)}</p>` : ''}` +
        `<div class="pv">${PF.preview(g.cat, g.values, g.targets, { label: g.name + ' 수선 전후' })}</div>` +
        `<div class="legend"><span><i></i>지금</span><span><i class="after"></i>수선 뒤 (모양 짐작)</span></div>` +
        `<h3>고칠 곳</h3>${PF.garmentTargets(g)}` +
        (g.cautions ? `<div class="banner"><b>주의</b> ${e(g.cautions)}</div>` : '') +
        (url || links.length ? `<div class="stack s"><h3>옷 정보 링크</h3>${[url, ...links].filter(Boolean).map((u) => `<a href="${e(u)}" target="_blank" rel="noopener noreferrer nofollow">${e(PF.host(u) || u)} ↗</a>`).join('')}<p class="tiny">다른 사이트로 이동해요. 의뢰인이 붙인 링크예요.</p></div>` : '') +
        `<details><summary>이 옷 지금 치수 전체</summary><table class="tbl"><tbody>${Object.entries(g.values || {}).map(([a, v]) => {
          const def = PF.fit.areaDef(PF.fit.groupOf(g.cat), a);
          return def ? `<tr><td>${e(def.label)}</td><td>${PF.fmt(v)} cm</td></tr>` : '';
        }).join('')}</tbody></table></details></div>`;
    });
    if (p.body && Object.keys(p.body).length) {
      h += `<div class="card"><h3>의뢰인 몸 치수 (의뢰인이 보내기로 고른 것만)</h3><table class="tbl"><tbody>${Object.entries(p.body).map(([k, b]) => `<tr><td>${e((C.body[k] || {}).label || k)}</td><td>${PF.fmt(b.v)} cm ${b.src === 'estimated' ? '<span class="pill warn">추정</span>' : b.src === 'example' ? '<span class="pill ex">예시</span>' : ''}</td></tr>`).join('')}</tbody></table><p class="tiny">몸 치수는 둘레(한 바퀴)예요. 옷 단면과 다릅니다.</p></div>`;
    }
    return h;
  };
})(globalThis);
