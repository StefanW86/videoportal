import { requireSession } from '../../../../lib/auth/session';
import { getVideo } from '../../../../lib/catalog/queries';
import { saveProgress } from '../../../../lib/catalog/progressStore';

export async function POST(req: Request, { params }: { params: Promise<{ videoId: string }> }) {
  const denied = requireSession(req);
  if (denied) return denied;
  const video = getVideo((await params).videoId);
  if (!video?.playable) return Response.json({ error: 'Video nicht gefunden' }, { status: 404 });

  const body = (await req.json().catch(() => null)) as {
    position?: unknown;
    duration?: unknown;
  } | null;
  const { position, duration } = body ?? {};
  if (
    typeof position !== 'number' ||
    typeof duration !== 'number' ||
    !(position >= 0) ||
    !(duration > 0) ||
    position > duration + 1
  ) {
    return Response.json({ error: 'Ungültige Position' }, { status: 400 });
  }
  saveProgress(video.relPath, Math.min(position, duration), duration);
  return new Response(null, { status: 204 });
}
