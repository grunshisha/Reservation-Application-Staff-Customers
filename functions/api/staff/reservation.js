import { json, readJson, requireStaff } from '../../../shared/server.js';

// body: { id, action: 'seat' | 'cancel' }
export async function onRequestPost({ request, env }) {
  const denied = await requireStaff(request, env);
  if (denied) return denied;
  const b = await readJson(request);
  const r = await env.DB.prepare("SELECT * FROM reservations WHERE id=? AND status IN ('confirmed','seated')").bind(String(b.id || '')).first();
  if (!r) return json({ error: 'not_found' }, 404);

  if (b.action === 'seat') {
    for (const n of JSON.parse(r.tables)) {
      await env.DB.prepare("UPDATE floor_tables SET status='occupied', party=?, since=? WHERE n=?").bind(r.party, Date.now(), n).run();
    }
    await env.DB.prepare("UPDATE reservations SET status='seated' WHERE id=?").bind(r.id).run();
  } else if (b.action === 'cancel') {
    await env.DB.prepare("UPDATE reservations SET status='cancelled' WHERE id=?").bind(r.id).run();
  } else {
    return json({ error: 'invalid' }, 400);
  }
  return json({ ok: true });
}
