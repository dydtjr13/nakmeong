// v294: 👥 친구 · 💬 귓속말 · 🚫 차단 — 계정(저장 코드) 기준으로 서버에 저장하고 서버가 확인해요.
//  · 나를 알아보는 법: X-Owner(기기) + X-Code(저장 코드). 저장 코드가 서버에 있어야 해요.
//  · 남에게 보이는 id(uid)는 저장 코드의 해시 앞 12자리예요 (저장 코드는 절대 내려보내지 않아요).
//  · 실시간 알림: 여기서 서명한 표(fk·fp·px)를 실시간 워커가 확인해요.
import { frSign, FR_UID } from './fr-token.mjs';

const MAX_FRIENDS = 100;
const MAX_OUT = 30;
const MSG_DAYS = 7;
const WSP_MAX = 80;

export const FR_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS fr_users (uid TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, nick TEXT NOT NULL, nk TEXT NOT NULL, lv INTEGER NOT NULL DEFAULT 0, ki INTEGER NOT NULL DEFAULT 0, last_at INTEGER NOT NULL DEFAULT 0)',
  'CREATE INDEX IF NOT EXISTS idx_fr_users_nk ON fr_users(nk)',
  'CREATE TABLE IF NOT EXISTS fr_req (fu TEXT NOT NULL, tu TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (fu, tu))',
  'CREATE INDEX IF NOT EXISTS idx_fr_req_tu ON fr_req(tu)',
  'CREATE TABLE IF NOT EXISTS fr_pair (a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (a, b))',
  'CREATE TABLE IF NOT EXISTS fr_blk (u TEXT NOT NULL, b TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (u, b))',
  'CREATE INDEX IF NOT EXISTS idx_fr_blk_b ON fr_blk(b)',
  'CREATE TABLE IF NOT EXISTS fr_msg (id TEXT PRIMARY KEY, tu TEXT NOT NULL, fu TEXT NOT NULL, fn TEXT NOT NULL, x TEXT NOT NULL, at INTEGER NOT NULL, rd INTEGER NOT NULL DEFAULT 0)',
  'CREATE INDEX IF NOT EXISTS idx_fr_msg_tu ON fr_msg(tu, at)',
  'CREATE TABLE IF NOT EXISTS fr_rl (k TEXT PRIMARY KEY, n INTEGER NOT NULL, t0 INTEGER NOT NULL)',
];

async function uidOf(code) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fc-fr:' + code)));
  return [...h].slice(0, 6).map((b) => b.toString(16).padStart(2, '0')).join('');
}
function nickFromSave(data) {
  try { const o = JSON.parse(data); if (o && typeof o.nick === 'string') return o.nick; } catch { /* 아래 */ }
  const m = /"nick":"((?:[^"\\]|\\.){1,40})"/.exec(String(data || ''));
  if (m) { try { return JSON.parse('"' + m[1] + '"'); } catch { /* ignore */ } }
  return '';
}
/** 짧은 시간 안에 몇 번 했는지 (넘으면 false) */
async function rl(db, k, max, ms) {
  const now = Date.now();
  const row = await db.prepare('SELECT n, t0 FROM fr_rl WHERE k=?').bind(k).first();
  if (!row || now - row.t0 > ms) { await db.prepare('INSERT INTO fr_rl (k,n,t0) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=1, t0=excluded.t0').bind(k, now).run(); return true; }
  if (row.n >= max) return false;
  await db.prepare('UPDATE fr_rl SET n=n+1 WHERE k=?').bind(k).run();
  return true;
}
const pub = (r) => r && { uid: r.uid, nick: r.nick, lv: r.lv | 0, ki: r.ki | 0, last: Number(r.last_at) || 0 };

export async function handleFriends(ctx) {
  const { path, request, env, db, me, origin, json, bad, cleanNick, nickKey, cleanCode, hasProfanity } = ctx;
  if (!path.startsWith('/fr/')) return null;
  if (request.method !== 'POST') return bad('method', 405, origin);
  if (!me) return bad('auth', 401, origin);
  const code = cleanCode(request.headers.get('X-Code'));
  if (!code) return json({ ok: false, error: 'nocode' }, 401, origin);
  const save = await db.prepare('SELECT data FROM saves WHERE code=?').bind(code).first();
  if (!save) return json({ ok: false, error: 'nocode' }, 401, origin);
  let body = {};
  try { const t = await request.text(); if (t.length > 4000) return bad('too large', 413, origin); body = t ? JSON.parse(t) : {}; } catch { return bad('invalid json', 400, origin); }
  if (!body || typeof body !== 'object') body = {};
  const now = Date.now();
  const SECRET = env.ADMIN_PASSWORD || '';
  const uid = await uidOf(code);
  let meRow = await db.prepare('SELECT * FROM fr_users WHERE uid=?').bind(uid).first();
  // /fr/me 는 자주 불려요 — 바뀐 게 없고 10분 안이면 쓰지 않아요 (D1 쓰기 아끼기)
  const stale = (r, nick, lv, ki) => !r || r.nick !== nick || (r.lv | 0) !== lv || (r.ki | 0) !== ki || r.code !== code || now - (Number(r.last_at) || 0) > 10 * 60e3;
  if (!meRow || path === '/fr/me') {
    const nick = cleanNick(nickFromSave(save.data) || (meRow && meRow.nick) || '낚시꾼');
    const lv = Math.max(0, Math.min(999, Math.round(Number(body.lv) || (meRow && meRow.lv) || 0)));
    const ki = Math.max(0, Math.min(999, Math.round(Number(body.ki) || (meRow && meRow.ki) || 0)));
    if (stale(meRow, nick, lv, ki)) {
      await db.prepare('INSERT INTO fr_users (uid,code,nick,nk,lv,ki,last_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET nick=excluded.nick, nk=excluded.nk, lv=excluded.lv, ki=excluded.ki, last_at=excluded.last_at')
        .bind(uid, code, nick, nickKey(nick), lv, ki, now).run();
      meRow = { uid, code, nick, nk: nickKey(nick), lv, ki, last_at: now };
    }
  }
  const myNick = meRow.nick;

  // 상대 찾기: uid 또는 닉네임 (닉네임은 계정·고정 닉네임 표로 정확히 찾아요)
  async function target() {
    const u = String(body.uid || '');
    if (FR_UID.test(u)) return db.prepare('SELECT * FROM fr_users WHERE uid=?').bind(u).first();
    const nick = cleanNick(body.nick || '');
    if (!body.nick || !nick) return null;
    return userByNick(nick);
  }
  async function userByNick(nick) {
    const nk = nickKey(nick);
    if (!nk) return null;
    let codeHit = '';
    const acc = await db.prepare('SELECT code FROM accounts WHERE nk=?').bind(nk).first();
    if (acc && acc.code) codeHit = acc.code;
    if (!codeHit) { const cl = await db.prepare('SELECT code FROM nicks WHERE nk=?').bind(nk).first().catch(() => null); if (cl && cl.code) codeHit = cl.code; }
    if (codeHit) {
      const u2 = await uidOf(codeHit);
      let row = await db.prepare('SELECT * FROM fr_users WHERE uid=?').bind(u2).first();
      if (!row) {
        const sv = await db.prepare('SELECT data FROM saves WHERE code=?').bind(codeHit).first();
        if (!sv) return null;
        const n2 = cleanNick(nickFromSave(sv.data) || nick);
        await db.prepare('INSERT OR IGNORE INTO fr_users (uid,code,nick,nk,lv,ki,last_at) VALUES (?,?,?,?,0,0,0)').bind(u2, codeHit, n2, nickKey(n2)).run();
        row = await db.prepare('SELECT * FROM fr_users WHERE uid=?').bind(u2).first();
      }
      if (row && row.nk === nk) return row;
    }
    // 친구 기능을 한 번이라도 연 사람 중 같은 닉네임 (가장 최근 접속)
    return db.prepare('SELECT * FROM fr_users WHERE nk=? ORDER BY last_at DESC LIMIT 1').bind(nk).first();
  }
  const blockedEither = async (a, b) => !!(await db.prepare('SELECT 1 FROM fr_blk WHERE (u=? AND b=?) OR (u=? AND b=?)').bind(a, b, b, a).first());
  const isFriend = async (a, b) => !!(await db.prepare('SELECT 1 FROM fr_pair WHERE a=? AND b=?').bind(a, b).first());
  const push = async (to, ty, extra) => frSign(SECRET, Object.assign({ k: 'px', to: [to], ty, n: myNick, u: uid, id: 'p' + now.toString(36) + Math.random().toString(36).slice(2, 7), e: now + 90e3 }, extra || {}));

  async function state() {
    const fr = (await db.prepare('SELECT u.* FROM fr_pair p JOIN fr_users u ON u.uid=p.b WHERE p.a=? ORDER BY u.nick LIMIT ?').bind(uid, MAX_FRIENDS).all()).results || [];
    const inq = (await db.prepare('SELECT u.*, r.at AS rat FROM fr_req r JOIN fr_users u ON u.uid=r.fu WHERE r.tu=? ORDER BY r.at DESC LIMIT 50').bind(uid).all()).results || [];
    const outq = (await db.prepare('SELECT u.*, r.at AS rat FROM fr_req r JOIN fr_users u ON u.uid=r.tu WHERE r.fu=? ORDER BY r.at DESC LIMIT 50').bind(uid).all()).results || [];
    const blk = (await db.prepare('SELECT u.uid, u.nick FROM fr_blk k JOIN fr_users u ON u.uid=k.b WHERE k.u=? ORDER BY k.at DESC LIMIT 200').bind(uid).all()).results || [];
    const msgs = (await db.prepare('SELECT id, fu, fn, x, at FROM fr_msg WHERE tu=? AND rd=0 ORDER BY at DESC LIMIT 30').bind(uid).all()).results || [];
    const ids = fr.map((r) => r.uid);
    return {
      ok: true,
      me: { uid, nick: myNick },
      friends: fr.map(pub),
      inq: inq.map((r) => Object.assign(pub(r), { at: r.rat })),
      outq: outq.map((r) => Object.assign(pub(r), { at: r.rat })),
      blocks: blk.map((r) => ({ uid: r.uid, nick: r.nick })),
      msgs: msgs.reverse(),
      fk: await frSign(SECRET, { k: 'fu', u: uid, e: now + 24 * 3600e3 }),
      fp: ids.length ? await frSign(SECRET, { k: 'fp', u: uid, ids, e: now + 10 * 60e3 }) : '',
      lim: { friends: MAX_FRIENDS, wsp: WSP_MAX },
      now,
    };
  }

  if (path === '/fr/me') {
    // 오래된 귓속말 정리 (가끔)
    if (Math.random() < 0.05) await db.prepare('DELETE FROM fr_msg WHERE at<?').bind(now - MSG_DAYS * 864e5).run().catch(() => {});
    return json(await state(), 200, origin);
  }
  if (path === '/fr/find') {
    const q = cleanNick(body.q || '');
    if (!body.q || !q || q === '낚시꾼') return json({ ok: true, list: [] }, 200, origin);
    if (!(await rl(db, 'find:' + uid, 30, 60e3))) return bad('slow', 429, origin);
    const nk = nickKey(q), out = [], seen = new Set([uid]);
    const exact = await userByNick(q);
    if (exact && !seen.has(exact.uid)) { seen.add(exact.uid); out.push(exact); }
    const like = nk.replace(/[%_\\]/g, (c) => '\\' + c) + '%';
    const rows = (await db.prepare("SELECT * FROM fr_users WHERE nk LIKE ? ESCAPE '\\' ORDER BY last_at DESC LIMIT 12").bind(like).all()).results || [];
    for (const r of rows) if (!seen.has(r.uid)) { seen.add(r.uid); out.push(r); }
    const list = [];
    for (const r of out.slice(0, 10)) {
      // 나를 차단한 사람은 검색에 안 보여요
      if (await db.prepare('SELECT 1 FROM fr_blk WHERE u=? AND b=?').bind(r.uid, uid).first()) continue;
      const st = (await isFriend(uid, r.uid)) ? 'friend'
        : (await db.prepare('SELECT 1 FROM fr_req WHERE fu=? AND tu=?').bind(uid, r.uid).first()) ? 'sent'
        : (await db.prepare('SELECT 1 FROM fr_req WHERE fu=? AND tu=?').bind(r.uid, uid).first()) ? 'recv'
        : (await db.prepare('SELECT 1 FROM fr_blk WHERE u=? AND b=?').bind(uid, r.uid).first()) ? 'blocked' : 'none';
      list.push(Object.assign(pub(r), { st }));
    }
    return json({ ok: true, list }, 200, origin);
  }
  if (path === '/fr/rel') {
    const t = await target();
    if (!t) return json({ ok: true, st: 'none', found: false }, 200, origin);
    if (t.uid === uid) return json({ ok: true, st: 'self', found: true, uid }, 200, origin);
    const st = (await isFriend(uid, t.uid)) ? 'friend'
      : (await db.prepare('SELECT 1 FROM fr_blk WHERE u=? AND b=?').bind(uid, t.uid).first()) ? 'blocked'
      : (await db.prepare('SELECT 1 FROM fr_req WHERE fu=? AND tu=?').bind(uid, t.uid).first()) ? 'sent'
      : (await db.prepare('SELECT 1 FROM fr_req WHERE fu=? AND tu=?').bind(t.uid, uid).first()) ? 'recv' : 'none';
    return json({ ok: true, st, found: true, uid: t.uid, nick: t.nick }, 200, origin);
  }
  if (path === '/fr/req') {
    const t = await target();
    if (!t) return json({ ok: false, error: 'notfound' }, 404, origin);
    if (t.uid === uid) return bad('self', 400, origin);
    if (await blockedEither(uid, t.uid)) return json({ ok: false, error: 'blocked' }, 403, origin);
    if (await isFriend(uid, t.uid)) return json({ ok: true, st: 'friend', uid: t.uid }, 200, origin);
    if (!(await rl(db, 'req:' + uid, 20, 3600e3))) return bad('slow', 429, origin);
    const nF = await db.prepare('SELECT COUNT(*) AS n FROM fr_pair WHERE a=?').bind(uid).first();
    if ((nF && nF.n) >= MAX_FRIENDS) return json({ ok: false, error: 'full' }, 409, origin);
    // 상대가 먼저 보냈으면 바로 친구
    if (await db.prepare('SELECT 1 FROM fr_req WHERE fu=? AND tu=?').bind(t.uid, uid).first()) {
      const nT = await db.prepare('SELECT COUNT(*) AS n FROM fr_pair WHERE a=?').bind(t.uid).first();
      if ((nT && nT.n) >= MAX_FRIENDS) return json({ ok: false, error: 'tfull' }, 409, origin);
      await db.batch([
        db.prepare('DELETE FROM fr_req WHERE (fu=? AND tu=?) OR (fu=? AND tu=?)').bind(t.uid, uid, uid, t.uid),
        db.prepare('INSERT OR IGNORE INTO fr_pair (a,b,at) VALUES (?,?,?)').bind(uid, t.uid, now),
        db.prepare('INSERT OR IGNORE INTO fr_pair (a,b,at) VALUES (?,?,?)').bind(t.uid, uid, now),
      ]);
      return json(Object.assign(await state(), { st: 'friend', uid: t.uid, nick: t.nick, px: await push(t.uid, 'acc') }), 200, origin);
    }
    const nO = await db.prepare('SELECT COUNT(*) AS n FROM fr_req WHERE fu=?').bind(uid).first();
    if ((nO && nO.n) >= MAX_OUT) return json({ ok: false, error: 'outfull' }, 409, origin);
    await db.prepare('INSERT OR IGNORE INTO fr_req (fu,tu,at) VALUES (?,?,?)').bind(uid, t.uid, now).run();
    return json(Object.assign(await state(), { st: 'sent', uid: t.uid, nick: t.nick, px: await push(t.uid, 'req') }), 200, origin);
  }
  if (path === '/fr/acc' || path === '/fr/dec') {
    const t = await target();
    if (!t || !(await db.prepare('SELECT 1 FROM fr_req WHERE fu=? AND tu=?').bind(t.uid, uid).first())) return json({ ok: false, error: 'noreq' }, 404, origin);
    if (path === '/fr/dec') {
      await db.prepare('DELETE FROM fr_req WHERE fu=? AND tu=?').bind(t.uid, uid).run();
      return json(Object.assign(await state(), { st: 'none', uid: t.uid }), 200, origin);
    }
    for (const who of [uid, t.uid]) {
      const n = await db.prepare('SELECT COUNT(*) AS n FROM fr_pair WHERE a=?').bind(who).first();
      if ((n && n.n) >= MAX_FRIENDS) return json({ ok: false, error: who === uid ? 'full' : 'tfull' }, 409, origin);
    }
    await db.batch([
      db.prepare('DELETE FROM fr_req WHERE (fu=? AND tu=?) OR (fu=? AND tu=?)').bind(t.uid, uid, uid, t.uid),
      db.prepare('INSERT OR IGNORE INTO fr_pair (a,b,at) VALUES (?,?,?)').bind(uid, t.uid, now),
      db.prepare('INSERT OR IGNORE INTO fr_pair (a,b,at) VALUES (?,?,?)').bind(t.uid, uid, now),
    ]);
    return json(Object.assign(await state(), { st: 'friend', uid: t.uid, nick: t.nick, px: await push(t.uid, 'acc') }), 200, origin);
  }
  if (path === '/fr/cancel') {
    const t = await target();
    if (t) await db.prepare('DELETE FROM fr_req WHERE fu=? AND tu=?').bind(uid, t.uid).run();
    return json(Object.assign(await state(), { st: 'none' }), 200, origin);
  }
  if (path === '/fr/del') {
    const t = await target();
    if (t) await db.prepare('DELETE FROM fr_pair WHERE (a=? AND b=?) OR (a=? AND b=?)').bind(uid, t.uid, t.uid, uid).run();
    return json(Object.assign(await state(), { st: 'none', uid: t && t.uid, px: t ? await push(t.uid, 'del') : '' }), 200, origin);
  }
  if (path === '/fr/block') {
    const t = await target();
    if (!t) return json({ ok: false, error: 'notfound' }, 404, origin);
    if (t.uid === uid) return bad('self', 400, origin);
    await db.batch([
      db.prepare('INSERT OR IGNORE INTO fr_blk (u,b,at) VALUES (?,?,?)').bind(uid, t.uid, now),
      db.prepare('DELETE FROM fr_pair WHERE (a=? AND b=?) OR (a=? AND b=?)').bind(uid, t.uid, t.uid, uid),
      db.prepare('DELETE FROM fr_req WHERE (fu=? AND tu=?) OR (fu=? AND tu=?)').bind(uid, t.uid, t.uid, uid),
      db.prepare('DELETE FROM fr_msg WHERE tu=? AND fu=?').bind(uid, t.uid),
    ]);
    return json(Object.assign(await state(), { st: 'blocked', uid: t.uid, nick: t.nick }), 200, origin);
  }
  if (path === '/fr/unblock') {
    const t = await target();
    if (t) await db.prepare('DELETE FROM fr_blk WHERE u=? AND b=?').bind(uid, t.uid).run();
    return json(Object.assign(await state(), { st: 'none' }), 200, origin);
  }
  if (path === '/fr/wsp') {
    const t = await target();
    if (!t) return json({ ok: false, error: 'notfound' }, 404, origin);
    if (t.uid === uid) return bad('self', 400, origin);
    const x = String(body.x == null ? '' : body.x).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, WSP_MAX);
    if (!x) return bad('empty', 400, origin);
    if (hasProfanity(x)) return json({ ok: false, error: 'prof' }, 400, origin);
    if (await blockedEither(uid, t.uid)) return json({ ok: false, error: 'blocked' }, 403, origin);
    if (!(await rl(db, 'wsp:' + uid, 40, 5 * 60e3))) return json({ ok: false, error: 'slow' }, 429, origin);
    const id = 'w' + now.toString(36) + Math.random().toString(36).slice(2, 7);
    await db.prepare('INSERT INTO fr_msg (id,tu,fu,fn,x,at,rd) VALUES (?,?,?,?,?,?,0)').bind(id, t.uid, uid, myNick, x, now).run();
    const px = await frSign(SECRET, { k: 'px', to: [t.uid], ty: 'wsp', n: myNick, u: uid, x, id, at: now, e: now + 90e3 });
    return json({ ok: true, id, x, at: now, to: { uid: t.uid, nick: t.nick }, px }, 200, origin);
  }
  if (path === '/fr/read') {
    const ids = Array.isArray(body.ids) ? body.ids.filter((s) => /^w[0-9a-z]{6,20}$/.test(String(s))).slice(0, 50) : [];
    if (ids.length) await db.prepare(`UPDATE fr_msg SET rd=1 WHERE tu=? AND id IN (${ids.map(() => '?').join(',')})`).bind(uid, ...ids).run();
    else await db.prepare('UPDATE fr_msg SET rd=1 WHERE tu=?').bind(uid).run();
    return json({ ok: true }, 200, origin);
  }
  return bad('not found', 404, origin);
}
