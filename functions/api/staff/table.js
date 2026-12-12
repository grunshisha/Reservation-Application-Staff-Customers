import { json, readJson, requireStaff } from '../../../shared/server.js';
import { TABLES, MAX_PARTY } from '../../../shared/logic.js';

// body: { n, action: 'use' | 'free' | 'cap', party?, cap? }
export async function onRequestPost({ request, env }) {
  const denied = await requireStaff(request, env);
  if (denied) return denied;
  const b = await readJson(request);
  const n = Number(b.n);
  if (!TABLES.includes(n)) return json({ error: 'invalid' }, 400);

  if (b.action === 'use') {
    const party = Math.max(0, Math.min(MAX_PARTY, Math.floor(Number(b.party) || 0)));
    await env.DB.prepare("UPDATE floor_tables SET status='occupied', party=?, since=? WHERE n=?").bind(party, Date.now(), n).run();
  } else if (b.action === 'free') {
    await env.DB.prepare("UPDATE floor_tables SET status='free', party=0 WHERE n=?").bind(n).run();
    // A seated reservation ends once one of its tables is freed.
    const seated = await env.DB.prepare("SELECT id, tables FROM reservations WHERE status='seated'").all();
    for (const r of seated.results) {
      if (JSON.parse(r.tables).includes(n)) {
        await env.DB.prepare("UPDATE reservations SET status='done' WHERE id=?").bind(r.id).run();
      }
    }
  } else if (b.action === 'cap') {
    const cap = Math.floor(Number(b.cap));
    if (!(cap >= 1 && cap <= MAX_PARTY)) return json({ error: 'invalid' }, 400);
    await env.DB.prepare('UPDATE floor_tables SET cap=? WHERE n=?').bind(cap, n).run();
  } else {
    return json({ error: 'invalid' }, 400);
  }
  return json({ ok: true });
}
