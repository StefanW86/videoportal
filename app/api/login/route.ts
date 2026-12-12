import { verifyPassword } from '../../../lib/auth/password';
import { clientIp, lockedFor, recordFailure, recordSuccess } from '../../../lib/auth/rateLimit';
import { createSessionToken, SESSION_MAX_AGE, sessionCookie } from '../../../lib/auth/session';

export async function POST(req: Request) {
  const now = Date.now();
  const ip = clientIp(req);
  const password = await req.json().then(
    (body) => body?.password,
    () => undefined,
  );
  if (typeof password !== 'string') {
    return Response.json({ error: 'Passwort fehlt' }, { status: 400 });
  }

  const retryAfter = lockedFor(ip, now);
  if (retryAfter) {
    const error = `Zu viele Versuche – bitte in ${Math.ceil(retryAfter / 60)} min erneut versuchen`;
    return Response.json({ error, retryAfter }, { status: 429 });
  }
  // Prüfung und recordFailure ohne await dazwischen, sonst umgehen parallele Anfragen die Sperre.
  if (!verifyPassword(password, process.env.APP_PASSWORD_HASH ?? '')) {
    recordFailure(ip, now);
    return Response.json({ error: 'Passwort falsch' }, { status: 401 });
  }
  recordSuccess(ip);
  const secure = req.headers.get('x-forwarded-proto') === 'https';
  const cookie = sessionCookie(createSessionToken(now), SESSION_MAX_AGE, secure);
  return new Response(null, { status: 204, headers: { 'Set-Cookie': cookie } });
}
