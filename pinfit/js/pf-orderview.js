/* 수선 의뢰서 한 장 — 수선사 화면과 「보내기 전 미리보기」가 같은 함수로 그린다(보이는 것이 곧 보내는 것). */
(function (G) {
  const PF = (G.PF = G.PF || {});
  const e = (s) => PF.esc(s);

  /* 치수 출처 — 수선사가 「쇼핑몰 표기·예시라 실제와 다를 수 있다」를 바로 알게 */
  const SRC = { measured: ['실측', 'good'], listed: ['쇼핑몰 표기', 'warn'], example: ['예시', 'ex'], estimated: ['추정', 'warn'], tailor: ['수선사 잼', 'good'], target: ['목표값(잰 값 아님)', 'warn'] };
  PF.srcTag = (src) => { const x = SRC[src]; return x ? `<span class="pill ${x[1]}">${x[0]}</span>` : ''; };

  /* 고칠 곳 목록. 지금 치수를 모르면 증감량을 지어내지 않고 「완성 치수」만 보인다 */
  PF.garmentTargets = function (g) {
    const group = PF.fit.groupOf(g.cat);
    const list = (g.targets || []).map((t, i) => ({ t, n: i + 1 })).filter(({ t }) => PF.num(t.to) != null || String(t.how || '').trim());
    if (!list.length) return '<p class="fine">치수로 정한 고칠 곳은 없어요 — 요청 글과 주의할 점을 봐 주세요.</p>';
    return '<div>' + list.map(({ t, n }) => {
      const def = PF.fit.areaDef(group, t.area) || { label: t.area, flat: '' };
      const to = PF.num(t.to), from = PF.num(t.from);
      const src = (g.src || {})[t.area];
      let nums, pill;
      if (to == null) { nums = '<span class="fine">치수 없이 글로 요청</span>'; pill = '<span class="pill">요청 글</span>'; }
      else if (from == null) { nums = `<span class="num">지금 치수 모름 → 완성 <b>${PF.fmt(to)}</b> cm</span>`; pill = '<span class="pill warn">실물 재서 맞춤</span>'; }
      else {
        const d = to - from;
        nums = `<span class="num">${PF.fmt(from)} → <b>${PF.fmt(to)}</b> cm</span>`;
        pill = `<span class="pill ${d < 0 ? 'brass' : d > 0 ? 'warn' : ''}">${d < 0 ? PF.fmt(-d) + ' 줄임' : d > 0 ? PF.fmt(d) + ' 늘림' : '그대로'}</span>`;
      }
      const where = def.flat ? '재는 곳: ' + def.flat : '';
      return `<div class="tg"><span class="n">${n}</span><div><b>${e(def.label)}</b> ${nums} ${pill}` +
        `<div class="tiny">${e(where)}${def.kind === 'circ' ? ' · 단면(펴서 잰 폭) 기준' : ''}${from != null && src ? ` · 지금 치수 출처 ${PF.srcTag(src)}` : ''}</div>${t.how ? `<div class="fine">${e(t.how)}</div>` : ''}</div><span></span></div>`;
    }).join('') + '</div>';
  };

  PF.orderSheet = function (p) {
    const C = PF.fit.cfg();
    const exp = p.expires ? new Date(p.expires) : null;
    const srcs = new Set();
    for (const g of p.garments) for (const a of Object.keys(g.values || {})) srcs.add((g.src || {})[a] || '');
    const unsure = ['listed', 'example', 'target', 'estimated', ''].filter((x) => srcs.has(x));
    let h = `<div class="card accent"><span class="eyebrow">수선 의뢰서</span><h1>${e(p.title || '수선 의뢰')}</h1>` +
      `<div class="row"><span class="pill ink">${p.ownerNick && p.ownerNick !== '의뢰인' ? '의뢰인 ' + e(p.ownerNick) : '의뢰인'}</span>${p.tailorName ? `<span class="pill">받는 곳 ${e(p.tailorName)}</span>` : ''}<span class="pill">${p.garments.length}벌</span>${p.due ? `<span class="pill warn">희망일 ${e(p.due)}</span>` : ''}${p.budget ? `<span class="pill">예산 ${e(p.budget)}</span>` : ''}${p.example ? '<span class="pill ex">예시 의뢰</span>' : ''}</div>` +
      (p.goal ? `<p class="sub">${e(p.goal)}</p>` : '') +
      `<p class="tiny">숫자는 옷을 바닥에 펴서 잰 단면·길이(cm)예요.${exp ? ` 이 의뢰서는 ${PF.day(p.expires)}까지 열려요.` : ''}</p></div>` +
      `<div class="banner"><span><b>재단 전에 실물을 직접 재서 대조해 주세요.</b> 치수마다 출처가 붙어 있어요 — ${unsure.length ? `「${unsure.filter(Boolean).map((x) => SRC[x][0]).join('」·「') || '출처 모름'}」 값은 실제 옷과 다를 수 있어요.` : '의뢰인이 잰 값도 재는 법에 따라 1cm 안팎 차이 날 수 있어요.'}</span></div>`;
    p.garments.forEach((g, i) => {
      const url = PF.safeUrl(g.url);
      const links = (g.links || []).map(PF.safeUrl).filter((u) => u && u !== url);
      h += `<div class="card"><div class="row between"><span class="eyebrow">${i + 1}벌째 · ${e(PF.fit.catLabel(g.cat))}</span><span class="row">${g.size ? `<span class="pill">사이즈 ${e(g.size)}</span>` : ''}${g.example ? '<span class="pill ex">예시</span>' : ''}</span></div>` +
        `<div class="row nowrap" style="align-items:flex-start;gap:12px">${/^https:\/\//.test(PF.safeUrl(g.img)) ? `<div class="order-photo" style="width:72px"><img src="${e(PF.safeUrl(g.img))}" alt="" loading="lazy" referrerpolicy="no-referrer"></div>` : ''}<div class="grow"><h2>${e(g.name)}</h2>${g.brand ? `<p class="tiny">${e(g.brand)}</p>` : ''}</div></div>` +
        `<div class="pv">${PF.preview(g.cat, g.values, g.targets, { label: g.name + ' 수선 전후' })}</div>` +
        `<div class="legend"><span><i></i>지금</span><span><i class="after"></i>수선 뒤 (모양 짐작)</span></div>` +
        `<h3>고칠 곳</h3>${PF.garmentTargets(g)}` +
        (g.cautions ? `<div class="banner"><b>주의</b> ${e(g.cautions)}</div>` : '') +
        (url || links.length ? `<div class="stack s"><h3>옷 정보 링크</h3>${[url, ...links].filter(Boolean).map((u) => `<a href="${e(u)}" target="_blank" rel="noopener noreferrer nofollow">${e(PF.host(u) || u)} ↗</a>`).join('')}<p class="tiny">다른 사이트로 이동해요. 의뢰인이 붙인 링크예요.</p></div>` : '') +
        `<details><summary>이 옷 지금 치수 전체 · 출처</summary>${Object.keys(g.values || {}).length ? `<table class="tbl"><tbody>${Object.entries(g.values || {}).map(([a, v]) => {
          const def = PF.fit.areaDef(PF.fit.groupOf(g.cat), a);
          return def ? `<tr><td>${e(def.label)}</td><td>${PF.fmt(v)} cm ${PF.srcTag((g.src || {})[a]) || '<span class="pill">출처 모름</span>'}</td></tr>` : '';
        }).join('')}</tbody></table>` : '<p class="tiny">의뢰인이 넣은 치수가 없어요 — 실물을 재 주세요.</p>'}</details></div>`;
    });
    if (p.body && Object.keys(p.body).length) {
      h += `<div class="card"><h3>의뢰인 몸 치수 (의뢰인이 부위마다 보내기로 고른 것만)</h3><table class="tbl"><tbody>${Object.entries(p.body).map(([k, b]) => `<tr><td>${e((C.body[k] || {}).label || k)}</td><td>${PF.fmt(b.v)} cm ${PF.srcTag(b.src)}</td></tr>`).join('')}</tbody></table><p class="tiny">몸 치수는 몸을 잰 값(둘레는 한 바퀴)이에요. 옷 단면과 다릅니다.</p></div>`;
    }
    return h;
  };
})(globalThis);
