import { requireSession } from '../../../../lib/auth/session';
import { getVideo } from '../../../../lib/catalog/queries';
import { setWatched } from '../../../../lib/catalog/progressStore';

export async function PUT(req: Request, { params }: { params: Promise<{ videoId: string }> }) {
  const denied = requireSession(req);
  if (denied) return denied;
  const video = getVideo((await params).videoId);
  if (!video?.playable) return Response.json({ error: 'Video nicht gefunden' }, { status: 404 });

  const body = (await req.json().catch(() => null)) as { watched?: unknown } | null;
  if (typeof body?.watched !== 'boolean') {
    return Response.json({ error: 'Ungültiger Wert' }, { status: 400 });
  }
  setWatched(video.relPath, body.watched);
  return new Response(null, { status: 204 });
}
