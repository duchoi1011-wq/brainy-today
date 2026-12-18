/* 핀핏 가져오기 — 「핀핏 담기」(북마클릿)가 넘긴 #in= 꾸러미, 붙여 넣은 링크·공유 문구를 후보 상품으로 바꾼다.
   받는 것: 상품 이름 · 링크 · 사진 주소 · 가격 · 보이는 사이즈표 글. 그 밖의 칸은 버린다. 저장은 하지 않는다(화면이 확인받고 저장). */
(function (G) {
  const PF = (G.PF = G.PF || {});
  const I = (PF.imp = {});
  const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n) : '');
  const httpsImg = (u) => { const x = PF.safeUrl(u); return /^https:\/\//.test(x) ? x : ''; };

  /* 꾸러미 풀기 — base64url(UTF-8 JSON) */
  I.decode = function (b64) {
    let txt;
    try { txt = new TextDecoder().decode(PF.b64u.dec(String(b64 || '').trim())); } catch (e) { throw new Error('핀핏 담기 꾸러미를 읽지 못했어요 — 주소가 잘렸을 수 있어요'); }
    let j;
    try { j = JSON.parse(txt); } catch (e) { throw new Error('핀핏 담기 꾸러미 모양이 아니에요'); }
    if (!j || j.k !== 'pinfit-in' || j.v !== 1 || !Array.isArray(j.items)) throw new Error('핀핏 담기 꾸러미가 아니에요');
    return I.clean(j);
  };
  I.clean = function (j) {
    const items = j.items.slice(0, 40).map((x) => ({
      k: x && x.k === 'detail' ? 'detail' : 'card',
      name: str(x && x.name, 120), brand: str(x && x.brand, 40), url: PF.safeUrl(x && x.url), img: httpsImg(x && x.img),
      price: Number.isFinite(+(x && x.price)) && +x.price >= 1000 && +x.price < 1e8 ? Math.round(+x.price) : null,
      charts: Array.isArray(x && x.charts) ? x.charts.slice(0, 3).map((c) => str(c, 1500)).filter(Boolean) : [],
    })).filter((x) => x.url || x.name);
    return { from: PF.host(PF.safeUrl(j.page)) || str(j.from, 60), page: PF.safeUrl(j.page), title: str(j.title, 120), at: str(j.at, 40), items };
  };

  /* 몰 알아보기 — hosts 끝이 맞으면 그 몰 */
  I.mallOf = function (url, malls) {
    const h = PF.host(url);
    if (!h) return null;
    return (malls || []).find((m) => (m.hosts || []).some((x) => h === x || h.endsWith('.' + x))) || null;
  };
  const CATW = [['knit', /니트|스웨터|가디건|카디건|풀오버|knit|sweater|cardigan/i], ['jacket', /자켓|재킷|블레이저|블루종|점퍼|jacket|blazer|blouson/i], ['coat', /코트|coat|트렌치/i],
    ['shirt', /^(?!.*(팬츠|바지|슬랙스|pants|trousers)).*(셔츠|남방|shirt|블라우스|blouse)/i], ['jeans', /데님|청바지|진\b|jeans|denim/i], ['pants', /슬랙스|팬츠|바지|치노|트라우저|조거|pants|trousers|slacks|chino/i], ['tee', /티셔츠|반팔|긴팔|\b티\b|t-?shirt|tee|맨투맨|스웨트셔츠|후드/i], ['shirt', /셔츠|남방|shirt|블라우스|blouse/i]];
  I.guessCat = function (name) { const s = String(name || ''); for (const [c, re] of CATW) if (re.test(s)) return c; return null; };

  /* 사이즈표 글 → 옷 치수 표 또는 몸 치수 기준표 */
  I.readCharts = function (charts, cat) {
    const group = PF.fit.groupOf(cat);
    for (const t of charts || []) {
      const r = PF.fit.parseChart(t, group);
      if (!r.error) return r;
    }
    return null;
  };

  /* 같은 상품 알아보기 — 몰 주소의 상품 번호 */
  I.productKey = function (url) {
    const u = PF.safeUrl(url);
    if (!u) return '';
    const h = PF.host(u);
    const m = /(?:goods|products?|catalog|item|detail)[/=](\w[\w-]{3,})|(\d{6,})/i.exec(u.replace(/[?#].*$/, '') + ' ' + (u.split('?')[1] || ''));
    return m ? `${h}:${m[1] || m[2]}` : h + ':' + u.replace(/[?#].*$/, '');
  };

  /* 담기 꾸러미 한 벌 → 후보 상품 */
  I.toCandidate = function (it, malls, opt) {
    const o = opt || {};
    const mall = I.mallOf(it.url, malls);
    const cat = o.cat || it.cat || I.guessCat(it.name) || 'shirt';
    const read = I.readCharts(it.charts, cat);
    const c = {
      id: PF.uid(10), name: it.name || '이름 없는 상품', brand: it.brand || '', shop: mall ? mall.name : PF.host(it.url), mallId: mall ? mall.id : '', url: it.url || '', img: it.img || '',
      price: it.price || null, cat, catGuessed: !o.cat && !it.cat, status: 'open', note: '', srcKind: o.srcKind || it.k || 'paste', importedAt: PF.now(),
      chartText: (it.charts || [])[0] || '', chartKind: null, sizes: [], bodyChart: null, derived: [], feedId: it.feedId || '',
    };
    if (read && read.kind === 'body') c.bodyChart = { keys: read.keys, sizes: read.sizes };
    else if (read) { c.chartKind = read.kind; c.chartGuessed = read.guessed; c.sizes = read.sizes; c.derived = read.derived || []; }
    return c;
  };

  /* 붙여 넣은 글 — 핀핏 담기 링크(#in=) · 상품 링크 · 공유 문구. 링크 앞뒤 글에서 이름·가격을 짐작한다 */
  I.fromText = function (text, malls, feed) {
    const t = String(text || '').slice(0, 20000);
    const out = [], seen = new Set();
    const add = (it) => { const k = it.url ? I.productKey(it.url) : 'n:' + it.name; if (seen.has(k)) return; seen.add(k); out.push(it); };
    for (const m of t.matchAll(/#in=([A-Za-z0-9_-]{20,})/g)) {
      try { for (const it of I.decode(m[1]).items) add(it); } catch (e) { /* 잘린 꾸러미는 건너뛰고 아래에서 알린다 */ }
    }
    const urls = [...t.matchAll(/https?:\/\/[^\s<>"'「」()]+/g)].map((m) => ({ url: m[0].replace(/[.,)\]」』]+$/, ''), i: m.index }));
    urls.forEach((u, n) => {
      if (/#in=/.test(u.url)) return;
      const url = PF.safeUrl(u.url);
      if (!url) return;
      const fk = I.productKey(url);
      const hit = (feed || []).find((f) => I.productKey(f.url) === fk);
      if (hit) { add({ k: 'feed', name: hit.name, brand: hit.brand, url: hit.url, img: hit.img, price: hit.price, charts: hit.charts || [], cat: hit.cat, feedId: hit.id }); return; }
      const start = n ? urls[n - 1].i + urls[n - 1].url.length : 0;
      const before = t.slice(Math.max(start, u.i - 200), u.i);
      const line = before.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).pop() || '';
      const pm = /(\d{1,3}(?:,\d{3})+|\d{4,8})\s*원/.exec(before);
      const name = line.replace(/^\s*\[[^\]]{1,20}\]\s*/, '').replace(/(\d{1,3}(?:,\d{3})+|\d{4,8})\s*원.*$/, '').replace(/[\s|·:-]+$/, '').slice(0, 120);
      add({ k: 'paste', name, brand: '', url, img: '', price: pm ? +pm[1].replace(/,/g, '') : null, charts: [] });
    });
    return out;
  };

  /* 목록에서 넘어온 카드에 표가 없고, 핀핏이 아는 실상품이면 그 표·사진을 붙인다 */
  I.enrich = function (it, feed) {
    if (!it || (it.charts && it.charts.length) || !it.url) return it;
    const k = I.productKey(it.url);
    const f = (feed || []).find((x) => I.productKey(x.url) === k);
    return f ? Object.assign({}, it, { charts: f.charts || [], cat: it.cat || f.cat, img: it.img || f.img, brand: it.brand || f.brand, feedId: f.id }) : it;
  };

  /* 담은 목록에서 이미 있는 상품인지 */
  I.findSame = (cands, url) => { const k = url && I.productKey(url); return k ? (cands || []).find((c) => c.url && I.productKey(c.url) === k) : null; };

  /* 실상품 피드 한 벌 → 담기용 꾸러미 모양 */
  I.fromFeed = (f) => ({ k: 'feed', name: f.name, brand: f.brand, url: f.url, img: f.img, price: f.price, charts: f.charts || [], cat: f.cat, feedId: f.id });
})(globalThis);
