// Booking rules. All times are Japan time (JST, UTC+9, no daylight saving).

export const TABLES = [1, 2, 3, 4, 5, 6, 7, 8];
export const BLOCKS = {
  2: [[1, 2], [7, 8]],
  3: [[1, 2, 3], [6, 7, 8]],
  4: [[1, 2, 3, 4], [5, 6, 7, 8]],
}; // preferred corner table groups
export const DEFAULT_CAP = 1;                   // seats per table until staff change it on the iPad
export const MAX_PARTY = 4;   // biggest group that can reserve
export const MAX_CAP = 8;     // most seats staff can set for one table (walk-ins)

// Weekday number (0 = Sunday) : [opens, closes] in hours. Days not listed are closed.
export const HOURS = { 0: [16, 23], 1: [18, 23], 4: [18, 23], 5: [18, 23], 6: [16, 23] };

export const STEP = 30;               // minutes between booking times
export const LAST_BEFORE_CLOSE = 60;  // last booking time is this many minutes before closing
export const DUR_MIN = 120;           // minutes a booking holds its table
export const HORIZON_DAYS = 90;       // how far ahead guests can book
export const GUEST_LEAD_MIN = 0;      // guests may book the currently open time slot

export const DUR = DUR_MIN * 60000;
const JST = 9 * 3600000;
const p2 = (n) => String(n).padStart(2, '0');

export function jst(ms) {
  const d = new Date(ms + JST);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes() };
}
export const dateKey = (ms) => { const j = jst(ms); return `${j.y}-${p2(j.m)}-${p2(j.d)}`; };
export const timeStr = (ms) => { const j = jst(ms); return `${p2(j.h)}:${p2(j.mi)}`; };
export const startOfDayJst = (ms) => Math.floor((ms + JST) / 86400000) * 86400000 - JST;
export function startMs(date, time) {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  return Date.UTC(y, m - 1, d, h, mi) - JST;
}
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export function dowOf(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}
// [first minute, last minute] a booking may start, or null when closed.
// ov = date overrides set by staff: { 'YYYY-MM-DD': { closed, open, close } } (minutes since midnight).
export function hoursFor(key, ov = {}) {
  const o = ov[key];
  if (o) return o.closed ? null : [o.open, o.close - LAST_BEFORE_CLOSE];
  const h = HOURS[dowOf(key)];
  return h ? [h[0] * 60, h[1] * 60 - LAST_BEFORE_CLOSE] : null;
}
export function validSlot(date, time, ov = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return false;
  if (dateKey(startMs(date, '12:00')) !== date) return false;   // rejects 2026-02-31 and similar
  const hr = hoursFor(date, ov);
  if (!hr) return false;
  const [h, m] = time.split(':').map(Number);
  if (h > 23 || m > 59) return false;
  const min = h * 60 + m;
  return min >= hr[0] && min <= hr[1] && min % STEP === 0;
}
export function withinHorizon(date, now) {
  const today = dateKey(now);
  return date >= today && date <= addDays(today, HORIZON_DAYS);
}

// c = { now, tables: {n: {cap,status,party}}, res: [ {start, tables:[...], status} ] }
export const capOf = (n, c) => (c.tables[n] && c.tables[n].cap) || DEFAULT_CAP;

export function tableFree(n, start, c) {
  for (const r of c.res) {
    if (r.tables.includes(n) && r.start < start + DUR && start < r.start + DUR) return false;
  }
  const t = c.tables[n];
  if (t && t.status === 'occupied' && start < c.now + DUR) return false;
  return true;
}
// Picks the tables for a booking: the preferred corner group if it is free, otherwise one table that is
// big enough, otherwise neighbouring free tables, otherwise any free tables (keeping them close together).
export function assign(party, start, c) {
  const seatsOf = (block) => block.reduce((seats, n) => seats + capOf(n, c), 0);
  const preferred = BLOCKS[party];
  if (preferred) {
    for (const block of preferred) {
      if (block.every((n) => tableFree(n, start, c)) && seatsOf(block) >= party) return block;
    }
  }
  const singles = TABLES
    .filter((n) => tableFree(n, start, c) && capOf(n, c) >= party)
    .sort((a, b) => capOf(a, c) - capOf(b, c) || a - b);
  if (singles.length) return [singles[0]];
  for (let i = 0; i < TABLES.length; i++) {
    let seats = 0;
    const block = [];
    for (let j = i; j < TABLES.length; j++) {
      const n = TABLES[j];
      if (!tableFree(n, start, c)) break;
      block.push(n);
      seats += capOf(n, c);
      if (seats >= party) return block;
    }
  }
  // No neighbouring run is long enough: use any free tables, as few and as close together as possible.
  const free = TABLES.filter((n) => tableFree(n, start, c));
  let best = null, bestScore = null;
  for (let mask = 1; mask < (1 << free.length); mask++) {
    const pick = [];
    for (let i = 0; i < free.length; i++) if (mask & (1 << i)) pick.push(free[i]);
    const seats = seatsOf(pick);
    if (seats < party || pick.some((n) => seats - capOf(n, c) >= party)) continue;   // too small, or a table not needed
    const score = [pick.length, pick[pick.length - 1] - pick[0], seats - party, ...pick];
    if (!bestScore || cmp(score, bestScore) < 0) { best = pick; bestScore = score; }
  }
  return best;
}
function cmp(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? -1) !== (b[i] ?? -1)) return (a[i] ?? -1) - (b[i] ?? -1);
  }
  return 0;
}
// What a table looks like right now: free, soon (reserved within the hour) or busy.
export function effStatus(n, c) {
  const t = c.tables[n];
  if (t && t.status === 'occupied') return { st: 'busy' };
  for (const r of c.res) {
    if (r.status === 'confirmed' && r.tables.includes(n) && c.now >= r.start - 3600000 && c.now <= r.start + DUR) {
      return { st: 'soon', r };
    }
  }
  return { st: 'free' };
}
