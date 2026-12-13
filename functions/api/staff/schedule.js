import { json, readJson, requireStaff } from '../../../shared/server.js';
import { dateKey, startMs, withinHorizon } from '../../../shared/logic.js';

// body: { action: 'set', date, closed, open?, close?, note? }   open/close are minutes since midnight (multiples of 30)
//       { action: 'clear', date }                                 back to the normal weekly hours
//       { action: 'pause', paused: true | false }                 stop or resume online booking right now
export async function onRequestPost({ request, env }) {
  const denied = await requireStaff(request, env);
  if (denied) return denied;
  const b = await readJson(request);

  if (b.action === 'pause') {
    await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('booking_paused', ?)").bind(b.paused ? '1' : '0').run();
    return json({ ok: true });
  }

  const date = String(b.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || dateKey(startMs(date, '12:00')) !== date || !withinHorizon(date, Date.now())) {
    return json({ error: 'invalid' }, 400);
  }
  if (b.action === 'clear') {
    await env.DB.prepare('DELETE FROM date_overrides WHERE date = ?').bind(date).run();
    return json({ ok: true });
  }
  if (b.action === 'set') {
    const note = String(b.note || '').trim().slice(0, 60);
    let closed = 1, open = 0, close = 0;
    if (!b.closed) {
      closed = 0; open = Number(b.open); close = Number(b.close);
      const good = Number.isInteger(open) && Number.isInteger(close) && open % 30 === 0 && close % 30 === 0 && open >= 0 && open < close && close <= 1440;
      if (!good) return json({ error: 'invalid' }, 400);
    }
    await env.DB.prepare('INSERT OR REPLACE INTO date_overrides (date, closed, open_min, close_min, note) VALUES (?, ?, ?, ?, ?)')
      .bind(date, closed, open, close, note).run();
    return json({ ok: true });
  }
  return json({ error: 'invalid' }, 400);
}
