import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useCountdown } from './useCountdown';

const AUTOPLAY_SECONDS = 5;

function NextCountdown({
  title,
  onPlay,
  onCancel,
}: {
  title: string;
  onPlay: () => void;
  onCancel: () => void;
}) {
  const remaining = useCountdown(AUTOPLAY_SECONDS, onPlay);
  return (
    <>
      <AlertTitle>
        Nächstes Video in {remaining} s: {title}
      </AlertTitle>
      <AlertDescription className="mt-2 flex gap-2">
        <Button variant="outline" className="h-11 px-4" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button className="h-11 px-4" onClick={onPlay}>
          Jetzt abspielen
        </Button>
      </AlertDescription>
    </>
  );
}

/** Über dem Video am Ende: Countdown zum nächsten Video bzw. Hinweis am Kursende. */
export function AutoplayOverlay({
  next,
  courseId,
  onPlay,
  onCancel,
}: {
  next: { title: string } | null;
  courseId: string;
  onPlay: () => void;
  onCancel: () => void;
}) {
  return (
    <Alert className="absolute inset-x-2 top-2 w-auto bg-card/95">
      {next ? (
        <NextCountdown title={next.title} onPlay={onPlay} onCancel={onCancel} />
      ) : (
        <>
          <AlertTitle>Kurs abgeschlossen</AlertTitle>
          <AlertDescription className="mt-2">
            <Button asChild variant="outline" className="h-11 px-4">
              <Link href={`/kurs/${courseId}`}>Zur Kursübersicht</Link>
            </Button>
          </AlertDescription>
        </>
      )}
    </Alert>
  );
}
