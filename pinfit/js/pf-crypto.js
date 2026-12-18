/* 핀핏 공유 꾸러미 — 의뢰 한 건마다 열쇠 하나(AES-GCM 256).
   열쇠는 링크의 # 뒤에만 있어 웹 서버로 가지 않는다. 회신 링크에는 열쇠가 없다(내 기기에만 있음).
   꾸러미 글: "p1.<공유 id>.<압축 여부 0|1><b64url(iv 12바이트 + 암호문)>" */
(function (G) {
  const PF = (G.PF = G.PF || {});
  const subtle = G.crypto.subtle;
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  async function pipe(bytes, Stream) {
    const s = new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  const canZip = typeof G.CompressionStream === 'function' && typeof G.DecompressionStream === 'function';

  async function importKey(b64) {
    const raw = PF.b64u.dec(b64);
    if (raw.length !== 32) throw new Error('열쇠 길이가 맞지 않아요');
    return subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }

  PF.crypto = {
    newKey() {
      const a = new Uint8Array(32);
      G.crypto.getRandomValues(a);
      return PF.b64u.enc(a);
    },

    /* kind: 'order' | 'reply' | 'backup' — 다른 종류로 바꿔치기 못 하게 AAD 에 넣는다 */
    async seal(obj, keyB64, shareId, kind) {
      if (!/^[a-z0-9]{6,32}$/.test(shareId)) throw new Error('공유 id 형식');
      const key = await importKey(keyB64);
      let body = enc.encode(JSON.stringify(obj));
      let z = '0';
      if (canZip) { body = await pipe(body, G.CompressionStream); z = '1'; }
      const iv = new Uint8Array(12);
      G.crypto.getRandomValues(iv);
      const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(`pinfit|${kind}|${shareId}`) }, key, body));
      const all = new Uint8Array(12 + ct.length);
      all.set(iv, 0); all.set(ct, 12);
      return `p1.${shareId}.${z}${PF.b64u.enc(all)}`;
    },

    peekId(packet) {
      const m = /^p1\.([a-z0-9]{6,32})\.[01][A-Za-z0-9_-]+$/.exec(String(packet || '').trim());
      return m ? m[1] : null;
    },

    async open(packet, keyB64, kind) {
      const m = /^p1\.([a-z0-9]{6,32})\.([01])([A-Za-z0-9_-]+)$/.exec(String(packet || '').trim());
      if (!m) throw new Error('꾸러미 모양이 아니에요');
      const [, shareId, z, data] = m;
      const all = PF.b64u.dec(data);
      if (all.length < 29) throw new Error('꾸러미가 잘렸어요');
      const key = await importKey(keyB64);
      let body;
      try {
        body = new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: all.subarray(0, 12), additionalData: enc.encode(`pinfit|${kind}|${shareId}`) }, key, all.subarray(12)));
      } catch (e) {
        throw new Error('열쇠가 맞지 않거나 링크가 바뀌었어요');
      }
      if (z === '1') {
        if (!canZip) throw new Error('이 브라우저는 압축 풀기를 못 해요 — 최신 사파리·크롬으로 열어 주세요');
        body = await pipe(body, G.DecompressionStream);
      }
      return { shareId, data: JSON.parse(dec.decode(body)) };
    },

    /* 백업 파일 암호: 내가 정한 말 → 열쇠 (PBKDF2 25만 번) */
    async passKey(pass, saltB64) {
      const salt = saltB64 ? PF.b64u.dec(saltB64) : G.crypto.getRandomValues(new Uint8Array(16));
      const base = await subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
      const bits = new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 250000 }, base, 256));
      return { key: PF.b64u.enc(bits), salt: PF.b64u.enc(salt) };
    },
  };

  /* 링크에서 꾸러미 꺼내기: 전체 주소 · # 뒤 · 꾸러미 글 그대로 다 받는다 */
  PF.parseShare = (text) => {
    const t = String(text || '').trim();
    const h = t.includes('#') ? t.slice(t.indexOf('#') + 1) : t;
    const q = new URLSearchParams(h);
    if (q.get('o')) return { type: 'order', packet: q.get('o'), key: q.get('k') || '' };
    if (q.get('r')) return { type: 'reply', packet: q.get('r') };
    if (/^p1\./.test(h)) return { type: 'unknown', packet: h };
    return null;
  };
})(globalThis);
