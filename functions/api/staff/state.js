import { json, loadCtx, staffView, requireStaff } from '../../../shared/server.js';

export async function onRequestGet({ request, env }) {
  const denied = await requireStaff(request, env);
  if (denied) return denied;
  return json(staffView(await loadCtx(env)));
}
