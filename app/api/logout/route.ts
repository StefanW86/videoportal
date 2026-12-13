import { sessionCookie } from '../../../lib/auth/session';

export function POST() {
  return new Response(null, {
    status: 204,
    headers: { 'Set-Cookie': sessionCookie('', 0, false) },
  });
}
