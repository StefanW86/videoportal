import { type NextRequest, NextResponse } from 'next/server';
import { safeNext } from './lib/auth/safeNext';
import { hasSession, unauthorized } from './lib/auth/session';

const PUBLIC_API = ['/api/health', '/api/login'];

export default function proxy(req: NextRequest) {
  const { pathname, search, searchParams } = req.nextUrl;
  if (PUBLIC_API.includes(pathname)) return NextResponse.next();

  const loggedIn = hasSession(req);
  if (pathname === '/login') {
    return loggedIn
      ? NextResponse.redirect(new URL(safeNext(searchParams.get('next')), req.url))
      : NextResponse.next();
  }
  if (loggedIn) return NextResponse.next();
  if (pathname.startsWith('/api/')) return unauthorized();

  const login = new URL('/login', req.url);
  login.searchParams.set('next', pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
