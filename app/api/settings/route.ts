import { requireSession } from '../../../lib/auth/session';
import { isPlaybackRate, setPlaybackRate } from '../../../lib/settings';

export async function PUT(req: Request) {
  const denied = requireSession(req);
  if (denied) return denied;
  const body: unknown = await req.json().catch(() => null);
  const rate = (body as { playbackRate?: unknown } | null)?.playbackRate;
  if (!isPlaybackRate(rate)) return Response.json({ error: 'Ungültiges Tempo' }, { status: 400 });
  setPlaybackRate(rate);
  return new Response(null, { status: 204 });
}
