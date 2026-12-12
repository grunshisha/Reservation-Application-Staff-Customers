import { json, loadCtx, publicView } from '../../shared/server.js';

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ error: 'not_configured' }, 500);
  return json(publicView(await loadCtx(env)));
}
