// 구글 로그인이 준 ID 토큰을 확인한다. 서명, 받는 곳(aud), 발급자, 만료, 메일 확인 여부를 모두 본다.
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));
const text = b => new TextDecoder().decode(b);

let cache = null, cacheAt = 0;
export async function googleKeys() {
  const t = Date.now();
  if (cache && t - cacheAt < 3600e3) return cache;
  const r = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!r.ok) throw new Error('구글 공개 키를 받지 못함');
  cache = (await r.json()).keys; cacheAt = t;
  return cache;
}

export async function verifyGoogle(idToken, clientId, keys, nowSec = Math.floor(Date.now() / 1000)) {
  try {
    const [h, p, s] = String(idToken).split('.');
    if (!h || !p || !s || !clientId) return null;
    const head = JSON.parse(text(b64u(h))), pay = JSON.parse(text(b64u(p)));
    if (head.alg !== 'RS256') return null;
    const jwk = keys.find(k => k.kid === head.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(s), new TextEncoder().encode(h + '.' + p));
    if (!ok) return null;
    if (pay.aud !== clientId) return null;
    if (pay.iss !== 'accounts.google.com' && pay.iss !== 'https://accounts.google.com') return null;
    if (!(pay.exp > nowSec)) return null;
    if (pay.email_verified !== true && pay.email_verified !== 'true') return null;
    return pay;
  } catch (e) { return null; }
}
