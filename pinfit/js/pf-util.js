/* 핀핏 공용 도우미 — 화면(나 · 수선사)과 시험이 같이 쓴다. 저장·네트워크는 하지 않는다. */
(function (G) {
  const PF = (G.PF = G.PF || {});

  PF.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  PF.uid = (n = 10) => {
    const a = new Uint8Array(n);
    G.crypto.getRandomValues(a);
    return Array.from(a, (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
  };

  PF.now = () => new Date().toISOString();

  /* 숫자 칸: 빈칸·글자는 null, 쉼표 소수점 허용 */
  PF.num = (v) => {
    if (v == null || v === '') return null;
    const n = Number(String(v).replace(',', '.').trim());
    return Number.isFinite(n) ? n : null;
  };
  PF.r1 = (n) => (n == null ? null : Math.round(n * 10) / 10);
  PF.r05 = (n) => (n == null ? null : Math.round(n * 2) / 2);
  PF.fmt = (n) => (n == null ? '—' : String(PF.r1(n)).replace(/\.0$/, ''));
  PF.sign = (n) => (n == null ? '—' : (n > 0 ? '+' : n < 0 ? '−' : '±') + PF.fmt(Math.abs(n)));

  PF.date = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  PF.day = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return isNaN(d) ? '' : `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
  };

  /* 웹 주소: http(s) 만 링크로 쓴다 — javascript: 같은 것은 버린다 */
  PF.safeUrl = (u) => {
    try {
      const x = new URL(String(u || '').trim());
      return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : '';
    } catch (e) {
      return '';
    }
  };
  PF.host = (u) => {
    try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  };

  PF.b64u = {
    enc(bytes) {
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return G.btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },
    dec(str) {
      const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
      const bin = G.atob(s + '==='.slice((s.length + 3) % 4));
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    },
  };

  /* 기기 저장소: 사생활 창·막힌 저장소에서도 앱은 돈다 — 실패는 돌려주고 화면이 알린다 */
  PF.ls = {
    get(k) {
      try { const v = G.localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch (e) { return null; }
    },
    put(k, v) {
      try { G.localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
    },
  };
})(globalThis);

/* QR 그림 — js/vendor/qrcode.js(qrcode-generator, MIT)가 있으면 이 기기에서 바로 그린다(밖으로 보내지 않음). 너무 길면 '' */
(function (G) {
  const PF = (G.PF = G.PF || {});
  PF.qrSvg = function (text, label) {
    if (typeof G.qrcode !== 'function') return '';
    try {
      const q = G.qrcode(0, 'L');
      q.addData(String(text));
      q.make();
      const n = q.getModuleCount();
      let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
      return `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="${PF.esc(label || 'QR 코드')}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
    } catch (e) {
      return '';
    }
  };
})(globalThis);
