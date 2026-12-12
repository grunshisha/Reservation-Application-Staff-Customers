import { json, loadCtx, slotsFor, requireStaff } from '../../../shared/server.js';
import { MAX_PARTY } from '../../../shared/logic.js';

export async function onRequestGet({ request, env }) {
  const denied = await requireStaff(request, env);
  if (denied) return denied;
  const url = new URL(request.url);
  const date = url.searchParams.get('date') || '';
  const party = Number(url.searchParams.get('party'));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isInteger(party) || party < 1 || party > MAX_PARTY) {
    return json({ error: 'invalid' }, 400);
  }
  return json({ times: slotsFor(date, party, await loadCtx(env), 'staff') });
}
