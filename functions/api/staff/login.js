import {
  json, readJson, configured, pinOk, sessionCookie, clearCookie, tooManyAttempts, recordFailure,
} from '../../../shared/server.js';

export async function onRequestPost({ request, env }) {
  if (!configured(env)) return json({ error: 'not_configured' }, 500);
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (await tooManyAttempts(env, ip)) return json({ error: 'locked' }, 429);
  const { pin } = await readJson(request);
  if (!(await pinOk(env, pin))) {
    await recordFailure(env, ip);
    return json({ error: 'bad_pin' }, 401);
  }
  return json({ ok: true }, 200, { 'set-cookie': await sessionCookie(env) });
}
// DELETE logs out.
export async function onRequestDelete() {
  return json({ ok: true }, 200, { 'set-cookie': clearCookie() });
}
