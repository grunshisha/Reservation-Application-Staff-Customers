import { json, readJson, createReservation } from '../../shared/server.js';

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'not_configured' }, 500);
  const r = await createReservation(env, await readJson(request), 'guest');
  return json(r.body, r.status);
}
