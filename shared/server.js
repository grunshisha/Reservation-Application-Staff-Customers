// Server helpers used by the Cloudflare Pages Functions in /functions.
import {
  TABLES, HOURS, STEP, DUR, DUR_MIN, HORIZON_DAYS, GUEST_LEAD_MIN, MAX_PARTY,
  dateKey, timeStr, startMs, startOfDayJst, addDays, hoursFor, validSlot, withinHorizon,
  capOf, assign, effStatus, DEFAULT_CAP,
} from './logic.js';

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}
export const readJson = async (request) => { try { return await request.json(); } catch (e) { return {}; } };

/* ---------- data ---------- */
// Creates any missing tables on first use, so the database needs no manual setup.
// Same content as migrations/0001_init.sql. Safe to run repeatedly.
let schemaReady = null;
export function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = env.DB.batch([
      env.DB.prepare('CREATE TABLE IF NOT EXISTS floor_tables (n INTEGER PRIMARY KEY, cap INTEGER NOT NULL DEFAULT 1, status TEXT NOT NULL DEFAULT \'free\', party INTEGER NOT NULL DEFAULT 0, since INTEGER)'),
      env.DB.prepare('INSERT OR IGNORE INTO floor_tables (n) VALUES (1),(2),(3),(4),(5),(6),(7),(8)'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS reservations (id TEXT PRIMARY KEY, name TEXT NOT NULL, note TEXT NOT NULL DEFAULT \'\', party INTEGER NOT NULL, start INTEGER NOT NULL, tables TEXT NOT NULL, status TEXT NOT NULL DEFAULT \'confirmed\', source TEXT NOT NULL DEFAULT \'guest\', created_at INTEGER NOT NULL)'),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_res_start ON reservations (start)'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT NOT NULL, at INTEGER NOT NULL)'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS date_overrides (date TEXT PRIMARY KEY, closed INTEGER NOT NULL DEFAULT 0, open_min INTEGER NOT NULL DEFAULT 0, close_min INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT \'\')'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)'),
    ]).then(async () => {
      // One time only: every table goes back to the default of 1 seat. Staff can change a table afterwards.
      const done = await env.DB.prepare("SELECT value FROM settings WHERE key = 'cap_reset_1'").first();
      if (!done) {
        await env.DB.batch([
          env.DB.prepare('UPDATE floor_tables SET cap = 1'),
          env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('cap_reset_1', '1')"),
        ]);
      }
    }).catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

export async function loadCtx(env) {
  await ensureSchema(env);
  const now = Date.now();
  const [tr, rr, orr, sr] = await Promise.all([
    env.DB.prepare('SELECT n, cap, status, party FROM floor_tables').all(),
    env.DB.prepare("SELECT * FROM reservations WHERE status IN ('confirmed','seated') AND start >= ? ORDER BY start")
      .bind(startOfDayJst(now)).all(),
    env.DB.prepare('SELECT date, closed, open_min, close_min, note FROM date_overrides WHERE date >= ?').bind(dateKey(now)).all(),
    env.DB.prepare("SELECT value FROM settings WHERE key = 'booking_paused'").all(),
  ]);
  const overrides = {};
  for (const o of orr.results) overrides[o.date] = { closed: !!o.closed, open: o.open_min, close: o.close_min, note: o.note || '' };
  const paused = sr.results.length > 0 && sr.results[0].value === '1';
  const tables = {};
  for (const r of tr.results) tables[r.n] = r;
  const res = rr.results.map((r) => ({
    id: r.id, name: r.name, note: r.note, party: r.party, start: r.start, status: r.status,
    source: r.source, created_at: r.created_at, tables: JSON.parse(r.tables),
    date: dateKey(r.start), time: timeStr(r.start),
  }));
  return { now, tables, res, overrides, paused };
}

// Public form of the date overrides: no notes. c = closed, o/e = opens/closes in minutes.
const publicOverrides = (c) => {
  const out = {};
  for (const [k, o] of Object.entries(c.overrides)) out[k] = o.closed ? { c: 1 } : { o: o.open, e: o.close };
  return out;
};
const config = (c) => ({
  today: dateKey(c.now), horizonDays: HORIZON_DAYS, hours: HOURS, step: STEP, durMin: DUR_MIN, maxParty: MAX_PARTY,
  overrides: publicOverrides(c), paused: c.paused,
});

function summarize(c) {
  let free = 0, seats = 0;
  for (const n of TABLES) if (effStatus(n, c).st === 'free') { free++; seats += capOf(n, c); }
  return { free, seats, total: TABLES.length, level: free >= 3 ? 'open' : free >= 1 ? 'few' : 'full' };
}

// Public view: only the number of seats open right now. No tables, names or party sizes.
export function publicView(c) {
  const s = summarize(c);
  return { now: c.now, cfg: config(c), summary: { seats: s.seats, level: s.level } };
}
export function staffView(c) {
  return {
    now: c.now, cfg: config(c), summary: summarize(c),
    schedule: { paused: c.paused, overrides: c.overrides },
    tables: TABLES.map((n) => {
      const e = effStatus(n, c);
      const t = c.tables[n] || {};
      return {
        n, cap: capOf(n, c), st: e.st, party: t.status === 'occupied' ? t.party : 0,
        r: e.r ? { id: e.r.id, time: e.r.time, name: e.r.name, party: e.r.party } : null,
      };
    }),
    reservations: c.res.map(({ created_at, ...r }) => r),
  };
}

/* ---------- reservations ---------- */
export function slotsFor(date, party, c, source = 'guest') {
  const hr = hoursFor(date, c.overrides);
  const times = [];
  if (!hr || !withinHorizon(date, c.now) || (source === 'guest' && c.paused)) return times;
  const lead = source === 'staff' ? -30 : GUEST_LEAD_MIN;
  for (let m = hr[0]; m <= hr[1] && m < 1440; m += STEP) {
    const time = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    const start = startMs(date, time);
    times.push({ t: time, ok: start >= c.now + lead * 60000 && assign(party, start, c) !== null });
  }
  return times;
}

export async function createReservation(env, input, source) {
  const name = String(input.name || '').trim().slice(0, 40);
  const note = String(input.note || '').trim().slice(0, 200);
  const party = Number(input.party);
  const date = String(input.date || '');
  const time = String(input.time || '');
  if (!name || !Number.isInteger(party) || party < 1 || party > MAX_PARTY) {
    return { status: 400, body: { error: 'invalid' } };
  }
  const c = await loadCtx(env);
  if (source === 'guest' && c.paused) return { status: 503, body: { error: 'paused' } };
  if (!validSlot(date, time, c.overrides)) return { status: 400, body: { error: 'invalid' } };
  const start = startMs(date, time);
  const lead = source === 'staff' ? -30 : GUEST_LEAD_MIN;
  if (!withinHorizon(date, c.now) || start < c.now + lead * 60000) return { status: 400, body: { error: 'invalid' } };
  const tables = assign(party, start, c);
  if (!tables) return { status: 409, body: { error: 'full' } };

  const id = 'r' + c.now.toString(36) + crypto.randomUUID().slice(0, 8);
  const created = Date.now();
  await env.DB.prepare(
    "INSERT INTO reservations (id, name, note, party, start, tables, status, source, created_at) VALUES (?,?,?,?,?,?, 'confirmed', ?, ?)"
  ).bind(id, name, note, party, start, JSON.stringify(tables), source, created).run();

  // Two people can book the last table at the same moment. The earlier booking keeps it.
  const c2 = await loadCtx(env);
  const lost = c2.res.some((r) =>
    r.id !== id &&
    (r.created_at < created || (r.created_at === created && r.id < id)) &&
    r.tables.some((n) => tables.includes(n)) &&
    r.start < start + DUR && start < r.start + DUR);
  if (lost) {
    await env.DB.prepare('DELETE FROM reservations WHERE id = ?').bind(id).run();
    return { status: 409, body: { error: 'full' } };
  }
  // Only staff see which tables a booking was given.
  return { status: 200, body: source === 'staff' ? { id, date, time, party, tables } : { id, date, time, party } };
}

/* ---------- staff login ---------- */
const enc = new TextEncoder();
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
export const configured = (env) => !!(env.STAFF_PIN && env.SESSION_SECRET && env.DB);
const SESSION_DAYS = 30;

export async function pinOk(env, pin) {
  const a = await hmac(env.SESSION_SECRET, 'pin:' + String(pin));
  const b = await hmac(env.SESSION_SECRET, 'pin:' + String(env.STAFF_PIN));
  return same(a, b);
}
export async function sessionCookie(env) {
  const exp = Date.now() + SESSION_DAYS * 86400000;
  const sig = await hmac(env.SESSION_SECRET, 'session:' + exp);
  return `staff=${exp}.${sig}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_DAYS * 86400}`;
}
export const clearCookie = () => 'staff=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0';

// Returns null when the request carries a valid staff session, otherwise a Response to send back.
export async function requireStaff(request, env) {
  if (!configured(env)) return json({ error: 'not_configured' }, 500);
  await ensureSchema(env);
  const m = /(?:^|;\s*)staff=(\d+)\.([0-9a-f]+)/.exec(request.headers.get('cookie') || '');
  if (m && Number(m[1]) > Date.now() && same(m[2], await hmac(env.SESSION_SECRET, 'session:' + m[1]))) return null;
  return json({ error: 'unauthorized' }, 401);
}
export async function tooManyAttempts(env, ip) {
  await ensureSchema(env);
  const since = Date.now() - 15 * 60000;
  await env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(since).run();
  const r = await env.DB.prepare('SELECT COUNT(*) AS c FROM login_attempts WHERE ip = ? AND at >= ?').bind(ip, since).first();
  return r.c >= 10;
}
export const recordFailure = (env, ip) =>
  env.DB.prepare('INSERT INTO login_attempts (ip, at) VALUES (?, ?)').bind(ip, Date.now()).run();

export { DEFAULT_CAP, addDays };
