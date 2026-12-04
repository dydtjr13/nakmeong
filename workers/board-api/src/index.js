import { hasProfanity } from "./profanity.js";
import { handleFriends, FR_SCHEMA } from "./friends.mjs";
import { buyOnce, parseEcon, applyUnionIntoSave, writeEconIntoSave, validReqId, reapplyRecentBuys, unionVehz } from "./veh-buy.mjs";

const ALLOWED = new Set([
  'https://fishcozy.com',
  'https://www.fishcozy.com',
  'https://dydtjr13.github.io',
  // v50: HTTPS 인증서 발급 전에는 게임이 http 로 열린다
  'http://fishcozy.com',
  'http://www.fishcozy.com',
  'http://dydtjr13.github.io',
  // v87: Cloudflare 로 옮긴 사이트 (확인용 주소)
  'https://fishcozy-site.mi1ku.workers.dev',
  // v176: 가이드 홈페이지 (게시판 읽기)
  'https://guide.fishcozy.com',
  'https://fishcozy-guide.mi1ku.workers.dev',
  'http://localhost:8787',
  'http://127.0.0.1:8787',
  'http://localhost:5500',
  'null', // file:// iframe edge
]);

function corsHeaders(origin) {
  const o = origin && (ALLOWED.has(origin) || /^https:\/\/([a-z0-9-]+\.)?dydtjr13\.github\.io$/i.test(origin) || /^http:\/\/localhost(:\d+)?$/i.test(origin))
    ? origin
    : 'https://fishcozy.com';
  return {
    'Access-Control-Allow-Origin': o,
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,X-Admin-Key,X-Admin-Token,X-Owner,X-Code',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(origin) },
  });
}

function bad(msg, status, origin) {
  return json({ ok: false, error: msg }, status || 400, origin);
}

function id(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// v188: 소원 맵 — 모르는 값은 예전처럼 운하로
function wishMap(m) {
  return m === 'lake' || m === 'moon' ? m : 'canal';
}
function cleanNick(n) {
  return String(n || '낚시꾼').replace(/[\u0000-\u001f<>"'`&\\]/g, '').trim().slice(0, 10) || '낚시꾼';
}
// v52: 운영자 전용 — 게시판 카테고리와 닉네임
const STAFF_CATS = new Set(['공지', '업데이트']);
const catKey = (s) => String(s || '').replace(/[^\uac00-\ud7a3]/g, '');
const reservedNick = (n) => { const s = String(n || '').toLowerCase(); return s.includes('관리자') || s.includes('운영자') || s.includes('gm'); };
async function tokenOk(token, secret) {
  if (!token || !secret) return false;
  const [exp, sig] = String(token).split('.');
  if (!exp || !sig || !(+exp > Date.now())) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const want = [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('board:' + exp)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (want.length !== sig.length) return false;
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return d === 0;
}

function safeEq(a, b) {
  a = String(a); b = String(b); let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i % (a.length || 1)) || 0) ^ (b.charCodeAt(i % (b.length || 1)) || 0);
  return d === 0;
}

function cleanText(s, max) {
  return String(s || '').replace(/\0/g, '').trim().slice(0, max);
}

async function isAdmin(req, env) {
  const key = env.ADMIN_KEY;
  // v261: 비교 시간이 글자 수에 따라 달라지지 않게
  if (key && safeEq(req.headers.get('X-Admin-Key') || '', key)) return true;
  return tokenOk(req.headers.get('X-Admin-Token'), env.ADMIN_PASSWORD);
}


// ── v54: 스키마 보강(처음 요청 때 1번) ──
let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  const tries = [
    'ALTER TABLE posts ADD COLUMN owner TEXT',
    'ALTER TABLE posts ADD COLUMN reports INTEGER DEFAULT 0',
    'ALTER TABLE posts ADD COLUMN hidden INTEGER DEFAULT 0',
    'ALTER TABLE comments ADD COLUMN owner TEXT',
    'CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, post_id TEXT NOT NULL, reporter TEXT NOT NULL, reason TEXT, created_at INTEGER NOT NULL)',
    'CREATE UNIQUE INDEX IF NOT EXISTS idx_reports_once ON reports(post_id, reporter)',
    'CREATE TABLE IF NOT EXISTS saves (code TEXT PRIMARY KEY, owner TEXT NOT NULL, data TEXT NOT NULL, size INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)',
    'CREATE INDEX IF NOT EXISTS idx_saves_owner ON saves(owner)',
    'CREATE TABLE IF NOT EXISTS ranks (wk TEXT NOT NULL, k TEXT NOT NULL, owner TEXT NOT NULL, nick TEXT NOT NULL, srv INTEGER NOT NULL DEFAULT 0, cm REAL NOT NULL, g INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (wk, k, owner))',
    'CREATE INDEX IF NOT EXISTS idx_ranks_k ON ranks(wk, k, cm DESC)',
    'CREATE INDEX IF NOT EXISTS idx_ranks_srv ON ranks(wk, srv)',
    // v80: 게시글 사진 1장 (게임 스크린샷 · 자랑 게시판)
    'ALTER TABLE posts ADD COLUMN img TEXT',
    // v111: 창작 마당 — 블럭으로 만든 탈것·캐릭터·펫 데이터
    'ALTER TABLE posts ADD COLUMN blk TEXT',
    'CREATE TABLE IF NOT EXISTS imgs (id TEXT PRIMARY KEY, post_id TEXT, owner TEXT, mime TEXT NOT NULL, data TEXT NOT NULL, size INTEGER NOT NULL, created_at INTEGER NOT NULL)',
    'CREATE INDEX IF NOT EXISTS idx_imgs_owner ON imgs(owner, created_at)',
    'CREATE TABLE IF NOT EXISTS accounts (nk TEXT PRIMARY KEY, nick TEXT NOT NULL, salt TEXT NOT NULL, ph TEXT NOT NULL, code TEXT NOT NULL, fails INTEGER NOT NULL DEFAULT 0, lock_until INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)',
    // v155: 관리자 아이템 복구 — 저장 기록(6시간마다 1개 · 8일) · 판매/분해 기록(90일)
    'CREATE TABLE IF NOT EXISTS save_hist (code TEXT NOT NULL, slot TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (code, slot))',
    'CREATE TABLE IF NOT EXISTS ilog (id TEXT PRIMARY KEY, owner TEXT NOT NULL, nk TEXT NOT NULL, nick TEXT NOT NULL, t INTEGER NOT NULL, row TEXT NOT NULL)',
    'CREATE INDEX IF NOT EXISTS idx_ilog_nk ON ilog(nk, t DESC)',
    // v165: 구글·카카오 로그인(아이디는 해시만) · QR 기기 연결(10분 일회용)
    'CREATE TABLE IF NOT EXISTS social (sid TEXT PRIMARY KEY, prov TEXT NOT NULL, code TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)',
    'CREATE INDEX IF NOT EXISTS idx_social_code ON social(code)',
    'CREATE TABLE IF NOT EXISTS qlink (tok TEXT PRIMARY KEY, code TEXT NOT NULL, exp INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0)',
    // v167: 🏮 소원 연등 — 바닷가 마을 하늘에 띄우는 닉네임 + 소원 (2일 동안 보여요)
    'CREATE TABLE IF NOT EXISTS wishes (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, nick TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, hid INTEGER NOT NULL DEFAULT 0)',
    'CREATE INDEX IF NOT EXISTS idx_wishes_at ON wishes(at DESC)',
    // v182: ⛵ 호숫가 소원 돛단배 — 같은 표에 맵(m)만 달라요 (예전 줄은 운하)
    "ALTER TABLE wishes ADD COLUMN m TEXT NOT NULL DEFAULT 'canal'",
    // v172: 게스트 닉네임 번호 (나1, 나2 …) — 한 줄짜리 카운터
    'CREATE TABLE IF NOT EXISTS guestseq (id INTEGER PRIMARY KEY, n INTEGER NOT NULL)',
    // v235: 🔒 닉네임 고정 — 처음 정한 닉네임을 기기(owner 해시)·저장 코드와 묶어 둬요 (다른 사람이 같은 닉네임으로 시작하지 못하게)
    // v235: 마지막으로 저장한 기기(owner 해시) — 다른 기기가 그 뒤에 저장했으면 옛 창이 덮어쓰지 못하게
    'ALTER TABLE saves ADD COLUMN wr TEXT',
    // v261: 비밀번호 맞추기 막기 — 잠금이 반복되면 점점 길게(locks) · 같은 인터넷 주소에서 틀린 횟수(rl)
    'ALTER TABLE accounts ADD COLUMN locks INTEGER DEFAULT 0',
    'CREATE TABLE IF NOT EXISTS rl (k TEXT PRIMARY KEY, n INTEGER NOT NULL, t0 INTEGER NOT NULL)',
    // v261: 저장 한 번에 진주·골드·경험치가 크게 뛰면 기록 (조작 의심 확인용 · 관리자 지급도 같이 기록돼요)
    'CREATE TABLE IF NOT EXISTS flags (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, nick TEXT NOT NULL, k TEXT NOT NULL, a REAL NOT NULL, b REAL NOT NULL, at INTEGER NOT NULL)',
    'CREATE INDEX IF NOT EXISTS idx_flags_code ON flags(code, at)',
    "CREATE TABLE IF NOT EXISTS nicks (nk TEXT PRIMARY KEY, nick TEXT NOT NULL, code TEXT NOT NULL DEFAULT '', owner TEXT NOT NULL, at INTEGER NOT NULL)",
    // v276: 탈것 구매 장부(서버가 믿는 잔액·보유) · 같은 요청 번호는 한 번만 차감
    'CREATE TABLE IF NOT EXISTS veh_econ (code TEXT PRIMARY KEY, pearls INTEGER NOT NULL, coins INTEGER NOT NULL, vehz TEXT NOT NULL, ver INTEGER NOT NULL, updated_at INTEGER NOT NULL)',
    "CREATE TABLE IF NOT EXISTS veh_buys (code TEXT NOT NULL, req_id TEXT NOT NULL, k TEXT NOT NULL, c TEXT NOT NULL DEFAULT '', pay TEXT NOT NULL, price INTEGER NOT NULL, res TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (code, req_id))",
    'CREATE INDEX IF NOT EXISTS idx_veh_buys_code ON veh_buys(code, at)',
    // v297: 📈 방문 통계 — 하루·기기마다 한 줄 (몇 명 · 어디서 · 어떤 검색어로). 기기 번호는 무작위라 누군지 알 수 없어요
    "CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, vid TEXT NOT NULL, at INTEGER NOT NULL, last INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 1, src TEXT NOT NULL DEFAULT '', kw TEXT NOT NULL DEFAULT '', ref TEXT NOT NULL DEFAULT '', cc TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT '', pg TEXT NOT NULL DEFAULT '', mob INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, vid))",
    'CREATE INDEX IF NOT EXISTS idx_visits_day ON visits(day, at DESC)',
  ];
  // v294: 친구·귓속말·차단
  tries.push(...FR_SCHEMA);
  for (const sql of tries) { try { await db.prepare(sql).run(); } catch (e) { /* 이미 있음 */ } }
  schemaReady = true;
}

// 글쓴이 확인: 브라우저 고유 id(X-Owner)의 해시만 저장 (원래 값은 서버에도 남기지 않음)
async function ownerOf(req) {
  const raw = String(req.headers.get('X-Owner') || '').replace(/[^\w-]/g, '').slice(0, 64);
  if (raw.length < 8) return '';
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fc-owner:' + raw)));
  return [...h].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}
// v55: 어종별 주간 최대 크기 랭킹 (실제 유저만). 주는 월요일 0시(한국시간) 기준
const KST = 9 * 3600e3;
function wkStart(t) { const d = new Date(t + KST), day = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day) - KST; }
const wkId = (t) => new Date(wkStart(t) + KST).toISOString().slice(0, 10);
const RANK_ITEM = (x) => {
  const k = String(x && x.k || ''), cm = Math.round(Number(x && x.cm) * 10) / 10, g = Number(x && x.g) | 0;
  if (!/^[a-z0-9_]{1,24}$/.test(k) || !(cm > 0 && cm <= 3000) || g < 0 || g > 9) return null;
  return { k, cm, g };
};
// v165: 구글·카카오 로그인 — 공개 키(구글 클라이언트 ID · 카카오 REST API 키)는 로그인 화면 주소에도 보이는 값이라 코드에 둬요
const AUTH = { google: '1039496411057-0qkrtdd0qq48ej9idg3kdelhsvobuqua.apps.googleusercontent.com', kakao: 'cfac3ce1979cba2c5ce3d2a8118b7d60', naver: 'hXnhwedFOB4_A27rt438', kakaoRedirect: ['https://fishcozy.com/kakao.html', 'https://www.fishcozy.com/kakao.html'], naverRedirect: ['https://fishcozy.com/naver.html', 'https://www.fishcozy.com/naver.html'] };
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
let gKeys = null, gKeysAt = 0;
async function googleSub(tok, env) {
  const cid = (env && env.GOOGLE_CID) || AUTH.google; if (!cid) throw new Error('off');
  const [h, p, sg] = String(tok || '').split('.'); if (!sg) throw new Error('bad');
  const hd = JSON.parse(new TextDecoder().decode(b64u(h))), pl = JSON.parse(new TextDecoder().decode(b64u(p)));
  if (hd.alg !== 'RS256') throw new Error('bad');
  if (!gKeys || Date.now() - gKeysAt > 3600e3) { gKeys = (await (await fetch('https://www.googleapis.com/oauth2/v3/certs')).json()).keys || []; gKeysAt = Date.now(); }
  const jwk = gKeys.find((k) => k.kid === hd.kid); if (!jwk) { gKeys = null; throw new Error('bad'); }
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(sg), new TextEncoder().encode(h + '.' + p));
  if (!ok || pl.aud !== cid || !['accounts.google.com', 'https://accounts.google.com'].includes(pl.iss) || !(pl.exp * 1000 > Date.now())) throw new Error('bad');
  return String(pl.sub);
}
async function kakaoSub(code, redirect, env) {
  const key = (env && env.KAKAO_KEY) || AUTH.kakao; if (!key) throw new Error('off');
  if (!AUTH.kakaoRedirect.includes(redirect)) throw new Error('bad');
  const tr = await fetch('https://kauth.kakao.com/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' }, body: new URLSearchParams({ grant_type: 'authorization_code', client_id: key, redirect_uri: redirect, code: String(code || ''), ...(env && env.KAKAO_SECRET ? { client_secret: env.KAKAO_SECRET } : {}) }) });
  const tj = await tr.json().catch(() => ({})); if (!tr.ok || !tj.access_token) throw new Error('bad');
  const ur = await fetch('https://kapi.kakao.com/v2/user/me', { headers: { Authorization: 'Bearer ' + tj.access_token } });
  const uj = await ur.json().catch(() => ({})); if (!ur.ok || !uj.id) throw new Error('bad');
  return String(uj.id);
}
// v166: 네이버 — 토큰 교환에 Client Secret 이 필요해서 워커 시크릿 NAVER_SECRET(GitHub 보안 비밀)에서만 읽어요
async function naverSub(code, state, redirect, env) {
  const id = (env && env.NAVER_ID) || AUTH.naver, sec = env && env.NAVER_SECRET; if (!id || !sec) throw new Error('off');
  if (!AUTH.naverRedirect.includes(redirect)) throw new Error('bad');
  const tr = await fetch('https://nid.naver.com/oauth2.0/token?' + new URLSearchParams({ grant_type: 'authorization_code', client_id: id, client_secret: sec, code: String(code || ''), state: String(state || '') }));
  const tj = await tr.json().catch(() => ({})); if (!tr.ok || !tj.access_token) throw new Error('bad');
  const ur = await fetch('https://openapi.naver.com/v1/nid/me', { headers: { Authorization: 'Bearer ' + tj.access_token } });
  const uj = await ur.json().catch(() => ({})); if (!ur.ok || !uj.response || !uj.response.id) throw new Error('bad');
  return String(uj.response.id);
}
async function socialId(body, env) {
  const prov = body && ['g', 'k', 'n'].includes(body.prov) ? body.prov : '';
  if (!prov) throw new Error('bad');
  const sub = prov === 'g' ? await googleSub(body.cred, env) : prov === 'n' ? await naverSub(body.cred, body.state, String(body.redirect || ''), env) : await kakaoSub(body.cred, String(body.redirect || ''), env);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fc-soc:' + prov + ':' + sub)));
  return { prov, sid: prov + ':' + [...h].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('') };
}
const QR_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const cleanTok = (t) => { const s = String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); return s.length === 8 ? s.slice(0, 4) + '-' + s.slice(4) : ''; };
// v56: 닉네임 + 비밀번호(숫자 4~6자리) 계정 — 비밀번호는 PBKDF2 해시로만 저장
const nickKey = (n) => cleanNick(n).toLowerCase().replace(/\s+/g, '');
async function pinHash(pin, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode('fc-pin:' + pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 20000 }, base, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const pinOk = (p) => /^\d{4,6}$/.test(String(p || ''));
const REPORT_HIDE = 3; // 서로 다른 3명이 신고하면 관리자가 볼 때까지 숨김

const CRAFT = (c) => /^창작/.test(String(c || ''));
const CRAFT_CATS = new Set(['창작·탈것', '창작·캐릭터', '창작·펫', '창작·보관']);
// v113: 창작·보관 = 유저가 관리자에게 보낸 작품 (관리자와 보낸 사람만 봐요)
const SUBCAT = '창작·보관';
const BLK_MAX = 60000;
function shapePost(p, me, admin, full) {
  return { id: p.id, cat: p.cat, ...(p.blk ? { blk: full ? p.blk : 1 } : {}), title: p.title, body: p.body, nick: p.nick, created_at: p.created_at, updated_at: p.updated_at,
    comment_count: p.comment_count || 0, img: p.img ? '/img/' + p.img : '', mine: !!(me && p.owner && p.owner === me), edited: p.updated_at > p.created_at + 1000,
    ...(admin ? { reports: p.reports || 0, hidden: !!p.hidden } : {}) };
}
async function listPosts(db, url, me, admin) {
  const limit = Math.min(100, Math.max(1, +(url.searchParams.get('limit') || 50)));
  const offset = Math.max(0, +(url.searchParams.get('offset') || 0));
  // v111: 창작 마당 글은 ?cat=창작·탈것 처럼 따로 불러요 (일반 게시판 목록에는 안 나와요)
  const cat = String(url.searchParams.get('cat') || '');
  const where = [admin ? '1=1' : 'COALESCE(p.hidden,0)=0', CRAFT(cat) ? 'p.cat=?' : "p.cat NOT LIKE '창작%'"];
  const binds = CRAFT(cat) ? [cat] : [];
  if (cat === SUBCAT && !admin) { if (!me) return []; where.push('p.owner=?'); binds.push(me); }
  const sel = `SELECT p.id,p.cat,p.title,p.body,p.nick,p.created_at,p.updated_at,p.owner,p.img,p.reports,p.hidden,(CASE WHEN p.blk IS NULL THEN NULL ELSE 1 END) AS blk, (SELECT COUNT(*) FROM comments c WHERE c.post_id=p.id) AS comment_count
     FROM posts p WHERE ${where.join(' AND ')} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`;
  const st = db.prepare(sel);
  const rows = await st.bind(...binds, limit, offset).all();
  return (rows.results || []).map((p) => shapePost(p, me, admin));
}
function profane(...parts) { return parts.some((t) => hasProfanity(t)); }

// ── 짧은 저장 코드: 헷갈리는 글자(0 O 1 I L) 제외 12자 = XXXX-XXXX-XXXX ──
const CODE_ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
function newCode() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  const s = [...b].map((x) => CODE_ABC[x % CODE_ABC.length]).join('');
  return s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8, 12);
}
const cleanCode = (c) => { const s = String(c || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); return s.length === 12 ? s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8) : ''; };
const SAVE_MAX = 400 * 1024;
// v155: 6시간마다 저장 1개씩 남겨요 (버그로 사라진 아이템을 예전 저장과 비교해 찾기)
const slotOf = (t) => { const d = new Date(t + KST); return d.toISOString().slice(0, 10) + '-' + Math.floor(d.getUTCHours() / 6); };
async function snapSave(db, code, data, now) {
  try {
    const slot = slotOf(now);
    const hit = await db.prepare('SELECT at FROM save_hist WHERE code=? AND slot=?').bind(code, slot).first();
    if (hit) return;
    await db.batch([
      db.prepare('INSERT OR IGNORE INTO save_hist (code,slot,data,at) VALUES (?,?,?,?)').bind(code, slot, data, now),
      db.prepare('DELETE FROM save_hist WHERE code=? AND at<?').bind(code, now - 8 * 864e5),
    ]);
  } catch (e) { /* 기록 실패는 저장에 영향 없음 */ }
}
async function findUserCodes(db, nick) {
  const nk = nickKey(nick), out = [], seen = new Set();
  const acc = nk ? await db.prepare('SELECT nick, code FROM accounts WHERE nk=?').bind(nk).first() : null;
  if (acc) { out.push({ code: acc.code, acct: acc.nick }); seen.add(acc.code); }
  // v261: 고정 닉네임(nicks)에 묶인 저장 코드도 찾아요
  const cl = nk ? await db.prepare('SELECT code FROM nicks WHERE nk=?').bind(nk).first().catch(() => null) : null;
  if (cl && cl.code && !seen.has(cl.code)) { seen.add(cl.code); out.push({ code: cl.code, acct: '' }); }
  const like = '%"nick":' + JSON.stringify(cleanNick(nick)) + '%';
  const rows = (await db.prepare('SELECT code FROM saves WHERE data LIKE ? ORDER BY updated_at DESC LIMIT 8').bind(like).all()).results || [];
  for (const r of rows) if (!seen.has(r.code)) { seen.add(r.code); out.push({ code: r.code, acct: '' }); }
  return out;
}
// v261: 저장 한 번에 크게 뛴 값 기록 (진주 +30 · 골드 +500만 · 경험치 +300만 넘게)
const JUMP = { pearls: 30, coins: 5e6, xp: 3e6 };
async function flagJump(db, code, before, after, now) {
  try {
    if (!before || !after) return;
    const num = (t, k) => { const m = new RegExp('"' + k + '":(-?\\d+(?:\\.\\d+)?)').exec(t); return m ? +m[1] : 0; };
    const nk = /"nick":"((?:[^"\\]|\\.){0,40})"/.exec(after); const nick = nk ? nk[1].slice(0, 20) : '';
    const st = [];
    for (const k in JUMP) { const a = num(before, k), b = num(after, k); if (b - a > JUMP[k]) st.push(db.prepare('INSERT INTO flags (code,nick,k,a,b,at) VALUES (?,?,?,?,?,?)').bind(code, nick, k, a, b, now)); }
    if (st.length) { if (Math.random() < 0.05) st.push(db.prepare('DELETE FROM flags WHERE at<?').bind(now - 60 * 864e5)); await db.batch(st); }
  } catch { /* 기록 실패는 저장에 영향 없어요 */ }
}
const IMG_MAX = 620 * 1024; // base64 글자 수 (실제 약 460KB)

// v276: 구매 시각이 저장본보다 늦으면 빠진 탈것만 다시 넣어요. 진주·골드는 바꾸지 않아요.
async function mergeEconIntoData(db, code, data) {
  try {
    const rows = (await db.prepare('SELECT k, c, pay, at FROM veh_buys WHERE code=?').bind(code).all()).results || [];
    if (!rows.length) return data;
    return reapplyRecentBuys(data, rows) || data;
  } catch { return data; }
}
function buyResBody(r, extra) {
  const e = r.econ;
  return Object.assign({
    ok: true,
    k: r.k,
    c: r.col,
    pay: r.pay,
    price: r.price,
    pearls: e.pearls,
    coins: e.coins,
    vehz: e.vehz,
    vehOn: e.vehOn,
    ver: e.ver,
  }, extra || {});
}


// v297: 📈 방문 통계 — 들어온 곳(검색엔진·사이트)과 검색어를 주소에서 꺼내요
// 구글·빙은 검색어를 넘겨주지 않아서(보안 정책) "검색어 비공개"로 남아요 → 구글 서치 콘솔에서 확인
const VSRC = [
  [/(^|\.)naver\.com$/, 'naver', ['query', 'oquery']],
  [/(^|\.)daum\.net$/, 'daum', ['q']],
  [/(^|\.)google\.[a-z.]+$/, 'google', ['q']],
  [/(^|\.)bing\.com$/, 'bing', ['q']],
  [/(^|\.)zum\.com$/, 'zum', ['query']],
  [/(^|\.)yahoo\.[a-z.]+$/, 'yahoo', ['p', 'q']],
  [/(^|\.)duckduckgo\.com$/, 'duckduckgo', ['q']],
  [/(^|\.)yandex\.[a-z.]+$/, 'yandex', ['text']],
  [/(^|\.)baidu\.com$/, 'baidu', ['wd', 'word']],
  [/(^|\.)ecosia\.org$/, 'ecosia', ['q']],
];
function visitSource(refRaw, utm) {
  let ref = String(refRaw || '').slice(0, 500), host = '', src = 'direct', kw = '';
  if (ref) {
    try {
      const u = new URL(ref); host = u.hostname.toLowerCase().replace(/^www\./, '');
      if (host === 'guide.fishcozy.com') { src = 'guide'; ref = host; }
      else if (/(^|\.)fishcozy\.com$/.test(host) || host === 'localhost') { ref = ''; }
      // 로그인 창(카카오·네이버·구글)에서 돌아온 건 들어온 곳이 아니에요
      else if (/^(nid\.naver\.com|(k?auth|accounts)\.kakao\.com|accounts\.google\.[a-z.]+|appleid\.apple\.com)$/.test(host)) { ref = ''; }
      else {
        src = host;
        for (const [re, name, keys] of VSRC) if (re.test(host)) { src = name; for (const k of keys) { const v = u.searchParams.get(k); if (v) { kw = v; break; } } break; }
        ref = host + (u.pathname.length > 1 ? u.pathname.slice(0, 60) : '');
      }
    } catch { ref = ''; }
  }
  if (utm && utm.src) { src = String(utm.src).toLowerCase().replace(/[^\w.-]/g, '').slice(0, 30) || src; if (utm.kw && !kw) kw = String(utm.kw); }
  kw = kw.replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  return { src: src.slice(0, 40), kw, ref };
}
const kstDay = (t) => new Date(t + 9 * 36e5).toISOString().slice(0, 10);

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(origin) });
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    try {
      if (path === '/health' || path === '/') return json({ ok: true, service: 'fishcozy-board-api', brand: 'FISH COZY' }, 200, origin);
      if (!env.DB) return bad('DB binding missing', 500, origin);
      await ensureSchema(env.DB);
      const db = env.DB;
      const me = await ownerOf(request);
      const admin = await isAdmin(request, env);
      // v294: 👥 친구 · 💬 귓속말 · 🚫 차단 (/fr/...)
      if (path.startsWith('/fr/')) return await handleFriends({ path, request, env, db, me, origin, json, bad, cleanNick, nickKey, cleanCode, hasProfanity });

      // v297: 📈 방문 기록 (게임이 열릴 때) — 하루·기기마다 한 줄, 다시 열면 횟수만 늘어요
      if (path === '/visit' && request.method === 'POST') {
        let body; try { body = JSON.parse((await request.text()).slice(0, 4000)); } catch { return bad('invalid json', 400, origin); }
        const vid = String(body.vid || '').replace(/[^\w-]/g, '').slice(0, 24);
        if (vid.length < 8) return bad('vid', 400, origin);
        const ua = request.headers.get('User-Agent') || '';
        if (/bot|crawl|spider|slurp|headless|lighthouse/i.test(ua)) return json({ ok: true, skip: 1 }, 200, origin);
        const now = Date.now(), day = kstDay(now);
        const v = visitSource(body.ref, { src: body.us, kw: body.uk });
        const cc = String((request.cf && request.cf.country) || '').slice(0, 2);
        const lang = body.lang === 'en' ? 'en' : 'ko', pg = String(body.pg || '').replace(/[^\w/.-]/g, '').slice(0, 20), mob = body.mob ? 1 : 0;
        await db.prepare(`INSERT INTO visits (day,vid,at,last,n,src,kw,ref,cc,lang,pg,mob) VALUES (?,?,?,?,1,?,?,?,?,?,?,?)
          ON CONFLICT(day,vid) DO UPDATE SET last=excluded.last, n=visits.n+1,
            src=CASE WHEN visits.src='direct' AND excluded.src!='direct' THEN excluded.src ELSE visits.src END,
            kw=CASE WHEN visits.kw='' THEN excluded.kw ELSE visits.kw END,
            ref=CASE WHEN visits.ref='' THEN excluded.ref ELSE visits.ref END`).bind(day, vid, now, now, v.src, v.kw, v.ref, cc, lang, pg, mob).run();
        if (Math.random() < 0.01) await db.prepare('DELETE FROM visits WHERE day<?').bind(kstDay(now - 400 * 864e5)).run();
        return json({ ok: true }, 200, origin);
      }
      // v297: 📈 관리자 — 방문 통계 (날짜별 방문자 · 그날 들어온 곳 · 검색어 · 나라)
      if (path === '/admin/visits' && request.method === 'GET') {
        if (!admin) return bad('admin only', 401, origin);
        const now = Date.now(), dq = url.searchParams.get('day') || '', want = /^\d{4}-\d{2}-\d{2}$/.test(dq) ? dq : kstDay(now);
        const from = kstDay(now - 29 * 864e5);
        const days = (await db.prepare("SELECT day, COUNT(*) AS u, SUM(n) AS v, SUM(CASE WHEN src!='direct' THEN 1 ELSE 0 END) AS ext, SUM(CASE WHEN lang='en' THEN 1 ELSE 0 END) AS en FROM visits WHERE day>=? GROUP BY day ORDER BY day DESC").bind(from).all()).results || [];
        const q = async (sql) => (await db.prepare(sql).bind(want).all()).results || [];
        const src = await q('SELECT src, COUNT(*) AS u FROM visits WHERE day=? GROUP BY src ORDER BY u DESC LIMIT 30');
        const kw = await q("SELECT src, kw, COUNT(*) AS u FROM visits WHERE day=? AND kw!='' GROUP BY src, kw ORDER BY u DESC LIMIT 60");
        const cc = await q('SELECT cc, COUNT(*) AS u FROM visits WHERE day=? GROUP BY cc ORDER BY u DESC LIMIT 20');
        const ref = await q("SELECT ref, COUNT(*) AS u FROM visits WHERE day=? AND ref!='' GROUP BY ref ORDER BY u DESC LIMIT 30");
        const dev = (await db.prepare('SELECT SUM(mob) AS mob, COUNT(*) AS u, SUM(n) AS v FROM visits WHERE day=?').bind(want).first()) || {};
        const kw30 = (await db.prepare("SELECT src, kw, COUNT(*) AS u FROM visits WHERE day>=? AND kw!='' GROUP BY src, kw ORDER BY u DESC LIMIT 40").bind(from).all()).results || [];
        return json({ ok: true, day: want, days, src, kw, cc, ref, dev, kw30 }, 200, origin);
      }

      // ─ 저장 코드 ─
      if (path === '/saves' && request.method === 'POST') {
        if (!me) return bad('owner required', 400, origin);
        const text = await request.text();
        if (text.length > SAVE_MAX + 200) return bad('too large', 413, origin);
        let body; try { body = JSON.parse(text); } catch { return bad('invalid json', 400, origin); }
        let data = typeof body.data === 'string' ? body.data : JSON.stringify(body.data || null);
        if (!data || data === 'null' || data.length > SAVE_MAX) return bad('invalid save', 400, origin);
        const now = Date.now();
        // v162: 저장 코드로 이어 하는 기기들은 같은 저장 칸을 함께 써요 (코드 = 열쇠). 다른 기기가 더 나중에 저장했으면 덮어쓰지 않고 알려요
        const xc = cleanCode(request.headers.get('X-Code'));
        if (xc) {
          const row = await db.prepare('SELECT code, updated_at, data, wr FROM saves WHERE code=?').bind(xc).first();
          if (row) {
            const base = Number(body.base) || 0;
            // v235: 내가 마지막으로 받은 뒤(base)에 '다른 기기'가 저장했으면 옛 창이에요 → 덮어쓰지 않고 알려요 (내 저장 응답만 못 받은 경우는 wr 이 나라서 통과)
            if (base && row.updated_at > base + 1500 && row.wr && row.wr !== me) return json({ ok: false, error: 'newer', code: xc, updated_at: row.updated_at }, 409, origin);
            // v164: 시간만 보면 휴대폰이 닫히며 응답을 못 받은 '자기 저장'까지 다른 기기로 착각해요 → 서버 진행(savedAt)이 실제로 더 나중일 때만 거부
            const sa = t => { const m = t && /"savedAt":(\d+)/.exec(t); return m ? +m[1] : 0; };
            if (base && row.updated_at > base + 1500 && !row.wr && sa(row.data) > sa(data) + 2000) return json({ ok: false, error: 'newer', code: xc, updated_at: row.updated_at }, 409, origin);
            data = await mergeEconIntoData(db, xc, data);
            await db.prepare('UPDATE saves SET data=?, size=?, updated_at=?, wr=? WHERE code=?').bind(data, data.length, now, me, xc).run();
            await snapSave(db, xc, data, now);
            await flagJump(db, xc, row.data, data, now);
            return json({ ok: true, code: xc, updated_at: now }, 200, origin);
          }
        }
        const mine = await db.prepare('SELECT code FROM saves WHERE owner=? ORDER BY updated_at DESC LIMIT 1').bind(me).first();
        if (mine) {
          const prevRow = await db.prepare('SELECT data FROM saves WHERE code=?').bind(mine.code).first();
          data = await mergeEconIntoData(db, mine.code, data);
          await db.prepare('UPDATE saves SET data=?, size=?, updated_at=?, wr=? WHERE code=?').bind(data, data.length, now, me, mine.code).run();
          await snapSave(db, mine.code, data, now);
          await flagJump(db, mine.code, prevRow && prevRow.data, data, now);
          return json({ ok: true, code: mine.code, updated_at: now }, 200, origin);
        }
        let code = '';
        for (let i = 0; i < 5 && !code; i++) { const c = newCode(); const hit = await db.prepare('SELECT code FROM saves WHERE code=?').bind(c).first(); if (!hit) code = c; }
        if (!code) return bad('try again', 503, origin);
        await db.prepare('INSERT INTO saves (code,owner,data,size,created_at,updated_at,wr) VALUES (?,?,?,?,?,?,?)').bind(code, me, data, data.length, now, now, me).run();
        await snapSave(db, code, data, now);
        return json({ ok: true, code, updated_at: now }, 201, origin);
      }
      const saveOne = path !== "/saves/mine" && path !== "/saves/find" && path.match(/^\/saves\/([^/]+)$/);
      if (saveOne && request.method === 'GET') {
        const code = cleanCode(decodeURIComponent(saveOne[1]));
        if (!code) return bad('bad code', 400, origin);
        const row = await db.prepare('SELECT data, updated_at, wr FROM saves WHERE code=?').bind(code).first();
        if (!row) return bad('not found', 404, origin);
        // v235: other = 마지막 저장이 다른 기기에서였어요 (이 기기는 그 진행을 받아야 해요)
        const dataOut = await mergeEconIntoData(db, code, row.data);
        return json({ ok: true, code, data: dataOut, updated_at: row.updated_at, other: !!(row.wr && me && row.wr !== me) }, 200, origin);
      }
      // v56: 관리자 — 닉네임으로 저장 코드 찾기 (계정 복구용)
      if (path === '/saves/find' && request.method === 'GET') {
        if (!admin) return bad('admin only', 401, origin);
        const nick = cleanNick(url.searchParams.get('nick'));
        const rows = (await db.prepare('SELECT code, updated_at, created_at, data FROM saves WHERE data LIKE ? ORDER BY updated_at DESC LIMIT 30').bind('%' + nick + '%').all()).results || [];
        const out = [];
        for (const r of rows) {
          let o = null; try { o = JSON.parse(r.data); } catch { /* skip */ }
          if (!o || String(o.nick || '') !== nick) continue;
          out.push({ code: r.code, updated_at: r.updated_at, created_at: r.created_at, nick: o.nick, xp: o.xp || 0, coins: o.coins || 0, caught: o.caught || 0 });
        }
        return json({ ok: true, nick, list: out }, 200, origin);
      }
      if (path === '/saves/mine' && request.method === 'GET') {
        if (!me) return json({ ok: true, code: '', updated_at: 0 }, 200, origin);
        const row = await db.prepare('SELECT code, updated_at FROM saves WHERE owner=? ORDER BY updated_at DESC LIMIT 1').bind(me).first();
        return json({ ok: true, code: row ? row.code : '', updated_at: row ? row.updated_at : 0 }, 200, origin);
      }

      // ─ v276: 탈것 서버 구매 — 가격은 카탈로그, 잔액은 서버 저장본, 같은 reqId 는 한 번만 차감 ─
      if (path === '/veh-econ' && request.method === 'GET') {
        if (!me) return bad('auth', 401, origin);
        const xc = cleanCode(request.headers.get('X-Code'));
        if (!xc) return bad('auth', 401, origin);
        const row = await db.prepare('SELECT data, updated_at FROM saves WHERE code=?').bind(xc).first();
        if (!row) return bad('auth', 401, origin);
        const ev = await db.prepare('SELECT pearls, coins, vehz, ver, updated_at FROM veh_econ WHERE code=?').bind(xc).first();
        const data = await mergeEconIntoData(db, xc, row.data);
        const p = parseEcon(data);
        if (!p) return bad('parse', 400, origin);
        let evz = null;
        if (ev) { try { evz = JSON.parse(ev.vehz); } catch { evz = null; } }
        return json({
          ok: true,
          code: xc,
          seeded: !!ev,
          pearls: ev ? ev.pearls : p.pearls,
          coins: p.coins,
          vehz: evz ? unionVehz(p.vehz, evz) : p.vehz,
          ver: ev ? ev.ver : 0,
          updated_at: ev ? ev.updated_at : row.updated_at,
        }, 200, origin);
      }
      if (path === '/veh-buy' && request.method === 'POST') {
        if (!me) return bad('auth', 401, origin);
        const xc = cleanCode(request.headers.get('X-Code'));
        if (!xc) return bad('auth', 401, origin);
        const row = await db.prepare('SELECT code, data, updated_at FROM saves WHERE code=?').bind(xc).first();
        if (!row) return bad('auth', 401, origin);
        let body;
        try { body = await request.json(); } catch { return bad('invalid json', 400, origin); }
        const reqId = String(body.reqId || body.req_id || '');
        if (!validReqId(reqId)) return bad('reqId', 400, origin);
        const prevBuy = await db.prepare('SELECT res FROM veh_buys WHERE code=? AND req_id=?').bind(xc, reqId).first();
        if (prevBuy) {
          try { return json(JSON.parse(prevBuy.res), 200, origin); } catch { return bad('busy', 409, origin); }
        }
        const parsed = parseEcon(row.data);
        if (!parsed) return bad('parse', 400, origin);
        const ev = await db.prepare('SELECT pearls, coins, vehz, ver FROM veh_econ WHERE code=?').bind(xc).first();
        let vehz = parsed.vehz, pearls = parsed.pearls, ver = 0;
        if (ev) {
          let lv;
          try { lv = JSON.parse(ev.vehz); } catch { return bad('parse', 400, origin); }
          vehz = unionVehz(parsed.vehz, lv);
          pearls = ev.pearls;
          ver = ev.ver || 0;
        }
        const r = buyOnce({
          econ: { pearls, coins: parsed.coins, vehz, ver },
          k: body.k,
          c: body.c || body.col || '',
          pay: body.pay,
          clientPrice: body.price,
          now: Date.now(),
        });
        if (!r.ok) return bad(r.error, r.status || 400, origin);
        const now = Date.now();
        const data = writeEconIntoSave(parsed.obj, r.econ, now);
        const upd = await db.prepare('UPDATE saves SET data=?, size=?, updated_at=?, wr=? WHERE code=? AND updated_at=?').bind(data, data.length, now, me, xc, row.updated_at).run();
        if (upd && upd.meta && upd.meta.changes === 0) return json({ ok: false, error: 'newer', code: xc, updated_at: row.updated_at }, 409, origin);
        await db.prepare('INSERT INTO veh_econ (code, pearls, coins, vehz, ver, updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(code) DO UPDATE SET pearls=excluded.pearls, coins=excluded.coins, vehz=excluded.vehz, ver=excluded.ver, updated_at=excluded.updated_at').bind(xc, r.econ.pearls, r.econ.coins, JSON.stringify(r.econ.vehz), r.econ.ver, now).run();
        const resBody = buyResBody(r, { savedAt: now, updated_at: now, reqId });
        try {
          await db.prepare('INSERT INTO veh_buys (code, req_id, k, c, pay, price, res, at) VALUES (?,?,?,?,?,?,?,?)').bind(xc, reqId, r.k, r.col || '', r.pay, r.price, JSON.stringify(resBody), now).run();
        } catch {
          const again = await db.prepare('SELECT res FROM veh_buys WHERE code=? AND req_id=?').bind(xc, reqId).first();
          if (again) {
            try { return json(JSON.parse(again.res), 200, origin); } catch { /* fall through */ }
          }
        }
        await snapSave(db, xc, data, now);
        return json(resBody, 200, origin);
      }
      if (path === '/admin/veh-test-clean' && request.method === 'POST') {
        if (!admin) return bad('admin only', 401, origin);
        let body;
        try { body = await request.json(); } catch { return bad('invalid json', 400, origin); }
        const xc = cleanCode(body.code);
        if (!xc) return bad('code', 400, origin);
        const row = await db.prepare('SELECT data FROM saves WHERE code=?').bind(xc).first();
        if (!row) return bad('not found', 404, origin);
        if (!/"nkTestBuy"\s*:\s*1\b/.test(row.data)) return bad('not-test', 403, origin);
        const now = Date.now();
        const cleaned = JSON.stringify({ nick: '(테스트 정리)', pearls: 0, coins: 0, vehz: {}, nkTestBuy: 0, cleanedAt: now });
        await db.prepare('UPDATE saves SET data=?, size=?, updated_at=? WHERE code=?').bind(cleaned, cleaned.length, now, xc).run();
        await db.prepare('DELETE FROM veh_econ WHERE code=?').bind(xc).run();
        await db.prepare('DELETE FROM veh_buys WHERE code=?').bind(xc).run();
        return json({ ok: true, code: xc, cleaned: true }, 200, origin);
      }

      // ─ v155: 판매·분해·합성 기록 (유저 기기 → 서버, 관리자 복구용) ─
      if (path === '/ilog' && request.method === 'POST') {
        if (!me) return bad('owner required', 400, origin);
        const text = await request.text();
        if (text.length > 120000) return bad('too large', 413, origin);
        let body; try { body = JSON.parse(text); } catch { return bad('invalid json', 400, origin); }
        const nick = cleanNick(body.nick), nk = nickKey(nick);
        if (!nk) return bad('nick', 400, origin);
        const now = Date.now(), st = [];
        for (const r of (Array.isArray(body.rows) ? body.rows : []).slice(0, 30)) {
          if (!r || typeof r !== 'object') continue;
          const id = String(r.id || '').replace(/[^\w.-]/g, '').slice(0, 40);
          const raw = JSON.stringify(r);
          if (!id || raw.length > 6000) continue;
          let t = Math.round(Number(r.t) || now); if (t > now + 120000 || t < now - 90 * 864e5) t = now;
          st.push(db.prepare('INSERT OR IGNORE INTO ilog (id,owner,nk,nick,t,row) VALUES (?,?,?,?,?,?)').bind(me.slice(0, 8) + ':' + id, me, nk, nick, t, raw));
        }
        if (Math.random() < 0.02) st.push(db.prepare('DELETE FROM ilog WHERE t<?').bind(now - 90 * 864e5));
        if (st.length) await db.batch(st);
        return json({ ok: true, n: st.length }, 200, origin);
      }
      // v155: 관리자 — 닉네임으로 유저 찾기 (접속 안 해 있어도): 지금 저장 · 예전 저장 목록 · 판매/분해 기록
      if (path === '/admin/user' && request.method === 'GET') {
        if (!admin) return bad('admin only', 401, origin);
        const nick = cleanNick(url.searchParams.get('nick'));
        if (!nick) return bad('nick', 400, origin);
        const codes = await findUserCodes(db, nick);
        const want = cleanCode(url.searchParams.get('code')) || (codes[0] && codes[0].code) || '';
        const row = want ? await db.prepare('SELECT code, data, updated_at FROM saves WHERE code=?').bind(want).first() : null;
        const hist = want ? ((await db.prepare('SELECT slot, at, length(data) AS size FROM save_hist WHERE code=? ORDER BY at DESC LIMIT 40').bind(want).all()).results || []) : [];
        const lg = (await db.prepare('SELECT row FROM ilog WHERE nk=? ORDER BY t DESC LIMIT 400').bind(nickKey(nick)).all()).results || [];
        const ilog = []; for (const r of lg) { try { ilog.push(JSON.parse(r.row)); } catch { /* skip */ } }
        // v261: 계정 복구용 정보 (처음 저장한 날 · 연결된 간편 로그인 · 닉네임+비밀번호 계정)
        const info = row ? {
          created_at: ((await db.prepare('SELECT created_at FROM saves WHERE code=?').bind(row.code).first()) || {}).created_at || 0,
          provs: (((await db.prepare('SELECT group_concat(DISTINCT prov) AS p FROM social WHERE code=?').bind(row.code).first()) || {}).p) || '',
          acct: (((await db.prepare('SELECT nick FROM accounts WHERE code=?').bind(row.code).first()) || {}).nick) || '',
        } : null;
        const flags = row ? ((await db.prepare('SELECT k, a, b, at FROM flags WHERE code=? ORDER BY at DESC LIMIT 30').bind(row.code).all().catch(() => ({}))).results || []) : [];
        return json({ ok: true, nick, codes, code: row ? row.code : '', data: row ? row.data : '', updated_at: row ? row.updated_at : 0, hist, ilog, info, flags }, 200, origin);
      }
      if (path === '/admin/flags' && request.method === 'GET') {
        if (!admin) return bad('admin only', 401, origin);
        const rows = (await db.prepare('SELECT code, nick, k, a, b, at FROM flags ORDER BY at DESC LIMIT 200').all().catch(() => ({}))).results || [];
        return json({ ok: true, rows }, 200, origin);
      }
      // v261: 🔑 관리자 계정 복구 — 저장 코드를 잃어버린 유저
      //   act=pin    : 그 저장의 닉네임으로 「닉네임 + 임시 비밀번호(6자리)」 계정을 만들거나 비밀번호를 새로 정해요 → 유저는 이어하기 › 닉네임+비밀번호로 들어가요
      //   act=rotate : 저장 코드를 새 코드로 바꿔요 (예전 코드는 더 이상 못 써요) — 코드가 남에게 알려졌을 때. 계정·간편 로그인·고정 닉네임·예전 저장 기록도 새 코드로 옮겨요
      if (path === '/admin/recover' && request.method === 'POST') {
        if (!admin) return bad('admin only', 401, origin);
        const body = await request.json().catch(() => ({}));
        const code = cleanCode(body.code), act = String(body.act || '');
        const row = code ? await db.prepare('SELECT code, owner, data, size, created_at, updated_at FROM saves WHERE code=?').bind(code).first() : null;
        if (!row) return bad('not found', 404, origin);
        const now = Date.now();
        if (act === 'pin') {
          const m = /"nick":"((?:[^"\\]|\\.){0,40})"/.exec(row.data); const nick = cleanNick(m ? JSON.parse('"' + m[1] + '"') : ''), nk = nickKey(nick);
          if (!nk || nick === '낚시꾼') return bad('nick', 400, origin);
          const had = await db.prepare('SELECT code FROM accounts WHERE nk=?').bind(nk).first();
          if (had && had.code !== row.code) return json({ ok: false, error: 'acct-other', code: had.code }, 409, origin);
          const r = new Uint32Array(1); crypto.getRandomValues(r); const pin = String(100000 + (r[0] % 900000));
          const salt = crypto.randomUUID();
          await db.prepare('INSERT INTO accounts (nk,nick,salt,ph,code,created_at,updated_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(nk) DO UPDATE SET salt=excluded.salt, ph=excluded.ph, code=excluded.code, updated_at=excluded.updated_at, fails=0, lock_until=0')
            .bind(nk, nick, salt, await pinHash(pin, salt), row.code, now, now).run();
          return json({ ok: true, nick, pin, code: row.code }, 200, origin);
        }
        if (act === 'rotate') {
          let nc = newCode(); for (let i = 0; i < 5 && await db.prepare('SELECT 1 FROM saves WHERE code=?').bind(nc).first(); i++) nc = newCode();
          await db.batch([
            db.prepare('INSERT INTO saves (code,owner,data,size,created_at,updated_at) VALUES (?,?,?,?,?,?)').bind(nc, row.owner, row.data, row.size, row.created_at, now),
            db.prepare('UPDATE accounts SET code=?, updated_at=? WHERE code=?').bind(nc, now, row.code),
            db.prepare('UPDATE social SET code=?, updated_at=? WHERE code=?').bind(nc, now, row.code),
            db.prepare('UPDATE nicks SET code=? WHERE code=?').bind(nc, row.code),
            db.prepare('UPDATE save_hist SET code=? WHERE code=?').bind(nc, row.code),
            db.prepare('UPDATE flags SET code=? WHERE code=?').bind(nc, row.code),
            db.prepare('DELETE FROM saves WHERE code=?').bind(row.code),
          ]);
          return json({ ok: true, code: nc, old: row.code }, 200, origin);
        }
        return bad('act', 400, origin);
      }
      if (path === '/admin/hist' && request.method === 'GET') {
        if (!admin) return bad('admin only', 401, origin);
        const code = cleanCode(url.searchParams.get('code')), slot = String(url.searchParams.get('slot') || '').replace(/[^\d-]/g, '').slice(0, 16);
        const row = code && slot ? await db.prepare('SELECT data, at FROM save_hist WHERE code=? AND slot=?').bind(code, slot).first() : null;
        if (!row) return bad('not found', 404, origin);
        return json({ ok: true, code, slot, data: row.data, at: row.at }, 200, origin);
      }

      // ─ v56: 계정 (닉네임 + 비밀번호) ─
      if (path === '/accounts/register' && request.method === 'POST') {
        if (!me) return bad('owner required', 400, origin);
        const body = await request.json().catch(() => ({}));
        const nick = cleanNick(body.nick), nk = nickKey(nick);
        if (!nk || nick === '낚시꾼' || profane(nick)) return bad('nick', 400, origin);
        if (!pinOk(body.pin)) return bad('pin', 400, origin);
        const mine = await db.prepare('SELECT code FROM saves WHERE owner=? ORDER BY updated_at DESC LIMIT 1').bind(me).first();
        if (!mine) return bad('no save', 400, origin);
        const had = await db.prepare('SELECT code FROM accounts WHERE nk=?').bind(nk).first();
        if (had && had.code !== mine.code) return bad('taken', 409, origin);
        // v235: 다른 사람이 정해 둔(고정한) 닉네임으로는 계정을 만들 수 없어요
        const cl = await db.prepare('SELECT code, owner FROM nicks WHERE nk=?').bind(nk).first();
        if (cl && cl.owner !== me && cl.code !== mine.code) return bad('taken', 409, origin);
        const salt = crypto.randomUUID(), now = Date.now();
        await db.prepare('INSERT INTO accounts (nk,nick,salt,ph,code,created_at,updated_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(nk) DO UPDATE SET salt=excluded.salt, ph=excluded.ph, nick=excluded.nick, updated_at=excluded.updated_at, fails=0, lock_until=0')
          .bind(nk, nick, salt, await pinHash(String(body.pin), salt), mine.code, now, now).run();
        return json({ ok: true, nick, code: mine.code }, 200, origin);
      }
      if (path === '/accounts/login' && request.method === 'POST') {
        if (!me) return bad('owner required', 400, origin);
        const body = await request.json().catch(() => ({}));
        const nk = nickKey(body.nick), now = Date.now();
        // v261: 같은 인터넷 주소에서 1시간에 30번 넘게 틀리면 잠깐 막아요 (여러 닉네임에 흔한 비밀번호를 넣어 보는 것 막기)
        const ipk = 'login:' + (request.headers.get('CF-Connecting-IP') || 'x');
        const rl = await db.prepare('SELECT n, t0 FROM rl WHERE k=?').bind(ipk).first().catch(() => null);
        if (rl && now - rl.t0 < 3600e3 && rl.n >= 30) return json({ ok: false, error: 'locked', until: rl.t0 + 3600e3 }, 429, origin);
        const ipFail = () => db.prepare('INSERT INTO rl (k,n,t0) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN ?-rl.t0>3600000 THEN 1 ELSE rl.n+1 END, t0=CASE WHEN ?-rl.t0>3600000 THEN ? ELSE rl.t0 END').bind(ipk, now, now, now, now).run().catch(() => {});
        if (!nk || !pinOk(body.pin)) { await ipFail(); return bad('wrong', 401, origin); }
        const a = await db.prepare('SELECT * FROM accounts WHERE nk=?').bind(nk).first();
        if (!a) { await ipFail(); return bad('wrong', 401, origin); }
        if (a.lock_until > now) return json({ ok: false, error: 'locked', until: a.lock_until }, 429, origin);
        if ((await pinHash(String(body.pin), a.salt)) !== a.ph) {
          await ipFail();
          const fails = (a.fails | 0) + 1, lk = (a.locks | 0) + (fails >= 5 ? 1 : 0);
          // 5번 틀리면 잠금: 10분 → 30분 → 1시간 30분 → … 최대 24시간 (맞게 들어오면 처음으로)
          const dur = Math.min(24 * 3600e3, 10 * 60e3 * Math.pow(3, Math.max(0, lk - 1)));
          await db.prepare('UPDATE accounts SET fails=?, lock_until=?, locks=? WHERE nk=?').bind(fails >= 5 ? 0 : fails, fails >= 5 ? now + dur : 0, lk, nk).run();
          return bad(fails >= 5 ? 'locked' : 'wrong', fails >= 5 ? 429 : 401, origin);
        }
        const row = await db.prepare('SELECT data, updated_at FROM saves WHERE code=?').bind(a.code).first();
        if (!row) return bad('no save', 404, origin);
        // 이 기기(owner)가 앞으로 이 계정의 저장 칸을 이어서 쓰도록: 이 기기의 다른 저장은 보관용으로 돌림
        await db.batch([
          db.prepare("UPDATE saves SET owner=owner||':old' WHERE owner=? AND code<>?").bind(me, a.code),
          db.prepare('UPDATE saves SET owner=?, updated_at=? WHERE code=?').bind(me, now, a.code),
          db.prepare('UPDATE accounts SET fails=0, lock_until=0, locks=0, updated_at=? WHERE nk=?').bind(now, nk),
        ]);
        return json({ ok: true, nick: a.nick, code: a.code, data: row.data, updated_at: now }, 200, origin);
      }
      // v172: 닉네임 없이 시작한 게스트에게 겹치지 않는 번호 닉네임을 줘요 (계정 닉네임과 겹치면 다음 번호)
      if (path === '/guest/nick' && request.method === 'POST') {
        for (let i = 0; i < 6; i++) {
          await db.prepare('INSERT INTO guestseq (id, n) VALUES (1, 1) ON CONFLICT(id) DO UPDATE SET n = n + 1').run();
          const row = await db.prepare('SELECT n FROM guestseq WHERE id=1').first();
          const nick = '나' + (row ? row.n : Date.now() % 100000);
          const had = await db.prepare('SELECT nk FROM accounts WHERE nk=?').bind(nickKey(nick)).first();
          if (!had) return json({ ok: true, nick }, 200, origin);
        }
        return json({ ok: true, nick: '나' + (10000 + Math.floor(Math.random() * 89999)) }, 200, origin);
      }
      // v235: 🔒 닉네임 확인 · 차지 — 계정 닉네임이거나 다른 사람(다른 기기·다른 저장 코드)이 이미 정한 닉네임이면 쓸 수 없어요
      if ((path === '/nick/check' && request.method === 'GET') || (path === '/nick/claim' && request.method === 'POST')) {
        const claim = path === '/nick/claim';
        const body = claim ? await request.json().catch(() => ({})) : {};
        const nick = cleanNick(claim ? body.nick : url.searchParams.get('nick')), nk = nickKey(nick);
        if (!nk || nick === '낚시꾼' || profane(nick) || /^나\d{1,8}$/.test(nick)) return claim ? bad('nick', 400, origin) : json({ ok: true, free: false, bad: true }, 200, origin);
        const xc = cleanCode(request.headers.get('X-Code'));
        const acc = await db.prepare('SELECT code FROM accounts WHERE nk=?').bind(nk).first();
        const cl = await db.prepare('SELECT code, owner FROM nicks WHERE nk=?').bind(nk).first();
        const mineAcc = !acc || (xc && acc.code === xc);
        const mineCl = !cl || (me && cl.owner === me) || (xc && cl.code && cl.code === xc);
        const free = !!(mineAcc && mineCl);
        if (!claim) return json({ ok: true, free }, 200, origin);
        if (!me) return bad('owner required', 400, origin);
        if (!free) return json({ ok: false, error: 'taken' }, 409, origin);
        const now = Date.now();
        await db.prepare('INSERT INTO nicks (nk,nick,code,owner,at) VALUES (?,?,?,?,?) ON CONFLICT(nk) DO UPDATE SET nick=excluded.nick, code=CASE WHEN excluded.code<>\'\' THEN excluded.code ELSE nicks.code END, owner=excluded.owner, at=excluded.at')
          .bind(nk, nick, xc || (cl && cl.code) || '', me, now).run();
        return json({ ok: true, nick }, 200, origin);
      }
      if (path === '/accounts/check' && request.method === 'GET') {
        const nick = cleanNick(url.searchParams.get('nick')), nk = nickKey(nick);
        if (!nk || nick === '낚시꾼' || profane(nick)) return json({ ok: true, free: false, bad: true }, 200, origin);
        const had = await db.prepare('SELECT nk FROM accounts WHERE nk=?').bind(nk).first();
        return json({ ok: true, free: !had }, 200, origin);
      }
      if (path === '/accounts/mine' && request.method === 'GET') {
        if (!me) return json({ ok: true, nick: '' }, 200, origin);
        const mine = await db.prepare('SELECT code FROM saves WHERE owner=? ORDER BY updated_at DESC LIMIT 1').bind(me).first();
        const a = mine ? await db.prepare('SELECT nick FROM accounts WHERE code=?').bind(mine.code).first() : null;
        return json({ ok: true, nick: a ? a.nick : '' }, 200, origin);
      }

      // ─ v165: 구글·카카오 로그인 → 저장 코드로 이어 하기 ─
      if ((path === '/auth/link' || path === '/auth/login') && request.method === 'POST') {
        if (!me) return bad('owner required', 400, origin);
        const body = await request.json().catch(() => ({}));
        let id = null; const now = Date.now();
        if (path === '/auth/link' && body.ticket) {
          // 처음 로그인한 사람: 시작 화면에서 받은 일회용 표로 게임 시작 뒤 연결
          const tk = cleanTok(body.ticket), tr = tk ? await db.prepare('SELECT code, exp FROM qlink WHERE tok=?').bind(tk).first() : null;
          if (!tr || tr.exp < now || !String(tr.code).startsWith('S|')) return bad('expired', 404, origin);
          await db.prepare('DELETE FROM qlink WHERE tok=?').bind(tk).run();
          const [, sid, prov] = String(tr.code).split('|'); id = { sid, prov };
        }
        if (!id) { try { id = await socialId(body, env); } catch (e) { return bad(e.message === 'off' ? 'off' : 'auth', e.message === 'off' ? 503 : 401, origin); } }
        const had = await db.prepare('SELECT code FROM social WHERE sid=?').bind(id.sid).first();
        if (path === '/auth/login') {
          if (!had) {
            const r = crypto.getRandomValues(new Uint8Array(8)), tk = cleanTok([...r].map((b) => QR_ABC[b % 32]).join(''));
            await db.prepare('DELETE FROM qlink WHERE exp<?').bind(now).run();
            await db.prepare('INSERT INTO qlink (tok,code,exp) VALUES (?,?,?)').bind(tk, 'S|' + id.sid + '|' + id.prov, now + 30 * 60e3).run();
            return json({ ok: false, error: 'none', prov: id.prov, ticket: tk }, 404, origin);
          }
          const row = await db.prepare('SELECT code, data, updated_at FROM saves WHERE code=?').bind(had.code).first();
          if (!row) return bad('no save', 404, origin);
          await db.prepare('UPDATE social SET updated_at=? WHERE sid=?').bind(now, id.sid).run();
          // v272: 저장 진행도 같이 돌려줘요 → 게임이 /saves/ 를 한 번 더 부르지 않아도 돼요
          return json({ ok: true, code: had.code, prov: id.prov, data: row.data, updated_at: row.updated_at }, 200, origin);
        }
        const xc = cleanCode(request.headers.get('X-Code'));
        let code = '';
        if (xc && await db.prepare('SELECT code FROM saves WHERE code=?').bind(xc).first()) code = xc;
        if (!code) { const mine = await db.prepare('SELECT code FROM saves WHERE owner=? ORDER BY updated_at DESC LIMIT 1').bind(me).first(); code = mine ? mine.code : ''; }
        if (!code) return bad('no save', 400, origin);
        if (had && had.code !== code && !body.force) return json({ ok: false, error: 'taken', prov: id.prov }, 409, origin);
        await db.prepare('INSERT INTO social (sid,prov,code,created_at,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(sid) DO UPDATE SET code=excluded.code, updated_at=excluded.updated_at').bind(id.sid, id.prov, code, now, now).run();
        return json({ ok: true, code, prov: id.prov }, 200, origin);
      }
      if (path === '/auth/cfg' && request.method === 'GET') {
        // v167: 서버 쪽 준비 상태 — 네이버는 Client Secret(워커 시크릿)이 있어야 켜져요
        return json({ ok: true, g: !!((env && env.GOOGLE_CID) || AUTH.google), k: !!((env && env.KAKAO_KEY) || AUTH.kakao), n: !!(((env && env.NAVER_ID) || AUTH.naver) && env && env.NAVER_SECRET) }, 200, origin);
      }
      if (path === '/auth/mine' && request.method === 'GET') {
        const xc = cleanCode(request.headers.get('X-Code'));
        const rows = xc ? ((await db.prepare('SELECT prov FROM social WHERE code=?').bind(xc).all()).results || []) : [];
        return json({ ok: true, provs: [...new Set(rows.map((r) => r.prov))] }, 200, origin);
      }
      // ─ v165: QR 기기 연결 — 10분 동안 한 번만 쓰는 연결 번호 ─
      if (path === '/link/new' && request.method === 'POST') {
        if (!me) return bad('owner required', 400, origin);
        const xc = cleanCode(request.headers.get('X-Code'));
        const row = xc ? await db.prepare('SELECT code FROM saves WHERE code=?').bind(xc).first() : null;
        if (!row) return bad('no save', 400, origin);
        const now = Date.now(); await db.prepare('DELETE FROM qlink WHERE exp<? OR code=?').bind(now, xc).run();
        const r = crypto.getRandomValues(new Uint8Array(8)); const tok = cleanTok([...r].map((b) => QR_ABC[b % 32]).join(''));
        await db.prepare('INSERT INTO qlink (tok,code,exp) VALUES (?,?,?)').bind(tok, xc, now + 10 * 60e3).run();
        return json({ ok: true, tok, exp: now + 10 * 60e3 }, 200, origin);
      }
      const lk = path.match(/^\/link\/([^/]+)$/);
      if (lk && request.method === 'GET') {
        const tok = cleanTok(decodeURIComponent(lk[1]));
        const row = tok ? await db.prepare('SELECT code, exp FROM qlink WHERE tok=?').bind(tok).first() : null;
        if (!row || row.exp < Date.now() || String(row.code).startsWith('S|')) return bad('expired', 404, origin);
        await db.prepare('DELETE FROM qlink WHERE tok=?').bind(tok).run();
        return json({ ok: true, code: row.code }, 200, origin);
      }
      // ─ v167: 🏮 소원 연등 · v182 ⛵ 호숫가 돛단배 · v188 ⭐ 달 소원 별 ─
      if (path === '/wishes' && request.method === 'GET') {
        const wm = wishMap(url.searchParams.get('m'));
        const rows = (await db.prepare("SELECT id, owner, nick, text, at FROM wishes WHERE hid=0 AND at>? AND COALESCE(m,'canal')=? ORDER BY at DESC LIMIT 40").bind(Date.now() - 2 * 864e5, wm).all()).results || [];
        // v168: 주인은 빼고 보내되 내 연등이면 mine:1 (내 연등은 내가 지울 수 있어요)
        // v188: m = 실제로 고른 맵 (예전 서버는 달을 몰라서 운하로 바꿔 보냈어요 → 게임이 이걸 보고 달 소원 별을 켜요)
        return json({ ok: true, m: wm, rows: rows.map((r) => ({ id: r.id, nick: r.nick, text: r.text, at: r.at, ...(me && r.owner === me ? { mine: 1 } : {}) })) }, 200, origin);
      }
      if (path === '/wishes' && request.method === 'POST') {
        if (!me) return bad('owner required', 400, origin);
        const body = await request.json().catch(() => ({}));
        const text = cleanText(body.text, 24), nick = cleanNick(body.nick), wm = wishMap(body.m);
        if (!text || !nick) return bad('empty', 400, origin);
        // v169: 한 사람당 연등 하나 — 새로 띄우면 내 예전 연등은 사라져요 (연달아 누르기만 20초 막아요)
        const now = Date.now(), last = await db.prepare("SELECT at FROM wishes WHERE owner=? AND COALESCE(m,'canal')=? ORDER BY at DESC LIMIT 1").bind(me, wm).first();
        if (last && now - last.at < 20e3) return json({ ok: false, error: 'wait', left: 20e3 - (now - last.at) }, 429, origin);
        await db.prepare("DELETE FROM wishes WHERE owner=? AND COALESCE(m,'canal')=?").bind(me, wm).run();
        const r = await db.prepare('INSERT INTO wishes (owner,nick,text,at,m) VALUES (?,?,?,?,?)').bind(me, nick, text, now, wm).run();
        return json({ ok: true, id: r.meta && r.meta.last_row_id, at: now }, 200, origin);
      }
      const wd = path.match(/^\/wishes\/(\d+)\/delete$/);
      if (wd && request.method === 'POST') {
        // v168: 연등 삭제 — 관리자 또는 띄운 사람만
        const row = await db.prepare('SELECT owner FROM wishes WHERE id=?').bind(+wd[1]).first();
        if (!row) return bad('not found', 404, origin);
        if (!admin && !(me && row.owner === me)) return bad('forbidden', 403, origin);
        await db.prepare('DELETE FROM wishes WHERE id=?').bind(+wd[1]).run();
        return json({ ok: true }, 200, origin);
      }
      const wh = path.match(/^\/admin\/wishes\/(\d+)\/hide$/);
      if (wh && request.method === 'POST') {
        if (!admin) return bad('admin only', 401, origin);
        await db.prepare('UPDATE wishes SET hid=1 WHERE id=?').bind(+wh[1]).run();
        return json({ ok: true }, 200, origin);
      }
      // ─ v165: 관리자 — 계정 목록 (닉네임 · 저장 코드 · 연결된 로그인) ─
      if (path === '/admin/accounts' && request.method === 'GET') {
        if (!admin) return bad('admin only', 401, origin);
        const rows = (await db.prepare('SELECT a.nick, a.code, a.created_at, a.updated_at, s.updated_at AS saved_at, (SELECT group_concat(DISTINCT prov) FROM social WHERE social.code=a.code) AS provs FROM accounts a LEFT JOIN saves s ON s.code=a.code ORDER BY COALESCE(s.updated_at, a.updated_at) DESC LIMIT 500').all()).results || [];
        const soc = (await db.prepare("SELECT x.code, group_concat(DISTINCT x.prov) AS provs, MAX(x.updated_at) AS at, s.updated_at AS saved_at FROM social x LEFT JOIN saves s ON s.code=x.code WHERE x.code NOT IN (SELECT code FROM accounts) GROUP BY x.code ORDER BY at DESC LIMIT 200").all()).results || [];
        const nickOf = (d) => { const m = d && /"nick":"((?:[^"\\]|\\.){0,40})"/.exec(d); return m ? m[1] : ''; };
        for (const r of soc) { const sv = await db.prepare('SELECT data FROM saves WHERE code=?').bind(r.code).first(); r.nick = nickOf(sv && sv.data); }
        return json({ ok: true, rows, soc }, 200, origin);
      }

      // ─ 어종 랭킹 ─
      if (path === '/ranks' && request.method === 'POST') {
        if (!me) return bad('owner required', 400, origin);
        const text = await request.text();
        if (text.length > 20000) return bad('too large', 413, origin);
        let body; try { body = JSON.parse(text); } catch { return bad('invalid json', 400, origin); }
        const nick = cleanNick(body.nick);
        if (profane(nick)) return bad('nick', 400, origin);
        const srv = Math.max(0, Math.min(9, Number(body.srv) | 0));
        const items = (Array.isArray(body.items) ? body.items : [body]).slice(0, 80).map(RANK_ITEM).filter(Boolean);
        if (!items.length) return bad('no items', 400, origin);
        const wk = wkId(Date.now()), now = Date.now();
        const st = db.prepare(`INSERT INTO ranks (wk,k,owner,nick,srv,cm,g,at) VALUES (?,?,?,?,?,?,?,?)
          ON CONFLICT(wk,k,owner) DO UPDATE SET nick=excluded.nick, srv=excluded.srv,
          g=CASE WHEN excluded.cm>ranks.cm THEN excluded.g ELSE ranks.g END,
          at=CASE WHEN excluded.cm>ranks.cm THEN excluded.at ELSE ranks.at END,
          cm=MAX(ranks.cm, excluded.cm)`);
        await db.batch(items.map((x) => st.bind(wk, x.k, me, nick, srv, x.cm, x.g, now)));
        return json({ ok: true, wk, n: items.length }, 200, origin);
      }
      if (path === '/ranks' && request.method === 'GET') {
        const k = String(url.searchParams.get('k') || '');
        if (!/^[a-z0-9_]{1,24}$/.test(k)) return bad('bad k', 400, origin);
        const prev = url.searchParams.get('wk') === 'prev';
        const wk = wkId(prev ? wkStart(Date.now()) - 864e5 : Date.now());
        const srv = Number(url.searchParams.get('srv')) | 0;
        const where = srv ? 'wk=? AND k=? AND srv=?' : 'wk=? AND k=?';
        const args = srv ? [wk, k, srv] : [wk, k];
        const rows = (await db.prepare(`SELECT owner, nick, srv, cm, g FROM ranks WHERE ${where} ORDER BY cm DESC, at ASC LIMIT 10`).bind(...args).all()).results || [];
        const total = ((await db.prepare(`SELECT COUNT(*) AS n FROM ranks WHERE ${where}`).bind(...args).first()) || {}).n || 0;
        let mine = null;
        if (me) {
          const m = await db.prepare(`SELECT cm, g, at FROM ranks WHERE ${where} AND owner=?`).bind(...args, me).first();
          if (m) {
            const ahead = ((await db.prepare(`SELECT COUNT(*) AS n FROM ranks WHERE ${where} AND (cm>? OR (cm=? AND at<?))`).bind(...args, m.cm, m.cm, m.at).first()) || {}).n || 0;
            mine = { rk: ahead + 1, cm: m.cm, g: m.g };
          }
        }
        return json({ ok: true, wk, total, me: mine, list: rows.map((r, i) => ({ rk: i + 1, n: r.nick, srv: r.srv, cm: r.cm, g: r.g, me: !!me && r.owner === me })) }, 200, origin);
      }
      if (path === '/ranks/server' && request.method === 'GET') {
        // v162: prev=1 이면 지난주 (이 주의 낚시왕 보상 확인용) · srv=0 이면 내가 지난주에 가장 많이 기록한 서버
        const prev = url.searchParams.get('prev') === '1', wk = wkId(prev ? wkStart(Date.now()) - 864e5 : Date.now());
        let srv = Number(url.searchParams.get('srv')) | 0;
        if (!srv && prev && me) { const m = await db.prepare('SELECT srv, COUNT(*) AS n FROM ranks WHERE wk=? AND owner=? GROUP BY srv ORDER BY n DESC LIMIT 1').bind(wk, me).first(); srv = m ? m.srv | 0 : 0; if (!srv) return json({ ok: true, wk, srv: 0, rows: [] }, 200, origin); }
        if (!srv) return bad('bad srv', 400, origin);
        const rows = (await db.prepare('SELECT owner, nick, k, cm FROM ranks WHERE wk=? AND srv=? LIMIT 5000').bind(wk, srv).all()).results || [];
        return json({ ok: true, wk, srv, rows: rows.map((r) => ({ n: r.nick, k: r.k, cm: r.cm, me: !!me && r.owner === me })) }, 200, origin);
      }

      // v80: 게시글 사진 보기 (한 번 올리면 바뀌지 않아서 오래 캐시)
      const imgOne = path.match(/^\/img\/([\w-]{4,40})$/);
      if (request.method === 'GET' && imgOne) {
        const row = await db.prepare('SELECT mime, data FROM imgs WHERE id=?').bind(imgOne[1]).first();
        if (!row) return bad('not found', 404, origin);
        const bin = Uint8Array.from(atob(row.data), (c) => c.charCodeAt(0));
        return new Response(bin, { status: 200, headers: { 'Content-Type': row.mime, 'Cache-Control': 'public, max-age=31536000, immutable', ...corsHeaders(origin) } });
      }
      // ─ 게시판 ─
      if (request.method === 'GET' && path === '/posts') return json({ ok: true, posts: await listPosts(db, url, me, admin) }, 200, origin);
      if (request.method === 'GET' && path === '/reports') {
        if (!admin) return bad('admin only', 401, origin);
        const rows = await db.prepare(`SELECT r.post_id, COUNT(*) AS n, MAX(r.created_at) AS last, GROUP_CONCAT(r.reason, ' / ') AS reasons, p.title, p.hidden FROM reports r LEFT JOIN posts p ON p.id=r.post_id GROUP BY r.post_id ORDER BY last DESC LIMIT 100`).all();
        return json({ ok: true, reports: rows.results || [] }, 200, origin);
      }

      const postOne = path.match(/^\/posts\/([^/]+)$/);
      if (request.method === 'GET' && postOne) {
        const pid = decodeURIComponent(postOne[1]);
        const post = await db.prepare('SELECT * FROM posts WHERE id=?').bind(pid).first();
        if (!post || (post.hidden && !admin)) return bad('not found', 404, origin);
        if (post.cat === SUBCAT && !admin && !(me && post.owner === me)) return bad('not found', 404, origin);
        const cms = await db.prepare('SELECT * FROM comments WHERE post_id=? ORDER BY created_at ASC').bind(pid).all();
        return json({ ok: true, post: shapePost(post, me, admin, true), comments: (cms.results || []).map((c) => ({ id: c.id, post_id: c.post_id, nick: c.nick, body: c.body, created_at: c.created_at, mine: !!(me && c.owner && c.owner === me) })) }, 200, origin);
      }

      if (request.method === 'POST' && path === '/posts') {
        const body = await request.json().catch(() => null);
        if (!body) return bad('invalid json', 400, origin);
        const title = cleanText(body.title, 60), text = cleanText(body.body, 2000), cat = cleanText(body.cat, 40) || '자유', nick = cleanNick(body.nick);
        if (!title || !text) return bad('title and body required', 400, origin);
        if (!admin && (STAFF_CATS.has(catKey(cat)) || reservedNick(nick))) return bad('admin only', 403, origin);
        if (!admin && profane(title, text, nick)) return bad('profanity', 400, origin);
        const pid = id('p'), ts = Date.now();
        // v111: 창작 마당 — 블럭 데이터 (JSON 글자, 60000자까지)
        let blk = null;
        if (CRAFT(cat)) {
          if (!CRAFT_CATS.has(cat)) return bad('bad cat', 400, origin);
          blk = typeof body.blk === 'string' ? body.blk : JSON.stringify(body.blk || null);
          let o = null; try { o = JSON.parse(blk); } catch { /* bad */ }
          if (!o || typeof o !== 'object' || Array.isArray(o) || !o.vox || typeof o.vox !== 'object' || blk.length > BLK_MAX) return bad('bad blk', 400, origin);
          if (!me) return bad('owner required', 400, origin);
          const today = await db.prepare("SELECT COUNT(*) AS n FROM posts WHERE owner=? AND cat LIKE '창작%' AND created_at>?").bind(me, ts - 864e5).first();
          if (!admin && today && today.n >= 10) return bad('craft limit', 429, origin);
        }
        // v80: 사진 1장 (data:image/jpeg|webp|png;base64 · 최대 약 450KB)
        let imgId = null;
        if (body.img) {
          const m = String(body.img).match(/^data:(image\/(?:jpeg|webp|png));base64,([A-Za-z0-9+/]+=*)$/);
          if (!m || m[2].length > IMG_MAX) return bad('bad image', 400, origin);
          if (!me) return bad('owner required', 400, origin);
          const today = await db.prepare('SELECT COUNT(*) AS n FROM imgs WHERE owner=? AND created_at>?').bind(me, ts - 864e5).first();
          if (!admin && today && today.n >= 20) return bad('image limit', 429, origin);
          imgId = id('i');
          await db.prepare('INSERT INTO imgs (id,post_id,owner,mime,data,size,created_at) VALUES (?,?,?,?,?,?,?)').bind(imgId, pid, me, m[1], m[2], Math.round(m[2].length * 3 / 4), ts).run();
        }
        await db.prepare('INSERT INTO posts (id,cat,title,body,nick,created_at,updated_at,owner,img,blk) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(pid, cat, title, text, nick, ts, ts, me || null, imgId, blk).run();
        return json({ ok: true, post: { id: pid, cat, ...(blk ? { blk: 1 } : {}), title, body: text, nick, created_at: ts, updated_at: ts, mine: !!me, img: imgId ? '/img/' + imgId : '' } }, 201, origin);
      }
      if (request.method === 'PUT' && postOne) {
        const pid = decodeURIComponent(postOne[1]);
        const post = await db.prepare('SELECT * FROM posts WHERE id=?').bind(pid).first();
        if (!post) return bad('not found', 404, origin);
        if (!admin && !(me && post.owner === me)) return bad('not yours', 403, origin);
        const body = await request.json().catch(() => null);
        if (!body) return bad('invalid json', 400, origin);
        const title = cleanText(body.title, 60), text = cleanText(body.body, 2000), cat = cleanText(body.cat, 40) || post.cat;
        if (!title || !text) return bad('title and body required', 400, origin);
        if (!admin && STAFF_CATS.has(catKey(cat))) return bad('admin only', 403, origin);
        if (!admin && profane(title, text)) return bad('profanity', 400, origin);
        const ts = Date.now();
        await db.prepare('UPDATE posts SET title=?, body=?, cat=?, updated_at=? WHERE id=?').bind(title, text, cat, ts, pid).run();
        return json({ ok: true, post: shapePost({ ...post, title, body: text, cat, updated_at: ts }, me, admin) }, 200, origin);
      }
      if (request.method === 'DELETE' && postOne) {
        const pid = decodeURIComponent(postOne[1]);
        const post = await db.prepare('SELECT owner FROM posts WHERE id=?').bind(pid).first();
        if (!post) return bad('not found', 404, origin);
        if (!admin && !(me && post.owner === me)) return bad('not yours', 403, origin);
        await db.prepare('DELETE FROM comments WHERE post_id=?').bind(pid).run();
        await db.prepare('DELETE FROM reports WHERE post_id=?').bind(pid).run();
        await db.prepare('DELETE FROM imgs WHERE post_id=?').bind(pid).run();
        await db.prepare('DELETE FROM posts WHERE id=?').bind(pid).run();
        return json({ ok: true }, 200, origin);
      }

      const rpPath = path.match(/^\/posts\/([^/]+)\/report$/);
      if (request.method === 'POST' && rpPath) {
        const pid = decodeURIComponent(rpPath[1]);
        if (!me) return bad('owner required', 400, origin);
        const post = await db.prepare('SELECT id, owner FROM posts WHERE id=?').bind(pid).first();
        if (!post) return bad('not found', 404, origin);
        if (post.owner && post.owner === me) return bad('own post', 400, origin);
        const body = await request.json().catch(() => ({}));
        const reason = cleanText(body && body.reason, 100) || '기타';
        try { await db.prepare('INSERT INTO reports (id,post_id,reporter,reason,created_at) VALUES (?,?,?,?,?)').bind(id('r'), pid, me, reason, Date.now()).run(); }
        catch (e) { return json({ ok: true, already: true }, 200, origin); }
        const n = (await db.prepare('SELECT COUNT(*) AS n FROM reports WHERE post_id=?').bind(pid).first()).n || 0;
        await db.prepare('UPDATE posts SET reports=?, hidden=CASE WHEN ?>=? THEN 1 ELSE COALESCE(hidden,0) END WHERE id=?').bind(n, n, REPORT_HIDE, pid).run();
        return json({ ok: true, reports: n }, 200, origin);
      }
      const unhide = path.match(/^\/posts\/([^/]+)\/unhide$/);
      if (request.method === 'POST' && unhide) {
        if (!admin) return bad('admin only', 401, origin);
        const pid = decodeURIComponent(unhide[1]);
        await db.prepare('UPDATE posts SET hidden=0, reports=0 WHERE id=?').bind(pid).run();
        await db.prepare('DELETE FROM reports WHERE post_id=?').bind(pid).run();
        return json({ ok: true }, 200, origin);
      }

      const cmPath = path.match(/^\/posts\/([^/]+)\/comments$/);
      if (request.method === 'POST' && cmPath) {
        const pid = decodeURIComponent(cmPath[1]);
        const exists = await db.prepare('SELECT id, hidden FROM posts WHERE id=?').bind(pid).first();
        if (!exists || (exists.hidden && !admin)) return bad('post not found', 404, origin);
        const body = await request.json().catch(() => null);
        if (!body) return bad('invalid json', 400, origin);
        const text = cleanText(body.body, 200), nick = cleanNick(body.nick);
        if (!text) return bad('body required', 400, origin);
        if (!admin && reservedNick(nick)) return bad('admin only', 403, origin);
        if (!admin && profane(text, nick)) return bad('profanity', 400, origin);
        const cid = id('c'), ts = Date.now();
        await db.prepare('INSERT INTO comments (id,post_id,nick,body,created_at,owner) VALUES (?,?,?,?,?,?)').bind(cid, pid, nick, text, ts, me || null).run();
        return json({ ok: true, comment: { id: cid, post_id: pid, nick, body: text, created_at: ts, mine: !!me } }, 201, origin);
      }
      const cmDel = path.match(/^\/comments\/([^/]+)$/);
      if (request.method === 'DELETE' && cmDel) {
        const cid = decodeURIComponent(cmDel[1]);
        const c = await db.prepare('SELECT owner FROM comments WHERE id=?').bind(cid).first();
        if (!c) return bad('not found', 404, origin);
        if (!admin && !(me && c.owner === me)) return bad('not yours', 403, origin);
        await db.prepare('DELETE FROM comments WHERE id=?').bind(cid).run();
        return json({ ok: true }, 200, origin);
      }
      return bad('not found', 404, origin);
    } catch (e) {
      return bad(String(e && e.message || e), 500, origin);
    }
  },
};
