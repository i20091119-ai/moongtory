// 뭉클 역사 수업 웹앱 서버: /api/ 아래 주소를 맡는다 (Cloudflare Workers + D1)
// 필요한 설정: D1 바인딩 DB, 비밀 값 ADMIN_EMAIL · GOOGLE_CLIENT_ID · SIGNUP_CODE(처음 가입 코드)
import { googleKeys, verifyGoogle } from './google.js';

const J = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const E = (status, msg) => J({ error: msg }, status);
const now = () => Math.floor(Date.now() / 1000);
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rand = n => crypto.getRandomValues(new Uint8Array(n));
const sha256 = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS teachers (id INTEGER PRIMARY KEY AUTOINCREMENT, login_id TEXT NOT NULL UNIQUE, name TEXT NOT NULL, pass_hash TEXT NOT NULL, pass_salt TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', must_change INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, kind TEXT NOT NULL, teacher_id INTEGER, email TEXT, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS classes (code TEXT PRIMARY KEY, teacher_id INTEGER NOT NULL, title TEXT NOT NULL, course TEXT NOT NULL, plan TEXT NOT NULL, closed INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS classes_teacher ON classes (teacher_id)`,
  `CREATE TABLE IF NOT EXISTS attempts (k TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS attempts_k ON attempts (k, at)`,
  `DROP TABLE IF EXISTS posts`,
  `CREATE TABLE IF NOT EXISTS live (id INTEGER PRIMARY KEY AUTOINCREMENT, class_code TEXT NOT NULL, act TEXT NOT NULL, who TEXT NOT NULL, team TEXT NOT NULL, body TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS live_class ON live (class_code, act, id)`
];
let ready = null;
const ensure = env => (ready ||= (async () => {
  await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s)));
  // 먼저 만든 표에 칸을 더한다. 이미 있으면 오류가 나므로 그냥 넘어간다.
  try { await env.DB.prepare('ALTER TABLE live ADD COLUMN token TEXT').run(); } catch (e) {}
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS live_token ON live (token)').run();
})().catch(e => { ready = null; throw e; }));

async function hashPw(pw, saltB64) {
  const salt = saltB64 ? unb64(saltB64) : rand(16);
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256);
  return { hash: b64(bits), salt: b64(salt) };
}
const cookieName = kind => (kind === 'admin' ? 'asid' : 'tsid');
async function newSession(env, kind, teacherId, email, ttl) {
  const token = hex(rand(32));
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now()),
    env.DB.prepare('INSERT INTO sessions (token_hash, kind, teacher_id, email, expires_at, created_at) VALUES (?,?,?,?,?,?)').bind(await sha256(token), kind, teacherId, email, now() + ttl, now())]);
  return `${cookieName(kind)}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${ttl}`;
}
const clearCookie = kind => `${cookieName(kind)}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
function readCookie(req, kind) {
  const m = new RegExp('(?:^|;\\s*)' + cookieName(kind) + '=([a-f0-9]{64})').exec(req.headers.get('cookie') || '');
  return m ? m[1] : null;
}
async function session(env, req, kind) {
  const token = readCookie(req, kind);
  if (!token) return null;
  const row = await env.DB.prepare('SELECT s.kind, s.teacher_id, s.email, s.expires_at, t.login_id, t.name, t.status, t.must_change FROM sessions s LEFT JOIN teachers t ON t.id = s.teacher_id WHERE s.token_hash = ? AND s.kind = ?').bind(await sha256(token), kind).first();
  if (!row || row.expires_at < now()) return null;
  if (kind === 'teacher' && row.status !== 'active') return null;
  return row;
}
async function tooMany(env, key, limit) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM attempts WHERE k = ? AND at > ?').bind(key, now() - 600).first();
  return r.n >= limit;
}
async function strike(env, ...keys) {
  await env.DB.batch([...keys.map(k => env.DB.prepare('INSERT INTO attempts (k, at) VALUES (?, ?)').bind(k, now())), env.DB.prepare('DELETE FROM attempts WHERE at < ?').bind(now() - 3600)]);
}
async function signupCode(env) {
  const r = await env.DB.prepare(`SELECT v FROM settings WHERE k = 'signup_code'`).first();
  return (r ? r.v : (env.SIGNUP_CODE || '')).trim();
}
// ---- 함께 하는 활동. 올린 것은 반 안에 쌓이고, 선생님(또는 관리자)이 지울 때까지 남는다.
const LIVE = {
  'l1-wall': { kind: 'text' },
  'l1-team': { kind: 'log', n: 4 },
  'l3-vote': { kind: 'choice', n: 3 },
  'l4-talk': { kind: 'text' },
  'l5-duel': { kind: 'score', max: 12 },
  'l5-gallery': { kind: 'paper' },
  'y-archive': { kind: 'paper' }
};
const parse = (t, d) => { try { return JSON.parse(t); } catch (e) { return d; } };
async function liveView(env, code, act, def, who) {
  const rs = (await env.DB.prepare('SELECT id, who, team, body, token FROM live WHERE class_code = ? AND act = ? AND hidden = 0 ORDER BY id DESC LIMIT 400').bind(code, act).all()).results;
  if (def.kind === 'text') return { kind: 'text', items: rs.slice(0, 100).map(r => ({ id: r.id, team: r.team, body: r.body, mine: r.who === who })) };
  if (def.kind === 'paper') return { kind: 'paper', items: rs.slice(0, 100).map(r => ({ id: r.id, token: r.token, team: r.team, doc: parse(r.body, {}), mine: r.who === who })) };
  if (def.kind === 'choice') { const counts = Array(def.n).fill(0); let mine = null; for (const r of rs) { const v = Number(r.body); if (v >= 0 && v < def.n) { counts[v]++; if (r.who === who) mine = v; } } return { kind: 'choice', counts, total: rs.length, mine }; }
  if (def.kind === 'log') { const sum = Array(def.n).fill(0), items = []; let mine = false; for (const r of rs) { for (const it of parse(r.body, [])) { if (it.k >= 0 && it.k < def.n) { sum[it.k]++; if (items.length < 300) items.push({ w: it.w, k: it.k }); } } if (r.who === who) mine = true; } return { kind: 'log', sum, items, devices: rs.length, mine }; }
  return { kind: 'score', max: def.max, items: rs.map(r => ({ team: r.team, score: Number(r.body), mine: r.who === who })).sort((a, b) => b.score - a.score).slice(0, 40) };
}
// 30분마다: 끝난 로그인과 오래된 실패 기록만 지운다. 함께 하는 활동에 올린 것은 지우지 않는다.
export async function cleanup(env) {
  await ensure(env);
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now()), env.DB.prepare('DELETE FROM attempts WHERE at < ?').bind(now() - 3600)]);
}
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode = n => [...rand(n)].map(b => CODE_CHARS[b % CODE_CHARS.length]).join('');
const COURSES = ['literacy', 'yeohang'];
function cleanPlan(plan) {
  if (!plan || !Array.isArray(plan.acts)) return null;
  const acts = [...new Set(plan.acts.filter(a => typeof a === 'string' && /^[a-z0-9-]{2,24}$/.test(a)))].slice(0, 120);
  return JSON.stringify({ acts });
}
const classOut = r => ({ code: r.code, title: r.title, course: r.course, plan: JSON.parse(r.plan), closed: !!r.closed, createdAt: r.created_at });

export async function api(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.slice(4).replace(/\/+$/, '') || '/';
  const method = request.method;
  if (!env.DB) return E(503, '데이터베이스가 연결되지 않았습니다.');
  if (method !== 'GET') {
    const origin = request.headers.get('origin');
    if (origin && new URL(origin).host !== url.host) return E(403, '다른 사이트에서 온 요청입니다.');
    if (!(request.headers.get('content-type') || '').includes('application/json') && method !== 'DELETE') return E(415, '형식이 맞지 않습니다.');
  }
  try {
    await ensure(env);
    let body = {};
    if (method === 'POST' || method === 'PUT') { try { body = await request.json(); } catch (e) { return E(400, '보낸 내용을 읽을 수 없습니다.'); } }
    const ip = request.headers.get('cf-connecting-ip') || 'local';
    const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

    // ---- 누구나
    if (method === 'GET' && path === '/config') return J({ googleClientId: env.GOOGLE_CLIENT_ID || '', signupOpen: !!(await signupCode(env)) });
    let m;
    if (method === 'GET' && (m = /^\/class\/([A-Za-z0-9]{6})$/.exec(path))) {
      const r = await env.DB.prepare('SELECT * FROM classes WHERE code = ?').bind(m[1].toUpperCase()).first();
      return r ? J(classOut(r)) : E(404, '반 코드를 찾을 수 없습니다.');
    }

    // ---- 올린 글 카드 하나 읽기: 짧은 주소(태그 · QR)를 가진 사람 누구나
    if (method === 'GET' && (m = /^\/record\/([A-Z0-9]{10})$/.exec(path))) {
      const r = await env.DB.prepare('SELECT team, body, act FROM live WHERE token = ? AND hidden = 0').bind(m[1]).first();
      return r && LIVE[r.act] && LIVE[r.act].kind === 'paper' ? J({ team: r.team, doc: parse(r.body, {}), act: r.act }) : E(404, '찾을 수 없는 기록입니다.');
    }

    // ---- 함께 하는 활동: 학생은 로그인 없이 반 코드로 읽고 올린다
    if ((m = /^\/live\/([A-Za-z0-9]{6})\/([a-z0-9-]{2,24})(?:\/(\d+))?$/.exec(path))) {
      const code = m[1].toUpperCase(), act = m[2], def = LIVE[act];
      if (!def) return E(404, '없는 활동입니다.');
      const c = await env.DB.prepare('SELECT plan, closed FROM classes WHERE code = ?').bind(code).first();
      if (!c) return E(404, '반 코드를 찾을 수 없습니다.');
      if (!JSON.parse(c.plan).acts.includes(act)) return E(403, '이 반에서 고르지 않은 활동입니다.');
      const who = method === 'POST' ? body.who : url.searchParams.get('w');
      if (typeof who !== 'string' || !/^[a-f0-9]{24}$/.test(who)) return E(400, '기기 표시가 맞지 않습니다.');
      if (method === 'GET' && !m[3]) return J(await liveView(env, code, act, def, who));
      if (c.closed) return E(403, '선생님이 닫은 반입니다.');
      if (method === 'DELETE' && m[3]) {
        await env.DB.prepare('DELETE FROM live WHERE id = ? AND class_code = ? AND act = ? AND who = ?').bind(Number(m[3]), code, act, who).run();
        return J(await liveView(env, code, act, def, who));
      }
      if (method === 'POST' && !m[3]) {
        const team = str(body.team, 12).replace(/\s+/g, ' ');
        let text;
        if (def.kind === 'text') {
          text = str(body.body, 120).replace(/\s+/g, ' ');
          if (!team) return E(400, '모둠 이름을 적어 주세요.');
          if (!text) return E(400, '올릴 글을 적어 주세요.');
          const n = await env.DB.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(who = ?1), 0) AS mine, COALESCE(SUM(who = ?1 AND created_at > ?2), 0) AS recent FROM live WHERE class_code = ?3 AND act = ?4').bind(who, now() - 60, code, act).first();
          if (n.recent >= 5) return E(429, '잠시 뒤에 다시 올려 주세요.');
          if (n.mine >= 60 || n.total >= 1000) return E(429, '더 올릴 수 없습니다. 선생님께 알려 주세요.');
          await env.DB.prepare('INSERT INTO live (class_code, act, who, team, body, created_at) VALUES (?,?,?,?,?,?)').bind(code, act, who, team, text, now()).run();
        } else if (def.kind === 'paper') {
          // 글 카드(카드 뉴스 · 전): 제목, 짧은 이름표가 붙은 조각들, 덧붙이는 말. 같은 기기 · 같은 모둠이 다시 올리면 주소는 그대로 두고 내용만 바꾼다.
          const d = body.body && typeof body.body === 'object' ? body.body : {};
          const doc = { t: str(d.t, 60), parts: (Array.isArray(d.parts) ? d.parts : []).slice(0, 8).map(x => ({ k: str(x && x.k, 24), v: str(x && x.v, 600) })).filter(x => x.v), meta: str(d.meta, 160) };
          if (!team) return E(400, '모둠 이름을 적어 주세요.');
          if (!doc.t || !doc.parts.length) return E(400, '제목과 내용을 먼저 적어 주세요.');
          text = JSON.stringify(doc);
          const old = await env.DB.prepare('SELECT id FROM live WHERE class_code = ? AND act = ? AND who = ? AND team = ?').bind(code, act, who, team).first();
          if (old) await env.DB.prepare('UPDATE live SET body = ? WHERE id = ?').bind(text, old.id).run();
          else {
            const n = await env.DB.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(who = ?1), 0) AS mine FROM live WHERE class_code = ?2 AND act = ?3').bind(who, code, act).first();
            if (n.mine >= 12 || n.total >= 300) return E(429, '더 올릴 수 없습니다. 선생님께 알려 주세요.');
            await env.DB.prepare('INSERT INTO live (class_code, act, who, team, body, token, created_at) VALUES (?,?,?,?,?,?,?)').bind(code, act, who, team, text, makeCode(10), now()).run();
          }
        } else {
          if (def.kind === 'log') { if (!Array.isArray(body.body) || !body.body.length || body.body.length > 15) return E(400, '보낸 것을 읽을 수 없습니다.'); const items = body.body.map(x => ({ w: str(x && x.w, 40), k: x && x.k })).filter(x => x.w && Number.isInteger(x.k) && x.k >= 0 && x.k < def.n); if (!items.length) return E(400, '보낸 것을 읽을 수 없습니다.'); text = JSON.stringify(items); }
          if (def.kind === 'choice') { if (!Number.isInteger(body.body) || body.body < 0 || body.body >= def.n) return E(400, '고른 것을 읽을 수 없습니다.'); text = String(body.body); }
          if (def.kind === 'score') { if (!Number.isInteger(body.body) || body.body < 0 || body.body > def.max) return E(400, '점수를 읽을 수 없습니다.'); if (!team) return E(400, '모둠 이름을 적어 주세요.'); text = String(body.body); }
          // 한 기기에 하나만: 앞서 보낸 것은 지우고 새로 넣는다
          await env.DB.batch([env.DB.prepare('DELETE FROM live WHERE class_code = ? AND act = ? AND who = ?').bind(code, act, who),
            env.DB.prepare('INSERT INTO live (class_code, act, who, team, body, created_at) VALUES (?,?,?,?,?,?)').bind(code, act, who, team || '-', text, now())]);
        }
        return J(await liveView(env, code, act, def, who));
      }
      return E(404, '없는 주소입니다.');
    }

    // ---- 교사 가입 · 로그인
    if (method === 'POST' && path === '/teacher/signup') {
      const loginId = str(body.loginId, 20).toLowerCase(), name = str(body.name, 20), pw = typeof body.password === 'string' ? body.password : '';
      const need = await signupCode(env);
      if (!need) return E(403, '지금은 가입을 받지 않습니다.');
      if (await tooMany(env, 'signup:' + ip, 10)) return E(429, '잠시 뒤에 다시 해 주세요.');
      if (!same(str(body.code, 40), need)) { await strike(env, 'signup:' + ip); return E(403, '가입 코드가 맞지 않습니다.'); }
      if (!/^[a-z0-9_]{4,20}$/.test(loginId)) return E(400, '아이디는 영문 소문자·숫자·밑줄 4~20자입니다.');
      if (pw.length < 8 || pw.length > 72) return E(400, '비밀번호는 8자 이상이어야 합니다.');
      if (!name) return E(400, '표시 이름을 적어 주세요.');
      if (await env.DB.prepare('SELECT 1 FROM teachers WHERE login_id = ?').bind(loginId).first()) return E(409, '이미 쓰는 아이디입니다.');
      const h = await hashPw(pw);
      const r = await env.DB.prepare('INSERT INTO teachers (login_id, name, pass_hash, pass_salt, created_at) VALUES (?,?,?,?,?)').bind(loginId, name, h.hash, h.salt, now()).run();
      return J({ ok: true, loginId, name }, 200, { 'set-cookie': await newSession(env, 'teacher', r.meta.last_row_id, null, 12 * 3600) });
    }
    if (method === 'POST' && path === '/teacher/login') {
      const loginId = str(body.loginId, 20).toLowerCase(), pw = typeof body.password === 'string' ? body.password.slice(0, 72) : '';
      // 같은 곳에서 같은 아이디로 8번, 한 아이디에 모두 20번, 한 곳에서 30번 틀리면 10분 동안 막는다.
      const kPair = 'login:' + loginId + '@' + ip, kId = 'loginid:' + loginId, kIp = 'loginip:' + ip;
      const n = await env.DB.prepare('SELECT COALESCE(SUM(k = ?1), 0) AS pair, COALESCE(SUM(k = ?2), 0) AS id, COALESCE(SUM(k = ?3), 0) AS ip FROM attempts WHERE at > ?4 AND k IN (?1, ?2, ?3)').bind(kPair, kId, kIp, now() - 600).first();
      if (n.pair >= 8 || n.id >= 20 || n.ip >= 30) return E(429, '여러 번 틀렸습니다. 10분 뒤에 다시 해 주세요.');
      const t = await env.DB.prepare('SELECT * FROM teachers WHERE login_id = ?').bind(loginId).first();
      const h = await hashPw(pw, t ? t.pass_salt : 'AAAAAAAAAAAAAAAAAAAAAA==');
      if (!t || !same(h.hash, t.pass_hash)) { await strike(env, kPair, kId, kIp); return E(401, '아이디나 비밀번호가 맞지 않습니다.'); }
      if (t.status !== 'active') return E(403, '관리자가 멈춘 계정입니다.');
      return J({ ok: true, loginId: t.login_id, name: t.name, mustChange: !!t.must_change }, 200, { 'set-cookie': await newSession(env, 'teacher', t.id, null, 12 * 3600) });
    }
    if (method === 'POST' && path === '/logout') {
      const kind = body.kind === 'admin' ? 'admin' : 'teacher', token = readCookie(request, kind);
      if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
      return J({ ok: true }, 200, { 'set-cookie': clearCookie(kind) });
    }
    if (method === 'GET' && path === '/me') {
      const t = await session(env, request, 'teacher'), a = await session(env, request, 'admin');
      return J({ teacher: t ? { loginId: t.login_id, name: t.name, mustChange: !!t.must_change } : null, admin: !!(a && env.ADMIN_EMAIL && a.email === env.ADMIN_EMAIL.trim().toLowerCase()) });
    }

    // ---- 교사 전용
    if (path.startsWith('/teacher/')) {
      const me = await session(env, request, 'teacher');
      if (!me) return E(401, '로그인이 필요합니다.');
      if (me.must_change && path !== '/teacher/password') return E(403, '비밀번호를 먼저 새로 정해 주세요.');
      if (method === 'POST' && path === '/teacher/password') {
        const t = await env.DB.prepare('SELECT * FROM teachers WHERE id = ?').bind(me.teacher_id).first();
        const old = await hashPw(typeof body.old === 'string' ? body.old.slice(0, 72) : '', t.pass_salt);
        if (!same(old.hash, t.pass_hash)) return E(401, '지금 비밀번호가 맞지 않습니다.');
        const pw = typeof body.password === 'string' ? body.password : '';
        if (pw.length < 8 || pw.length > 72) return E(400, '비밀번호는 8자 이상이어야 합니다.');
        const h = await hashPw(pw);
        // 비밀번호를 바꾸면 지금 쓰는 기기 말고는 모두 로그아웃시킨다.
        await env.DB.batch([env.DB.prepare('UPDATE teachers SET pass_hash = ?, pass_salt = ?, must_change = 0 WHERE id = ?').bind(h.hash, h.salt, t.id),
          env.DB.prepare(`DELETE FROM sessions WHERE teacher_id = ? AND kind = 'teacher' AND token_hash <> ?`).bind(t.id, await sha256(readCookie(request, 'teacher')))]);
        return J({ ok: true });
      }
      if (method === 'GET' && path === '/teacher/classes') {
        const rs = await env.DB.prepare('SELECT * FROM classes WHERE teacher_id = ? ORDER BY created_at DESC').bind(me.teacher_id).all();
        return J({ classes: rs.results.map(classOut) });
      }
      if (method === 'POST' && path === '/teacher/classes') {
        const title = str(body.title, 30), course = body.course, plan = cleanPlan(body.plan);
        if (!title) return E(400, '반 이름을 적어 주세요.');
        if (!COURSES.includes(course) || !plan) return E(400, '수업 구성을 읽을 수 없습니다.');
        const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM classes WHERE teacher_id = ?').bind(me.teacher_id).first();
        if (n.n >= 30) return E(400, '반은 30개까지 만들 수 있습니다.');
        for (let i = 0; i < 5; i++) {
          const code = makeCode(6);
          if (await env.DB.prepare('SELECT 1 FROM classes WHERE code = ?').bind(code).first()) continue;
          await env.DB.prepare('INSERT INTO classes (code, teacher_id, title, course, plan, created_at) VALUES (?,?,?,?,?,?)').bind(code, me.teacher_id, title, course, plan, now()).run();
          return J({ code, title, course, plan: JSON.parse(plan), closed: false });
        }
        return E(500, '반 코드를 만들지 못했습니다. 다시 해 주세요.');
      }
      if ((m = /^\/teacher\/live\/([A-Z0-9]{6})$/.exec(path))) {
        const c = await env.DB.prepare('SELECT code FROM classes WHERE code = ? AND teacher_id = ?').bind(m[1], me.teacher_id).first();
        if (!c) return E(404, '내 반이 아닙니다.');
        if (method === 'POST') {
          const id = Number(body.id);
          if (body.action === 'hide' || body.action === 'show') await env.DB.prepare('UPDATE live SET hidden = ? WHERE id = ? AND class_code = ?').bind(body.action === 'hide' ? 1 : 0, id, c.code).run();
          else if (body.action === 'delete') await env.DB.prepare('DELETE FROM live WHERE id = ? AND class_code = ?').bind(id, c.code).run();
          else if (body.action === 'clear' && LIVE[body.act]) await env.DB.prepare('DELETE FROM live WHERE class_code = ? AND act = ?').bind(c.code, body.act).run();
          else if (body.action === 'clear' && body.act === undefined) await env.DB.prepare('DELETE FROM live WHERE class_code = ?').bind(c.code).run();
          else return E(400, '알 수 없는 동작입니다.');
        } else if (method !== 'GET') return E(404, '없는 주소입니다.');
        const rs = await env.DB.prepare('SELECT id, act, team, body, hidden, created_at FROM live WHERE class_code = ? ORDER BY id DESC LIMIT 800').bind(c.code).all();
        return J({ items: rs.results.map(r => ({ id: r.id, act: r.act, kind: (LIVE[r.act] || {}).kind, team: r.team, body: r.body, hidden: !!r.hidden, at: r.created_at })) });
      }
      if ((m = /^\/teacher\/classes\/([A-Z0-9]{6})$/.exec(path))) {
        const c = await env.DB.prepare('SELECT * FROM classes WHERE code = ? AND teacher_id = ?').bind(m[1], me.teacher_id).first();
        if (!c) return E(404, '내 반이 아닙니다.');
        if (method === 'PUT') {
          const title = body.title === undefined ? c.title : str(body.title, 30), plan = body.plan === undefined ? c.plan : cleanPlan(body.plan);
          if (!title || !plan) return E(400, '수업 구성을 읽을 수 없습니다.');
          const closed = body.closed === undefined ? c.closed : (body.closed ? 1 : 0);
          await env.DB.prepare('UPDATE classes SET title = ?, plan = ?, closed = ? WHERE code = ?').bind(title, plan, closed, c.code).run();
          return J({ ok: true });
        }
        if (method === 'DELETE') {
          await env.DB.batch([env.DB.prepare('DELETE FROM live WHERE class_code = ?').bind(c.code), env.DB.prepare('DELETE FROM classes WHERE code = ?').bind(c.code)]);
          return J({ ok: true });
        }
      }
      return E(404, '없는 주소입니다.');
    }

    // ---- 관리자 (구글 로그인, 정해 둔 메일 하나만)
    if (method === 'POST' && path === '/admin/login') {
      const adminEmail = (env.ADMIN_EMAIL || '').trim().toLowerCase();
      if (!adminEmail || !env.GOOGLE_CLIENT_ID) return E(503, '관리자 로그인 설정이 아직 없습니다.');
      if (await tooMany(env, 'admin:' + ip, 10)) return E(429, '잠시 뒤에 다시 해 주세요.');
      const pay = await verifyGoogle(body.credential, env.GOOGLE_CLIENT_ID, await googleKeys());
      if (!pay || String(pay.email || '').toLowerCase() !== adminEmail) { await strike(env, 'admin:' + ip); return E(403, '관리자 계정이 아닙니다.'); }
      return J({ ok: true }, 200, { 'set-cookie': await newSession(env, 'admin', null, adminEmail, 2 * 3600) });
    }
    if (path.startsWith('/admin/')) {
      const adm = await session(env, request, 'admin');
      if (!adm || !env.ADMIN_EMAIL || adm.email !== env.ADMIN_EMAIL.trim().toLowerCase()) return E(401, '관리자 로그인이 필요합니다.');
      if (method === 'GET' && path === '/admin/overview') {
        const [ts, cs] = await env.DB.batch([
          env.DB.prepare('SELECT t.id, t.login_id, t.name, t.status, t.must_change, t.created_at, (SELECT COUNT(*) FROM classes c WHERE c.teacher_id = t.id) AS classes FROM teachers t ORDER BY t.created_at DESC'),
          env.DB.prepare('SELECT c.code, c.title, c.course, c.closed, c.created_at, t.login_id FROM classes c LEFT JOIN teachers t ON t.id = c.teacher_id ORDER BY c.created_at DESC LIMIT 300')]);
        return J({ signupCode: await signupCode(env), teachers: ts.results, classes: cs.results });
      }
      if (method === 'POST' && path === '/admin/settings') {
        const code = str(body.signupCode, 40);
        await env.DB.prepare(`INSERT INTO settings (k, v) VALUES ('signup_code', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v`).bind(code).run();
        return J({ ok: true, signupCode: code });
      }
      if (method === 'POST' && (m = /^\/admin\/teachers\/(\d+)$/.exec(path))) {
        const id = Number(m[1]), t = await env.DB.prepare('SELECT id FROM teachers WHERE id = ?').bind(id).first();
        if (!t) return E(404, '없는 교사입니다.');
        const drop = env.DB.prepare(`DELETE FROM sessions WHERE teacher_id = ? AND kind = 'teacher'`).bind(id);
        if (body.action === 'block' || body.action === 'unblock') {
          await env.DB.batch([env.DB.prepare('UPDATE teachers SET status = ? WHERE id = ?').bind(body.action === 'block' ? 'blocked' : 'active', id), drop]);
          return J({ ok: true });
        }
        if (body.action === 'reset') {
          const temp = makeCode(10), h = await hashPw(temp);
          await env.DB.batch([env.DB.prepare('UPDATE teachers SET pass_hash = ?, pass_salt = ?, must_change = 1 WHERE id = ?').bind(h.hash, h.salt, id), drop]);
          return J({ ok: true, tempPassword: temp });
        }
        if (body.action === 'delete') {
          await env.DB.batch([env.DB.prepare('DELETE FROM live WHERE class_code IN (SELECT code FROM classes WHERE teacher_id = ?)').bind(id), env.DB.prepare('DELETE FROM classes WHERE teacher_id = ?').bind(id), drop, env.DB.prepare('DELETE FROM teachers WHERE id = ?').bind(id)]);
          return J({ ok: true });
        }
        return E(400, '알 수 없는 동작입니다.');
      }
      if (method === 'DELETE' && (m = /^\/admin\/classes\/([A-Z0-9]{6})$/.exec(path))) {
        await env.DB.batch([env.DB.prepare('DELETE FROM live WHERE class_code = ?').bind(m[1]), env.DB.prepare('DELETE FROM classes WHERE code = ?').bind(m[1])]);
        return J({ ok: true });
      }
    }
    return E(404, '없는 주소입니다.');
  } catch (e) {
    console.error(e && e.stack || e);
    return E(500, '서버에서 문제가 생겼습니다.');
  }
}
