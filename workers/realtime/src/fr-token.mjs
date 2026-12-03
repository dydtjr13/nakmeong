// v294: 친구·귓속말 서명 표 — 게시판 API(발급)와 실시간 워커(확인)가 같은 파일을 써요.
// 비밀 값은 두 워커에 이미 있는 ADMIN_PASSWORD 에서 'fr1|' 접두로 갈라 써요 (비밀번호 자체는 어디에도 남지 않아요).
const enc = new TextEncoder();
const b64u = (s) => btoa(String.fromCharCode(...enc.encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => {
  const t = String(s).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(t + '==='.slice((t.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};
async function hmac(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode('fr1|' + secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
  return [...sig].slice(0, 20).map((b) => b.toString(16).padStart(2, '0')).join('');
}
export async function frSign(secret, payload) {
  if (!secret) return '';
  const body = b64u(JSON.stringify(payload));
  return body + '.' + (await hmac(secret, body));
}
/** 맞으면 내용(객체), 아니면 null. kind 가 다르거나 시간이 지났으면 null */
export async function frVerify(secret, tok, kind) {
  if (!secret || typeof tok !== 'string' || tok.length > 4000) return null;
  const i = tok.lastIndexOf('.');
  if (i < 1) return null;
  const body = tok.slice(0, i), sig = tok.slice(i + 1);
  const want = await hmac(secret, body);
  if (want.length !== sig.length) return null;
  let d = 0;
  for (let k = 0; k < want.length; k++) d |= want.charCodeAt(k) ^ sig.charCodeAt(k);
  if (d) return null;
  let p;
  try { p = JSON.parse(unb64u(body)); } catch { return null; }
  if (!p || typeof p !== 'object' || (kind && p.k !== kind) || !(+p.e > Date.now())) return null;
  return p;
}
export const FR_UID = /^[0-9a-f]{12}$/;
