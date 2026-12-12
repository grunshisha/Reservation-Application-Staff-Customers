import { json, readJson, createReservation, requireStaff } from '../../../shared/server.js';

export async function onRequestPost({ request, env }) {
  const denied = await requireStaff(request, env);
  if (denied) return denied;
  const r = await createReservation(env, await readJson(request), 'staff');
  return json(r.body, r.status);
}
