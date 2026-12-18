/* 핀핏 「가져오기」 북마클릿 — 사용자가 쇼핑몰 페이지(로그인한 추천 목록·상품 상세)에서 직접 눌러 실행한다.
   읽는 것: 상품 이름 · 링크 · 사진 주소 · 가격 · 브랜드 · 화면에 보이는 사이즈표 글.
   읽지 않는 것: 쿠키 · 저장소 · 입력칸 · 계정 이름 · 주문·배송 정보. 다른 서버로 보내지 않고, 핀핏 주소의 # 뒤에 담아 새 탭으로 연다.
   이 함수 하나가 원본이다 — 앱이 toString() 으로 북마클릿 주소를 만들고(설치 안내), 시험(tests)도 같은 함수를 쓴다.
   함수 안에서 바깥 변수를 쓰지 않는다(북마클릿으로 떼어 내도 돌아야 함). */
(function (G) {
  function pinfitGrab(BASE, MODE) {
    var d = document, L = location, W = window;
    var fix = function (s) { s = String(s == null ? '' : s); if (/[\u00c0-\u00ff][\u0080-\u00bf]/.test(s)) { try { return decodeURIComponent(escape(s)); } catch (e) { return s; } } return s; };
    var clip = function (s, n) { return fix(s).replace(/\s+/g, ' ').trim().slice(0, n); };
    var abs = function (u) { try { var x = new URL(String(u || '').trim(), L.href); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
    var TRACK = /^(utm_|fbclid|gclid|n_|NaPm|ref$|referer$|_ga|igshid|mc_|spm|scm|trackingId|recommendId|recoId|sessionId)/i;
    var clean = function (u) {
      u = abs(u); if (!u) return '';
      try {
        var x = new URL(u); var ks = [];
        /* 상품 번호가 주소 경로에 있으면 상품 고르는 칸(색 v1 등)만 남기고 검색어·정렬·출처 같은 부가 칸은 모두 버린다 */
        var inPath = /\/(products?|goods|item|items|catalog|detail|prd|prod)\/[\w-]{3,}|\/\d{6,}(\/|$)|-p\d{6,}\.html/i.test(x.pathname);
        x.searchParams.forEach(function (v, k) { if (TRACK.test(k) || (inPath && !/^(v1|colou?r|colou?rCode|variant|sku|optionNo)$/i.test(k))) ks.push(k); });
        ks.forEach(function (k) { x.searchParams.delete(k); }); x.hash = ''; return x.href.slice(0, 400);
      } catch (e) { return u.slice(0, 400); }
    };
    var meta = function (p) { var m = d.querySelector('meta[property="' + p + '"],meta[name="' + p + '"],meta[itemprop="' + p + '"]'); return m ? m.getAttribute('content') || '' : ''; };
    var won = function (s) { var n = parseInt(String(s == null ? '' : s).replace(/[^\d.]/g, ''), 10); return isFinite(n) && n >= 1000 && n < 1e8 ? n : null; };
    var vis = function (el) { if (!el || !el.getBoundingClientRect) return false; var r = el.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; var cs = W.getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none'; };
    var imgOf = function (im) {
      if (!im) return '';
      var c = [im.currentSrc, im.getAttribute('src'), im.getAttribute('data-src'), im.getAttribute('data-original'), im.getAttribute('data-lazy-src'), (im.getAttribute('srcset') || im.getAttribute('data-srcset') || '').split(',').pop().trim().split(' ')[0]];
      for (var i = 0; i < c.length; i++) { var s = abs(c[i]); if (/^https:/.test(s) && !/noimg|blank|placeholder|spacer|\.gif(\?|$)/i.test(s)) return s.slice(0, 500); }
      return '';
    };

    var PROD = /\/(products?|goods|item|items|catalog|detail|good|prd|prod|p)\/[\w-]{3,}|[?&](goodsNo|productNo|prdNo|itemId|goods_no|product_no|productId|catalog_id)=|productpage\.|\/product\.|\/(\d{6,})(\/|$|\?)|-p\d{6,}\.html/i;
    var NOTPROD = /\/(content|contents|event|events|story|magazine|brand|brands|search|category|categories|exhibition|plan|special|campaign|cart|order|login|member|mypage|my|newsroom|news|press|pr|notice|notices|faq|help|support|cs|customer|policy|terms|privacy|about|company|corp|ir|esg|recruit|careers?|store|stores|blog|board|community|review|reviews|snap|coupon|benefit|promotion|ranking|lookbook|collection|collections|stylist|styling)\//i;
    /* 기업·뉴스·고객센터 같은 몰이 아닌 곳(주소 앞머리) */
    var NOTHOST = /^(corp|ir|esg|newsroom|press|about|company|careers?|recruit|help|support|cs|blog|news|investor|invest|policy|legal)\./i;
    var NOTREGION = 'footer,header,nav,aside,[role="contentinfo"],[role="navigation"],[role="banner"],[class*="footer" i],[id*="footer" i],[class*="newsroom" i]';
    var isProdUrl = function (h) {
      var x; try { x = new URL(h); } catch (e) { return false; }
      return PROD.test(h) && !NOTPROD.test(x.pathname + '/') && !NOTHOST.test(x.hostname);
    };
    var inNoRegion = function (el) { return !!(el.closest && el.closest(NOTREGION)); };
    /* 목록 카드 · 가격 칸 글에서 가격: 할인율(%) 바로 뒤 숫자 → 「원」 붙은 숫자 → 쉼표 숫자 */
    var priceIn = function (t) {
      t = String(t || '');
      var after = t.match(/%\s*\n?\s*(\d{1,3}(?:,\d{3})+)/);
      if (after) return won(after[1]);
      var w = t.match(/(?:₩\s*)?(\d{1,3}(?:,\d{3})+|\d{4,})\s*원/) || t.match(/₩\s*(\d{1,3}(?:,\d{3})+)/);
      if (w) return won(w[1]);
      var m = t.match(/\d{1,3}(?:,\d{3})+/);
      return m ? won(m[0]) : null;
    };

    /* ── 상세: 구조화 자료(JSON-LD) → 공유 태그(og) → 화면 ── */
    var ld = null;
    var walk = function (j) {
      if (!j || ld) return;
      if (Array.isArray(j)) { j.forEach(walk); return; }
      if (typeof j !== 'object') return;
      var t = [].concat(j['@type'] || []).join(' ');
      if (/Product/i.test(t)) { ld = j; return; }
      if (j['@graph']) walk(j['@graph']);
    };
    [].slice.call(d.querySelectorAll('script[type="application/ld+json"]')).forEach(function (s) { try { walk(JSON.parse(s.textContent)); } catch (e) { /* 깨진 구조화 자료는 건너뜀 */ } });
    var ogType = meta('og:type');
    var priceEls = [].slice.call(d.querySelectorAll('[class*="price" i]')).filter(vis);
    var pageIsShop = !NOTHOST.test(L.hostname) && !NOTPROD.test(L.pathname + '/');
    var looksProduct = pageIsShop && PROD.test(L.pathname + L.search) && meta('og:image') && priceEls.length;
    var detail = null;
    if (pageIsShop && (ld || /product/i.test(ogType) || meta('product:price:amount') || looksProduct)) {
      var offers = ld && (ld.offers || (ld.hasVariant && [].concat(ld.hasVariant)[0] && [].concat(ld.hasVariant)[0].offers)) || null;
      offers = offers ? [].concat(offers)[0] : null;
      var ldImg = ld && ld.image ? [].concat(ld.image)[0] : '';
      if (ldImg && typeof ldImg === 'object') ldImg = ldImg.url || ldImg.contentUrl || '';
      var brand = ld && ld.brand ? (typeof ld.brand === 'object' ? [].concat(ld.brand)[0].name : ld.brand) : meta('product:brand');
      var can = d.querySelector('link[rel="canonical"]');
      var ogt = clip(meta('og:title'), 120);
      var site = clip(meta('og:site_name'), 40);
      var nm = (ld && ld.name) || (ogt.length > 12 && !/^\[[^\]]+\]$/.test(ogt) && ogt !== site ? ogt : '') || d.title;
      detail = {
        k: 'detail',
        name: clip(nm, 120),
        brand: clip(brand, 40),
        url: clean((can && can.href) || meta('og:url') || L.href),
        img: abs(ldImg || meta('og:image')).slice(0, 500),
        price: won(offers && (offers.price || offers.lowPrice)) || won(meta('product:price:amount')) || won(meta('og:price:amount')),
        charts: [],
      };
      if (!detail.price) for (var pi = 0; pi < priceEls.length && !detail.price; pi++) detail.price = priceIn(priceEls[pi].innerText);
      /* 화면에 보이는 사이즈표만: 표(table) · 표 역할(role=table) 안에 부위 이름이 있는 것 */
      var SZ = /(어깨|가슴|총장|총기장|총길이|소매|허리|엉덩이|힙|허벅지|밑위|밑단|기장|인심|chest|shoulder|waist|sleeve|length)/i;
      var SIZE = /^(XXS|XS|S|M|L|XL|XXL|XXXL|[2-5]XL|FREE|F|ONE ?SIZE|\d{2,3}(\s?cm)?|\d{1,2})(\s?\([^)]{1,12}\))?$/i;
      var cells = function (row) { return [].slice.call(row.querySelectorAll('th,td,[role="cell"],[role="columnheader"],[role="rowheader"]')).map(function (c) { return clip(c.innerText, 24).replace(/^\d{1,2}[.)]?\s+(?!cm|mm|inch|in\b)(?=[^\d\s.~-])/i, ''); }); };
      [].slice.call(d.querySelectorAll('table,[role="table"]')).forEach(function (t) {
        if (detail.charts.length >= 3 || !vis(t)) return;
        var txt = t.innerText || '';
        if (!SZ.test(txt) || !/\d/.test(txt) || /inch|ITL|\bUK\b/i.test(txt)) return;
        var rows = [].slice.call(t.querySelectorAll('tr,[role="row"]')).map(cells).filter(function (r) { return r.join('').trim() && !(r.length === 1 && !/\d/.test(r[0])); });
        if (rows.length < 2) return;
        /* 줄 이름(사이즈)이 표 밖에 따로 있는 몰: 표 둘레에서 사이즈 글(S·M·L·95…)을 찾아 앞에 붙인다 */
        var w = rows[0].length;
        var data = rows.slice(1).filter(function (r, i, all) { return all.findIndex(function (x) { return x.join('|') === r.join('|'); }) === i; });
        if (data.length && SZ.test(rows[0][0]) && data.every(function (r) { return r.length === w && /^[\d.\-]+$/.test(r[0]); })) {
          var near = t.parentElement, labs = [];
          for (var up = 0; up < 4 && near && labs.length < data.length; up++, near = near.parentElement) {
            labs = [].slice.call(near.querySelectorAll('*')).filter(function (el) { return !t.contains(el) && !el.children.length && SIZE.test((el.innerText || '').trim()) && vis(el); }).map(function (el) { return el.innerText.trim(); });
            labs = labs.filter(function (x, i) { return labs.indexOf(x) === i; });
          }
          rows = [['사이즈'].concat(rows[0])].concat(data.map(function (r, i) { return [labs.length === data.length ? labs[i] : String(i + 1) + '번']; }).map(function (h, i) { return h.concat(data[i]); }));
        }
        var seenRow = {};
        rows = rows.filter(function (r) { var k = r.join('|'); if (seenRow[k]) return false; seenRow[k] = 1; return true; });
        var chart = rows.map(function (r) { return r.join('\t'); }).join('\n').slice(0, 1500);
        if (detail.charts.indexOf(chart) < 0) detail.charts.push(chart);
      });
    }

    /* ── 목록: 사진이 든 상품 링크 카드. 링크(a)가 없는 카드는 고를 수 없어 건너뛴다(그런 몰은 상세에서 한 벌씩) ── */
    var here = clean(L.href);
    var seen = {}, cards = [];
    if (detail) seen[detail.url] = 1;
    var boxOf = function (a) {
      var el = a;
      for (var i = 0; i < 6 && el.parentElement; i++) {
        el = el.parentElement;
        var t = el.innerText || '';
        if (/\d{1,3},\d{3}/.test(t)) {
          var hs = {}; [].slice.call(el.querySelectorAll('a[href]')).forEach(function (x) { if (PROD.test(x.href)) hs[clean(x.href)] = 1; });
          return Object.keys(hs).length <= 2 ? el : a.parentElement || a;
        }
      }
      return a.parentElement || a;
    };
    [].slice.call(d.querySelectorAll('a[href]')).forEach(function (a) {
      if (cards.length >= 40) return;
      var href = clean(a.href);
      if (!href || seen[href] || href === here || !isProdUrl(href) || inNoRegion(a)) return;
      var box = boxOf(a);
      var im = a.querySelector('img') || box.querySelector('img');
      var src = imgOf(im);
      if (!src || !vis(im)) return;
      var raw = box.innerText || '';
      var lines = raw.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      var alt = clip(im && im.alt, 100);
      if (/image \d+ of|default image|모습|보이며|이미지/i.test(alt)) alt = '';
      var name = alt || clip(lines.filter(function (x) { return !/\d\s*원|%|^[\d,.()]+$|쿠폰|무료배송|리뷰|오늘출발|단독/.test(x); }).sort(function (x, y) { return y.length - x.length; })[0], 100);
      var price = priceIn(raw);
      /* 가격이 안 보이는 카드는 상품이 아니라 기사·배너로 본다 */
      if (!name || !price) return;
      seen[href] = 1;
      cards.push({ k: 'card', name: name, url: href, img: src, price: price });
    });

    var items = (detail ? [detail] : []).concat(cards);
    var pack = { k: 'pinfit-in', v: 1, from: clip(L.hostname, 60), items: items };
    if (MODE === 'collect') return pack;
    if (MODE === 'probe') return { isProdUrl: isProdUrl, clean: clean };

    var send = function (list) {
      var p = { k: pack.k, v: 1, from: pack.from, items: list };
      var json = JSON.stringify(p);
      var b = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      var url = BASE + '#in=' + b;
      var w = W.open(url, '_blank');
      return w ? '' : url;
    };
    /* 상세 페이지는 바로 보낸다(원클릭). 목록이면 고르는 창을 띄운다 */
    if (detail && MODE !== 'pick') { var miss = send([detail]); if (!miss) return; items = [detail]; }

    var old = d.getElementById('pinfit-grab'); if (old) old.remove();
    var host = d.createElement('div'); host.id = 'pinfit-grab';
    host.style.cssText = 'position:fixed;z-index:2147483647;right:12px;bottom:12px;left:12px;max-width:420px;margin-left:auto';
    d.body.appendChild(host);
    var root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var css = '*{box-sizing:border-box;margin:0;font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo",sans-serif}.w{background:#fff;color:#111;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.28);padding:14px;max-height:70vh;display:flex;flex-direction:column;gap:10px;font-size:14px}.h{display:flex;justify-content:space-between;align-items:center;gap:8px}.h b{font-size:16px}.l{overflow:auto;display:flex;flex-direction:column;gap:6px}label{display:grid;grid-template-columns:22px 48px 1fr;gap:8px;align-items:center;min-height:56px;cursor:pointer}img{width:48px;height:56px;object-fit:cover;border-radius:6px;background:#f2f2f2}input{width:20px;height:20px;accent-color:#111}.n{font-size:13px;line-height:1.35;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.p{font-size:12px;color:#666}button{min-height:44px;border-radius:10px;border:1px solid #111;background:#111;color:#fff;font-weight:700;font-size:15px;padding:0 14px;cursor:pointer}button.g{background:#fff;color:#111;border-color:#ddd}.s{font-size:12px;color:#666;line-height:1.45}a{color:#111;font-weight:700;word-break:break-all}';
    var paint = function (missUrl) {
      root.innerHTML = '<style>' + css + '</style><div class="w"><div class="h"><b>핀핏으로 보낼 상품</b><button class="g" data-x="close" aria-label="닫기">닫기</button></div>' +
        (missUrl ? '<p class="s">새 탭이 막혔어요. 아래 링크를 눌러 핀핏을 여세요.</p><a href="' + esc(missUrl) + '" target="_blank" rel="noopener">핀핏 열기</a>' :
          (items.length ? '<p class="s">고른 상품의 이름·링크·사진·가격' + (detail ? '·보이는 사이즈표' : '') + '만 핀핏 새 탭으로 넘겨요. 로그인 정보는 읽지 않아요.</p><div class="l">' + items.map(function (it, i) {
            return '<label><input type="checkbox" data-i="' + i + '"' + (it.k === 'detail' ? ' checked' : '') + '><img src="' + esc(it.img) + '" alt="" referrerpolicy="no-referrer"><span><span class="n">' + esc(it.name) + '</span><span class="p">' + (it.price ? it.price.toLocaleString('ko-KR') + '원' : '가격 못 찾음') + '</span></span></label>';
          }).join('') + '</div><div class="h"><button class="g" data-x="all">모두 고르기</button><button data-x="send">핀핏으로 보내기</button></div>'
            : '<p class="s">이 페이지에서 상품을 찾지 못했어요. 상품 상세나 추천 목록 페이지에서 다시 눌러 주세요. 상품 링크를 복사해 핀핏에 붙여 넣어도 돼요.</p>')) + '</div>';
    };
    paint('');
    root.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-x]');
      if (!b) return;
      var x = b.getAttribute('data-x');
      if (x === 'close') host.remove();
      else if (x === 'all') [].slice.call(root.querySelectorAll('input[data-i]')).forEach(function (c) { c.checked = true; });
      else if (x === 'send') {
        var pick = [].slice.call(root.querySelectorAll('input[data-i]:checked')).map(function (c) { return items[+c.getAttribute('data-i')]; });
        if (!pick.length) { b.textContent = '하나 이상 골라 주세요'; return; }
        var m = send(pick.slice(0, 30));
        if (m) paint(m); else host.remove();
      }
    });
  }
  const PF = (G.PF = G.PF || {});
  PF.grabFn = pinfitGrab;
  /* 북마클릿 주소 — base 는 이 핀핏이 열린 주소 */
  /* 들여쓰기만 줄이고(문자열은 + 로 이어 붙여 있어 안전) encodeURI 로 — 북마크 주소 길이를 줄인다. # 은 주소 끝으로 읽히지 않게 따로 바꾼다 */
  PF.bookmarklet = (base, mode) => 'javascript:' + encodeURI(`(${pinfitGrab.toString().replace(/\n\s+/g, '\n')})(${JSON.stringify(base)}${mode ? ',' + JSON.stringify(mode) : ''});void 0`).replace(/#/g, '%23');
})(globalThis);
