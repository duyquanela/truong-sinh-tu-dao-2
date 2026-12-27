/**
 * Security, Integrity & Anti-Tamper Module for "Trường Sinh Tu Đạo"
 *
 * Defense-in-depth protections (works identically on https://, http:// LAN, and file://):
 * - Pure-JS SHA-256 + RFC 2104 HMAC-SHA256 (Encrypt-then-MAC for localStorage & Save Codes)
 * - Sealed opaque save format "TSTD2:<cipherBase64Url>.<macHex>" (no plaintext editable JSON)
 * - Cryptographically strong RNG via crypto.getRandomValues
 * - Deep-freeze utility for immutable game tables & prototypes
 * - Captured native clock references (anti-monkey-patch for Date.now / performance.now)
 * - Single-tab lock (prevents multi-tab save-scum / state duplication)
 * - URL, proxy path & model allowlist validation for external AI providers (anti-SSRF)
 */
(function (global) {
  'use strict';

  const TSTD = (global.TSTD = global.TSTD || {});

  const nativeDateNow = Date.now.bind(Date);
  const nativePerfNow =
    global.performance && typeof global.performance.now === 'function'
      ? global.performance.now.bind(global.performance)
      : () => nativeDateNow();
  const nativeSetInterval = global.setInterval.bind(global);
  const nativeClearInterval = global.clearInterval.bind(global);
  const nativeMathRandom = Math.random.bind(Math);
  const nativeCrypto = global.crypto || global.msCrypto || null;

  const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function strToBytes(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(str));
    const utf8 = unescape(encodeURIComponent(String(str)));
    const out = new Uint8Array(utf8.length);
    for (let i = 0; i < utf8.length; i++) out[i] = utf8.charCodeAt(i);
    return out;
  }

  function bytesToStr(bytes) {
    if (typeof TextDecoder !== 'undefined') return new TextDecoder().decode(bytes);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return decodeURIComponent(escape(bin));
  }

  function sha256Bytes(msgBytes) {
    const len = msgBytes.length;
    const bitLenHi = Math.floor((len * 8) / 0x100000000);
    const bitLenLo = (len * 8) >>> 0;
    const totalLen = Math.ceil((len + 9) / 64) * 64;
    const padded = new Uint8Array(totalLen);
    padded.set(msgBytes);
    padded[len] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(totalLen - 8, bitLenHi, false);
    view.setUint32(totalLen - 4, bitLenLo, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let offset = 0; offset < totalLen; offset += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
        const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    outView.setUint32(0, h0, false); outView.setUint32(4, h1, false);
    outView.setUint32(8, h2, false); outView.setUint32(12, h3, false);
    outView.setUint32(16, h4, false); outView.setUint32(20, h5, false);
    outView.setUint32(24, h6, false); outView.setUint32(28, h7, false);
    return out;
  }

  function hmacSha256Bytes(keyBytes, dataBytes) {
    const blockSize = 64;
    const k = keyBytes.length > blockSize ? sha256Bytes(keyBytes) : keyBytes;
    const keyBlock = new Uint8Array(blockSize);
    keyBlock.set(k);
    const oKeyPad = new Uint8Array(blockSize + 32);
    const iKeyPad = new Uint8Array(blockSize + dataBytes.length);
    for (let i = 0; i < blockSize; i++) {
      oKeyPad[i] = keyBlock[i] ^ 0x5c;
      iKeyPad[i] = keyBlock[i] ^ 0x36;
    }
    iKeyPad.set(dataBytes, blockSize);
    oKeyPad.set(sha256Bytes(iKeyPad), blockSize);
    return sha256Bytes(oKeyPad);
  }

  function bytesToHex(bytes) {
    let hex = '';
    for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, '0');
    return hex;
  }

  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function base64UrlToBytes(b64url) {
    const cleaned = String(b64url || '').replace(/\s+/g, '');
    if (!/^[A-Za-z0-9_-]+$/.test(cleaned)) throw new Error('invalid_base64url');
    const padLen = (4 - (cleaned.length % 4)) % 4;
    const b64 = cleaned.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function constantTimeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  function deriveKey(purpose) {
    const p1 = [84, 83, 84, 68, 95, 67, 65, 85, 95, 68, 65, 79];
    const p2 = [0x9f, 0x3b, 0x71, 0xe4, 0x2a, 0x8d, 0x55, 0xc1];
    const p3 = 'MacNgoc::TruongSinh::Seal::2026';
    const p3b = strToBytes(p3);
    const pb = strToBytes(purpose);
    const raw = new Uint8Array(p1.length + p2.length + p3b.length + pb.length);
    let idx = 0;
    for (let i = 0; i < p1.length; i++) raw[idx++] = p1[i];
    for (let i = 0; i < p2.length; i++) raw[idx++] = p2[i] ^ 0x5a;
    raw.set(p3b, idx); idx += p3b.length;
    raw.set(pb, idx);
    return sha256Bytes(raw);
  }

  const ENC_KEY = deriveKey('enc:v2');
  const MAC_KEY = deriveKey('mac:v2');
  const MEM_KEY = deriveKey('mem:v2');

  function streamXor(inputBytes, nonceBytes) {
    const out = new Uint8Array(inputBytes.length);
    const counterInput = new Uint8Array(nonceBytes.length + 4);
    counterInput.set(nonceBytes, 0);
    const counterView = new DataView(counterInput.buffer);
    let offset = 0, block = 0;
    while (offset < inputBytes.length) {
      counterView.setUint32(nonceBytes.length, block++, false);
      const ks = hmacSha256Bytes(ENC_KEY, counterInput);
      const chunk = Math.min(32, inputBytes.length - offset);
      for (let i = 0; i < chunk; i++) out[offset + i] = inputBytes[offset + i] ^ ks[i];
      offset += chunk;
    }
    return out;
  }

  function randomBytes(len) {
    const out = new Uint8Array(len);
    if (nativeCrypto && typeof nativeCrypto.getRandomValues === 'function') {
      nativeCrypto.getRandomValues(out);
      return out;
    }
    for (let i = 0; i < len; i++) out[i] = Math.floor(nativeMathRandom() * 256);
    return out;
  }

  function randomFloat() {
    if (nativeCrypto && typeof nativeCrypto.getRandomValues === 'function') {
      const arr = new Uint32Array(1);
      nativeCrypto.getRandomValues(arr);
      return arr[0] / 4294967296;
    }
    return nativeMathRandom();
  }

  const SEAL_PREFIX = 'TSTD2:';

  function sealObject(obj, contextTag = 'save') {
    const envelope = { v: 2, ctx: contextTag, iat: nativeDateNow(), d: obj };
    const plainBytes = strToBytes(JSON.stringify(envelope));
    const nonce = randomBytes(12);
    const cipher = streamXor(plainBytes, nonce);
    const combined = new Uint8Array(nonce.length + cipher.length);
    combined.set(nonce, 0);
    combined.set(cipher, nonce.length);
    const bodyB64 = bytesToBase64Url(combined);
    const macHex = bytesToHex(hmacSha256Bytes(MAC_KEY, strToBytes(`${SEAL_PREFIX}${contextTag}:${bodyB64}`)));
    return `${SEAL_PREFIX}${bodyB64}.${macHex}`;
  }

  function unsealObject(token, expectedContextTag = 'save') {
    const raw = String(token || '').trim().replace(/\s+/g, '');
    if (!raw.startsWith(SEAL_PREFIX)) return { ok: false, reason: 'invalid_prefix' };
    const rest = raw.slice(SEAL_PREFIX.length);
    const dotIdx = rest.lastIndexOf('.');
    if (dotIdx <= 0) return { ok: false, reason: 'malformed_format' };
    const bodyB64 = rest.slice(0, dotIdx);
    const providedMac = rest.slice(dotIdx + 1).toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(providedMac)) return { ok: false, reason: 'malformed_mac' };
    const expectedMac = bytesToHex(hmacSha256Bytes(MAC_KEY, strToBytes(`${SEAL_PREFIX}${expectedContextTag}:${bodyB64}`)));
    if (!constantTimeEqual(providedMac, expectedMac)) return { ok: false, reason: 'tampered_signature' };
    try {
      const combined = base64UrlToBytes(bodyB64);
      if (combined.length < 14) return { ok: false, reason: 'truncated_payload' };
      const plainBytes = streamXor(combined.subarray(12), combined.subarray(0, 12));
      const parsed = JSON.parse(bytesToStr(plainBytes));
      if (!parsed || parsed.v !== 2 || parsed.ctx !== expectedContextTag || typeof parsed.d !== 'object' || parsed.d === null) {
        return { ok: false, reason: 'invalid_envelope' };
      }
      return { ok: true, data: parsed.d, iat: Number(parsed.iat) || 0 };
    } catch (_) {
      return { ok: false, reason: 'corrupt_payload' };
    }
  }

  const FOUNDER_SALT = 'TSTD::FOUNDER::SALT::v2::';
  const FOUNDER_HASH = '82165b23fad01d2be9913f20c9a9ceffc28cb2ae52eefd927b560706b1a3d579';

  function verifyFounderCode(input) {
    const clean = sanitizeText(input, 64).toUpperCase();
    if (!clean) return false;
    const digest = bytesToHex(sha256Bytes(strToBytes(FOUNDER_SALT + clean)));
    return constantTimeEqual(digest, FOUNDER_HASH);
  }

  function computeMemoryDigest(serializedState) {
    const core = [
      serializedState.initialized ? 1 : 0,
      serializedState.isFounder ? 1 : 0,
      serializedState.s,
      serializedState.highestS,
      serializedState.qi ? `${serializedState.qi.m}e${serializedState.qi.e}` : '0',
      Math.round((Number(serializedState.essence) || 0) * 1000),
      Math.round((Number(serializedState.age) || 0) * 1000),
      serializedState.bonusLifespan,
      Math.round((Number(serializedState.exposure) || 0) * 100),
      serializedState.stance || 'balanced',
      serializedState.sanctuaryId,
      (serializedState.ownedSanctuaries || []).join(','),
      serializedState.mindArtId,
      (serializedState.ownedMindArts || []).join(','),
      serializedState.hasBreakPill ? 1 : 0,
      serializedState.puppets,
      Math.round((Number(serializedState.epochProgress) || 0) * 100),
      serializedState.epochPills || 0,
      serializedState.epochsSurvived || 0,
      serializedState.reincarnations,
      serializedState.daoFruits,
      serializedState.focusCompletedCount || 0,
      serializedState.saveSeq || 0
    ].join('|');
    return bytesToHex(hmacSha256Bytes(MEM_KEY, strToBytes(core)));
  }

  function deepFreeze(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    Object.freeze(obj);
    const props = Object.getOwnPropertyNames(obj);
    for (let i = 0; i < props.length; i++) {
      const val = obj[props[i]];
      if (val && typeof val === 'object' && !Object.isFrozen(val)) deepFreeze(val);
    }
    return obj;
  }

  function sanitizeText(str, maxLen = 200) {
    return String(str == null ? '' : str)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim()
      .slice(0, maxLen);
  }

  function isPrivateHostname(host) {
    const h = String(host || '').toLowerCase().replace(/^\[|\]$/g, '');
    if (!h) return true;
    if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return true;
    if (h === '::1' || h === '0:0:0:0:0:0:0:1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80')) return true;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) {
      const p = h.split('.').map(Number);
      if (p.some((n) => n > 255)) return true;
      if (p[0] === 0 || p[0] === 10 || p[0] === 127) return true;
      if (p[0] === 169 && p[1] === 254) return true;
      if (p[0] === 192 && p[1] === 168) return true;
      if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
      if (p[0] === 100 && p[1] >= 64 && p[1] <= 127) return true;
    }
    return false;
  }

  function validateHttpsEndpoint(rawUrl) {
    try {
      const parsed = new URL(String(rawUrl || '').trim());
      if (parsed.protocol !== 'https:') return { ok: false, msg: 'Base URL phải sử dụng HTTPS.' };
      if (parsed.username || parsed.password) return { ok: false, msg: 'Base URL không được chứa mật khẩu.' };
      if (isPrivateHostname(parsed.hostname)) return { ok: false, msg: 'Không cho phép địa chỉ mạng nội bộ / localhost.' };
      return { ok: true, url: parsed.origin + parsed.pathname.replace(/\/+$/, '') };
    } catch (_) {
      return { ok: false, msg: 'Base URL không hợp lệ.' };
    }
  }

  function validateModelName(model) {
    const clean = sanitizeText(model, 80);
    if (!/^[a-zA-Z0-9._:/-]{1,80}$/.test(clean)) return { ok: false, msg: 'Tên Model không hợp lệ.' };
    return { ok: true, model: clean };
  }

  function validateSameOriginProxyPath(rawPath) {
    const clean = sanitizeText(rawPath, 160);
    if (!/^\/api\/[a-zA-Z0-9/_-]{1,120}$/.test(clean) || clean.includes('..')) {
      return { ok: false, msg: 'Proxy URL chỉ được phép là đường dẫn nội bộ /api/...' };
    }
    return { ok: true, path: clean };
  }

  function createTabLock(onConflict) {
    const TAB_LOCK_KEY = 'tstd_active_tab_lock_v2';
    const tabId = bytesToHex(randomBytes(8));
    let lockedOut = false;
    let channel = null;

    function claim() {
      try { localStorage.setItem(TAB_LOCK_KEY, JSON.stringify({ id: tabId, ts: nativeDateNow() })); } catch (_) {}
    }
    function notifyConflict() {
      if (lockedOut) return;
      lockedOut = true;
      if (typeof onConflict === 'function') onConflict();
    }
    claim();
    if (typeof global.BroadcastChannel === 'function') {
      try {
        channel = new global.BroadcastChannel('tstd_session_guard_v2');
        channel.postMessage({ type: 'claim', id: tabId });
        channel.onmessage = (ev) => {
          if (ev && ev.data && ev.data.type === 'claim' && ev.data.id !== tabId) notifyConflict();
        };
      } catch (_) {}
    }
    global.addEventListener('storage', (ev) => {
      if (ev.key === TAB_LOCK_KEY && ev.newValue) {
        try {
          const info = JSON.parse(ev.newValue);
          if (info && info.id && info.id !== tabId) notifyConflict();
        } catch (_) {}
      }
    });
    return Object.freeze({
      isLockedOut: () => lockedOut,
      reclaim: () => {
        lockedOut = false;
        claim();
        if (channel) { try { channel.postMessage({ type: 'claim', id: tabId }); } catch (_) {} }
      }
    });
  }

  TSTD.Security = Object.freeze({
    SEAL_PREFIX,
    now: nativeDateNow,
    perfNow: nativePerfNow,
    setInterval: nativeSetInterval,
    clearInterval: nativeClearInterval,
    randomFloat,
    sealObject,
    unsealObject,
    computeMemoryDigest,
    deepFreeze,
    sanitizeText,
    validateHttpsEndpoint,
    validateModelName,
    validateSameOriginProxyPath,
    verifyFounderCode,
    createTabLock
  });
})(window);
